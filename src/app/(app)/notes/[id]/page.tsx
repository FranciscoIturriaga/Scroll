import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import { formatRelativeTime } from "@/app/lib/date";
import FavoriteButton from "@/app/components/favoriteButton";
import SavePdfButton from "@/app/components/savePdfButton";
import RichTextEditor from "@/app/components/editor/RichTextEditor";
import { parseContent } from "@/app/components/editor/content";

type Props = {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ print?: string; from?: string }>;
};


// Read-only view of a note, for the owner or anyone viewing a public note. This is where share links and the note lists link to.

export default async function ViewNotePage({ params, searchParams }: Props) {
    const { id } = await params;
    const { print, from } = await searchParams;
    const user = await getCurrentUser();
    if (!user) redirect("/login");

    // same rule as the note lists: your own notes, or anyone's public notes
    const note = await prisma.note.findFirst({
        where: {
            id,
            OR: [{ userId: user.id }, { visibility: "PUBLIC" }],
        },
        select: {
            id: true,
            title: true,
            body: true,
            userId: true,
            updatedAt: true,
            user: { select: { username: true } },
            class: { select: { classId: true } },
            module: { select: { id: true, name: true } },
            favorites: { where: { userId: user.id }, select: { id: true } },
        },
    });

    if (!note) notFound();

    const isOwner = note.userId === user.id;

    // coming from Discover goes back there (same filters and page); only Discover paths are trusted so the link can't point off-site
    const fromDiscover =
        typeof from === "string" &&
        !from.startsWith("//") &&
        (from === "/discover" || from.startsWith("/discover?"));

    // owners go back to their notes, everyone else goes back to the module
    const back = fromDiscover
        ? { href: from, label: "Discover" }
        : isOwner || !note.module
            ? { href: "/notes", label: "My Notes" }
            : { href: `/modules/${note.module.id}`, label: `${note.module.name}` };

    return (
        <div className="mx-auto max-w-5xl">
            <Link href={back.href} className="btn-outline mb-6 inline-block print:hidden">
                ← {back.label}
            </Link>

            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                    {(note.class || note.module) && (
                        <p className="mb-1 text-xs font-medium uppercase tracking-wide text-subtle-text">
                            {note.class && (
                                <Link
                                    href={`/classes/${note.class.classId}`}
                                    className="transition-colors hover:text-page-text hover:underline"
                                >
                                    {note.class.classId}
                                </Link>
                            )}
                            {note.class && note.module && " › "}
                            {note.module && (
                                <Link
                                    href={`/modules/${note.module.id}`}
                                    className="transition-colors hover:text-page-text hover:underline"
                                >
                                    {note.module.name}
                                </Link>
                            )}
                        </p>
                    )}
                    <h1 className="text-3xl font-semibold text-page-text">{note.title}</h1>
                    <p className="mt-1 text-sm text-subtle-text">
                        by {note.user.username} · edited {formatRelativeTime(note.updatedAt)}
                    </p>
                </div>

                <div className="flex shrink-0 items-center gap-2 print:hidden">
                    <SavePdfButton title={note.title} autoPrint={print === "1"} />
                    <FavoriteButton noteId={note.id} isFavorited={note.favorites.length > 0} />
                    {isOwner && (
                        <Link href={`/notes/${note.id}/edit`} className="btn-primary sm:w-auto">
                            Edit
                        </Link>
                    )}
                </div>
            </div>

            <RichTextEditor content={parseContent(note.body)} editable={false} />
        </div>
    );
}
