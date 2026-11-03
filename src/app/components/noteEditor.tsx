"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { JSONContent } from "@tiptap/react";
import RichTextEditor from "@/components/editor/RichTextEditor";
import { parseContent, serializeContent } from "@/components/editor/content";
import { updateNote } from "@/app/(app)/notes/actions";

type Props = {
    note: {
        id: string;
        title: string;
        body: string;
        className: string | null;
        moduleName: string | null;
    };
};

type Status = "saved" | "unsaved" | "saving" | "error";
type Draft = { title: string; body: string };

const AUTOSAVE_DELAY = 1000;

// loads the note's saved body into the editor and saves changes back with updateNote after user stops typing
export default function NoteEditor({ note }: Props) {
    // parse the saved body
    const [initialContent] = useState(() => parseContent(note.body));
    const [title, setTitle] = useState(note.title);
    const [status, setStatus] = useState<Status>("saved");

    // draft is currently what the user sees on the screen.
    const draft = useRef<Draft>({ title: note.title, body: note.body });
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const isSaving = useRef(false);
    const saveAgain = useRef(false);
    const hasUnsaved = useRef(false);

    //updateNote rejects empty titles, autosave will waits til there is one
    const titleMissing = title.trim() === "";

    async function save() {
        if (timer.current) clearTimeout(timer.current);

        if (isSaving.current) {
            saveAgain.current = true;
            return;
        }

        const snapshot = draft.current;
        if (snapshot.title.trim() === "") return;

        isSaving.current = true;
        setStatus("saving");

        try {
            await updateNote(note.id, snapshot);

            const upToDate = draft.current === snapshot;
            hasUnsaved.current = !upToDate;
            setStatus(upToDate ? "saved" : "unsaved");
        } catch {
            hasUnsaved.current = true;
            setStatus("error");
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

    /*
    * warn before closing tab with unsaved changes!
    * Autosave when leaving the page inside the app.
    */
    useEffect(() => {
        const timerRef = timer;
        const draftRef = draft;

        function warnIfUnsaved(e: BeforeUnloadEvent) {
            if (hasUnsaved.current || isSaving.current) e.preventDefault();
        }
        window.addEventListener("beforeunload", warnIfUnsaved);

        return () => {
            window.removeEventListener("beforeunload", warnIfUnsaved);
            if (timerRef.current) clearTimeout(timerRef.current);

            const latest = draftRef.current;
            if (hasUnsaved.current && latest.title.trim() !== "") {
                void updateNote(note.id, latest).catch(() => { });
            }
        };
    }, [note.id]);

    return (
        <div className="mx-auto max-w-5xl">
            {/* Back link and note basis */}
            <div className="mb-4 flex flex-wrap items-center gap-x-2 text-sm text-subtle-text">
                <Link href="/notes" className="transition-colors hover:text-page-text">
                    ← My Notes
                </Link>
                {note.className && <span>· {note.className}</span>}
                {note.moduleName && <span>› {note.moduleName}</span>}
            </div>

            {/* Title and the current save status*/}
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                <input
                    type="text"
                    value={title}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    placeholder="Untitled note"
                    aria-label="Note title"
                    className="min-w-0 flex-1 bg-transparent text-3xl font-semibold text-page-text placeholder:text-subtle-text focus:outline-none"
                />

                <div className="flex shrink-0 items-center gap-3">
                    <SaveStatus status={status} titleMissing={titleMissing} />
                </div>
            </div>

            <RichTextEditor
                key={note.id}
                content={initialContent}
                onChange={handleBodyChange}
            />
        </div>
    );
}

function SaveStatus({ status, titleMissing }: { status: Status; titleMissing: boolean }) {
    if (titleMissing) {
        return <span className="text-sm text-error-text">Add a title to save</span>;
    }

    if (status === "unsaved" || status === "saving") return null;

    const text = {
        saved: "All changes saved",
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
