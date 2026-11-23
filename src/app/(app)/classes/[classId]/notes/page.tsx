import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import { formatRelativeTime } from "@/app/lib/date";
import { truncate } from "@/app/lib/truncate";
import { paginate } from "@/app/lib/pagination";
import { parsePageParam, buildPageHref } from "@/app/lib/pagination";
import Pagination from "@/app/components/pagination";
import VisibilityDropdown from "@/app/components/visibilityDropdown";
import ShareButton from "@/app/components/shareButton";
import DeleteNoteButton from "@/app/components/deleteNoteButton";
import FavoriteButton from "@/app/components/favoriteButton";

type Props = {
    params: Promise<{ classId: string }>;
    searchParams: Promise<{ page?: string }>;
};

export default async function ClassNotesPage({ params, searchParams }: Props) {
    const { classId } = await params;
    const user = await getCurrentUser();
    if (!user) return null;

    const cls = await prisma.class.findUnique({
        where: { classId },
        select: { id: true, classId: true, name: true },
    });

    if (!cls) notFound();

    const sp = await searchParams;
    const requestedPage = parsePageParam(sp.page);

    const noteWhere = {
        classId: cls.id,
        OR: [{ visibility: "PUBLIC" as const }, { userId: user.id }],
    };
    const { items: notes, total, page, totalPages } = await paginate({
        page: requestedPage,
        count: () => prisma.note.count({ where: noteWhere }),
        find: ({ skip, take }) =>
            prisma.note.findMany({
                where: noteWhere,
                orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
                skip,
                take,
                include: {
                    user: { select: { username: true } },
                    module: true,
                    favorites: {
                        where: { userId: user.id },
                        select: { id: true },
                    },
                },
            }),
    });

    return (
        <div className="mx-auto max-w-5xl">
            <Link
                href={`/classes/${cls.classId}`}
                className="mb-4 inline-flex items-center gap-1.5 text-sm text-subtle-text transition-colors hover:text-page-text"
            >
                <ArrowLeftIcon />
                Back to {cls.classId}
            </Link>

            <div className="mb-6">
                <p className="mb-1 text-xs font-medium uppercase tracking-wide text-subtle-text">
                    {cls.classId}
                </p>
                <h1 className="text-2xl font-semibold text-page-text">
                    Notes in {cls.name}
                </h1>
            </div>

            {total === 0 ? (
                <div className="rounded-xl border border-divider bg-panel px-6 py-12 text-center">
                    <p className="mb-2 text-lg font-medium text-panel-text">
                        No notes in this class yet
                    </p>
                    <p className="text-sm text-subtle-text">
                        Create a note and assign it to this class to see it here.
                    </p>
                </div>
            ) : (
                <>
                    <div className="overflow-hidden rounded-xl border border-divider">
                        <table className="block w-full text-left text-sm sm:table">
                            <tbody className="block sm:table-row-group">
                            {notes.map((note) => {
                                const isOwner = note.userId === user.id;
                                return (
                                    <tr
                                        key={note.id}
                                        className="relative block border-b border-divider last:border-b-0 hover:bg-panel sm:table-row"
                                    >
                                        <td className="block min-w-0 px-4 pt-4 pb-2 sm:table-cell sm:py-3">
                                            <Link
                                                href={`/notes/${note.id}`}
                                                className="absolute inset-0 z-0"
                                                aria-hidden="true"
                                                tabIndex={-1}
                                            />
                                            <Link
                                                href={`/notes/${note.id}`}
                                                className="relative z-10 font-medium text-page-text hover:underline"
                                            >
                                                {note.title}
                                            </Link>
                                            <p className="pointer-events-none mt-0.5 text-xs text-subtle-text">
                                                by {note.user.username} · edited{" "}
                                                {formatRelativeTime(note.updatedAt)}
                                            </p>
                                        </td>

                                        <td className="block px-4 py-2 sm:table-cell sm:py-3">
                                            {note.module ? (
                                                <Link
                                                    href={`/modules/${note.module.id}`}
                                                    title={note.module.name}
                                                    className="relative z-10 inline-block max-w-[240px] truncate text-sm text-subtle-text transition-colors hover:text-page-text hover:underline"
                                                >
                                                    {truncate(note.module.name, 40)}
                                                </Link>
                                            ) : (
                                                <span className="text-sm text-subtle-text">—</span>
                                            )}
                                        </td>

                                        <td className="block px-4 pt-2 pb-4 sm:table-cell sm:py-3">
                                            <div className="relative z-10 flex flex-wrap items-center justify-start gap-2 sm:justify-end">
                                                <FavoriteButton
                                                    noteId={note.id}
                                                    isFavorited={note.favorites.length > 0}
                                                />
                                                {isOwner && (
                                                    <>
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
                                                        <ShareButton noteId={note.id} />
                                                        <DeleteNoteButton noteId={note.id} />
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                            </tbody>
                        </table>
                    </div>

                    <Pagination
                        currentPage={page}
                        totalPages={totalPages}
                        buildHref={(p) => buildPageHref(`/classes/${cls.classId}/notes`, sp, p)}
                    />
                </>
            )}
        </div>
    );
}

function ArrowLeftIcon() {
    return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m15 18-6-6 6-6" />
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
