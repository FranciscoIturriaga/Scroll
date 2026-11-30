import Link from "next/link";
import { getCurrentUser } from "@/app/lib/auth";
import { getNotes } from "@/app/(app)/notes/actions";
import { formatRelativeTime } from "@/app/lib/date";
import { parsePageParam, buildPageHref } from "@/app/lib/pagination";
import Pagination from "@/app/components/pagination";
import VisibilityDropdown from "@/app/components/visibilityDropdown";
import ShareButton from "@/app/components/shareButton";
import DeleteNoteButton from "@/app/components/deleteNoteButton";
import FavoriteButton from "@/app/components/favoriteButton";

type Props = {
    searchParams: Promise<{ page?: string }>;
};

export default async function NotesPage({ searchParams }: Props) {
    const user = await getCurrentUser();
    if (!user) return null;

    const params = await searchParams;
    const requestedPage = parsePageParam(params.page);
    const { notes, total, page, totalPages } = await getNotes(requestedPage);

    return (
        <div className="mx-auto max-w-5xl">
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <h1 className="text-2xl font-semibold text-page-text">My Notes</h1>
                <Link
                    href="/notes/new"
                    className="flex w-fit gap-2 rounded-full bg-action px-5 py-2.5 text-sm font-medium text-action-text transition-colors hover:bg-action-hover"
                >
                    <PlusIcon />
                    Create new note
                </Link>
            </div>

            {total === 0 ? (
                <div className="rounded-xl border border-divider bg-panel px-6 py-12 text-center">
                    <p className="mb-2 text-lg font-medium text-panel-text">
                        You don&apos;t have any notes yet
                    </p>
                    <p className="text-sm text-subtle-text">
                        Try creating a note.
                    </p>
                </div>
            ) : (
                <>
                    <div className="overflow-hidden rounded-xl border border-divider">
                        <table className="block w-full text-left text-sm sm:table">
                            <tbody className="block sm:table-row-group">
                            {notes.map((note) => (
                                <tr
                                    key={note.id}
                                    className="block border-b border-divider last:border-b-0 hover:bg-panel sm:table-row"
                                >
                                    <td className="block min-w-0 px-4 pt-4 pb-2 sm:table-cell sm:py-3">
                                        <Link
                                            href={`/notes/${note.id}`}
                                            className="font-medium text-page-text hover:underline"
                                        >
                                            {note.title}
                                        </Link>
                                        <p className="mt-0.5 text-xs text-subtle-text">
                                            by {user.username} · edited{" "}
                                            {formatRelativeTime(note.updatedAt)}
                                        </p>
                                    </td>
                                    <td className="block px-4 pb-4 sm:table-cell sm:py-3">
                                        <div className="flex flex-wrap items-center justify-start gap-2 sm:justify-end">
                                            <FavoriteButton
                                                noteId={note.id}
                                                isFavorited={note.favorites.length > 0}
                                            />
                                            <VisibilityDropdown
                                                noteId={note.id}
                                                visibility={note.visibility}
                                            />
                                            <Link
                                                href={`/notes/${note.id}/edit`}
                                                aria-label="Edit note"
                                                className="rounded-lg border border-divider p-1.5 text-subtle-text transition-colors hover:bg-outline-hover"
                                            >
                                                <PencilIcon />
                                            </Link>
                                            <Link
                                                href={`/notes/${note.id}?print=1`}
                                                aria-label="Save as PDF"
                                                title="Save as PDF"
                                                className="rounded-lg border border-divider p-1.5 text-subtle-text transition-colors hover:bg-outline-hover"
                                            >
                                                <DownloadIcon />
                                            </Link>
                                            <ShareButton noteId={note.id} />
                                            <DeleteNoteButton noteId={note.id} />
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>

                    <Pagination
                        currentPage={page}
                        totalPages={totalPages}
                        buildHref={(p) => buildPageHref("/notes", params, p)}
                    />
                </>
            )}
        </div>
    );
}

function PlusIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
        </svg>
    );
}

function PencilIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
            <path d="m15 5 4 4" />
        </svg>
    );
}

function DownloadIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 3v12" />
            <path d="m7 10 5 5 5-5" />
            <path d="M5 21h14" />
        </svg>
    );
}
