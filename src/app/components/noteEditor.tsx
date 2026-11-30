"use client";

import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { JSONContent } from "@tiptap/react";
import RichTextEditor from "@/app/components/editor/RichTextEditor";
import SavePdfButton from "@/app/components/savePdfButton";
import { parseContent, serializeContent } from "@/app/components/editor/content";
import { saveNote } from "@/app/(app)/notes/[id]/edit/actions";

type Props = {
    note: {
        id: string;
        title: string;
        body: string;
        className: string | null;
        moduleName: string | null;
    };
};

type Status = "saved" | "unsaved" | "saving" | "error" | "deleted";
type Draft = { title: string; body: string };

const AUTOSAVE_DELAY = 1000;
const RECONNECT_DELAY = 5000;

// loads the note's saved body into the editor and saves changes back with saveNote after user stops typing
export default function NoteEditor({ note }: Props) {
    // parse the saved body
    const [initialContent] = useState(() => parseContent(note.body));
    const [title, setTitle] = useState(note.title);
    const [status, setStatus] = useState<Status>("saved");
    const [savedAt, setSavedAt] = useState<Date | null>(null);
    const [connectionLost, setConnectionLost] = useState(false);

    // draft is currently what the user sees on the screen.
    const draft = useRef<Draft>({ title: note.title, body: note.body });
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const retryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const isSaving = useRef(false);
    const saveAgain = useRef(false);
    const hasUnsaved = useRef(false);
    const isDeleted = useRef(false);

    //saveNote rejects empty titles, autosave will waits til there is one
    const titleMissing = title.trim() === "";

    async function save() {
        if (timer.current) clearTimeout(timer.current);

        if (retryTimer.current) clearTimeout(retryTimer.current);

        if (isSaving.current) {
            saveAgain.current = true;
            return;
        }

        const snapshot = draft.current;
        if (snapshot.title.trim() === "") return;

        isSaving.current = true;
        setStatus("saving");

        try {
            const result = await saveNote(note.id, snapshot).catch(() => "offline" as const);

           if (result === "offline") {
                hasUnsaved.current = true;
                setConnectionLost(true);
                setStatus("unsaved");
                retryTimer.current = setTimeout(() => void save(), RECONNECT_DELAY);
                return;
            }
            setConnectionLost(false);

            // the note was deleted somewhere
            if (result === "deleted") {
                isDeleted.current = true;
                hasUnsaved.current = false;
                saveAgain.current = false;
                setStatus("deleted");
                return;
            }
            // the server got the request but couldn't save
            if (result === "error") {
                hasUnsaved.current = true;
                setStatus("error");
                return;
            }
            
            const upToDate = draft.current === snapshot;
            hasUnsaved.current = !upToDate;
            setSavedAt(new Date());
            setStatus(upToDate ? "saved" : "unsaved");
        } finally {
            isSaving.current = false;
            if (saveAgain.current) {
                saveAgain.current = false;
                void save();
            }
        }
    }

    function scheduleSave(next: Draft) {
        draft.current = next;
        if (isDeleted.current) return;
        hasUnsaved.current = true;
        setStatus("unsaved");

        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => void save(), AUTOSAVE_DELAY);
    }

    function handleTitleChange(value: string) {
        setTitle(value);
        scheduleSave({ ...draft.current, title: value });
    }

    function handleBodyChange(json: JSONContent) {
        scheduleSave({ ...draft.current, body: serializeContent(json) });
    }

    const onOnline = useEffectEvent(() => {
        if (hasUnsaved.current && !isDeleted.current) void save();
        else setConnectionLost(false);
    });

    useEffect(() => {
        const handleOffline = () => setConnectionLost(true);
        window.addEventListener("online", onOnline);
        window.addEventListener("offline", handleOffline);
        return () => {
            window.removeEventListener("online", onOnline);
            window.removeEventListener("offline", handleOffline);
        };
    }, []);

    /*
    * warn before closing tab with unsaved changes!
    * Autosave when leaving the page inside the app.
    */
    useEffect(() => {
        const timerRef = timer;
        const retryTimerRef = retryTimer;
        const draftRef = draft;

        function warnIfUnsaved(e: BeforeUnloadEvent) {
            if (hasUnsaved.current || isSaving.current) e.preventDefault();
        }
        window.addEventListener("beforeunload", warnIfUnsaved);

        return () => {
            window.removeEventListener("beforeunload", warnIfUnsaved);
            if (timerRef.current) clearTimeout(timerRef.current);
            if (retryTimerRef.current) clearTimeout(retryTimerRef.current);

            const latest = draftRef.current;
            if (hasUnsaved.current && !isDeleted.current && latest.title.trim() !== "") {
                void saveNote(note.id, latest);
            }
        };
    }, [note.id]);

    return (
        <div className="mx-auto max-w-5xl">
            {/* Back button and which class/module the note is in */}
            <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 print:hidden">
                <Link href="/notes" className="btn-outline">
                    ← My Notes
                </Link>
                {(note.className || note.moduleName) && (
                    <span className="text-sm text-subtle-text">
                        {note.className}
                        {note.className && note.moduleName && " › "}
                        {note.moduleName}
                    </span>
                )}
            </div>

            {/* Title field and the current save status */}
            <label htmlFor="note-title" className="input-label print:hidden">
                Title
            </label>
            <div className="mb-4 mt-1 flex flex-col gap-3 sm:flex-row sm:items-center print:hidden">
                <input
                    id="note-title"
                    type="text"
                    value={title}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    placeholder="Untitled note"
                    className="min-w-0 flex-1 rounded-lg border border-divider bg-panel px-4 py-2 text-2xl font-semibold text-panel-text placeholder:text-subtle-text transition-colors hover:border-subtle-text focus:border-action focus:outline-none"
                />

                <div className="flex shrink-0 items-center gap-3">
                    <div className="w-30 text-right">
                        <SaveStatus status={status} titleMissing={titleMissing} savedAt={savedAt} />
                    </div>
                    <button
                        type="button"
                        onClick={() => void save()}
                        disabled={status === "saved" || status === "saving" || status === "deleted" || titleMissing}
                        className="btn-outline disabled:opacity-50 disabled:hover:bg-transparent"
                    >
                        Save
                    </button>
                    <SavePdfButton title={title.trim() || "Untitled note"} />
                </div>
            </div>
            <h1 className="mb-4 hidden text-2xl font-semibold print:block">{title}</h1>

            <RichTextEditor
                key={note.id}
                content={initialContent}
                onChange={handleBodyChange}
            />

            {connectionLost && (
                <div
                    role="alert"
                    className="alert-error fixed inset-x-4 bottom-4 z-50 mx-auto max-w-md text-center shadow-lg print:hidden"
                >
                    Connection lost. Reconnecting… Your changes will save when you are back online.
                </div>
            )}
        </div>
    );
}

function SaveStatus({ status, titleMissing, savedAt }: { status: Status; titleMissing: boolean; savedAt: Date | null }) {
    // the editor stays open so the user can still copy their text before leaving
    if (status === "deleted") {
        return (
            <span role="alert" className="text-sm text-error-text">
                This note was deleted.{" "}
                <Link href="/notes" className="underline">
                    My Notes
                </Link>
            </span>
        );
    }

    if (titleMissing) {
        return <span className="text-sm text-error-text">Add a title to save</span>;
    }

    if (status === "unsaved" || status === "saving") return null;

    const text = {
        saved: savedAt
            ? `Saved at ${savedAt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`
            : "All changes saved",
        error: "Couldn't save. Do not close!",
    }[status];

    return (
        <span
            role="status"
            className={`text-sm ${status === "error" ? "text-error-text" : "text-subtle-text"}`}
        >
            {text}
        </span>
    );
}
