import Link from "next/link";
import { getCurrentUser } from "@/app/lib/auth";
import { formatRelativeTime } from "@/app/lib/date";
import { buildPageHref, parsePageParam } from "@/app/lib/pagination";
import Pagination from "@/app/components/pagination";
import FavoriteButton from "@/app/components/favoriteButton";
import DiscoverFilters from "@/app/components/discoverFilters";
import {
    getClassFeedNotes,
    getDiscoverClasses,
    getDiscoverNotes,
    hasEnrolledClasses,
    type DiscoverSort,
} from "./actions";
import { notePreview } from "./preview";

type Props = {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
};

type DiscoverNote = Awaited<ReturnType<typeof getDiscoverNotes>>["notes"][number];

function firstParam(raw: string | string[] | undefined): string {
    const str = Array.isArray(raw) ? raw[0] : raw;
    return str?.trim() ?? "";
}

export default async function DiscoverPage({ searchParams }: Props) {
    const user = await getCurrentUser();
    if (!user) return null;

    const params = await searchParams;
    const requestedPage = parsePageParam(params.page);
    const q = firstParam(params.q);
    const sort: DiscoverSort = firstParam(params.sort) === "favorited" ? "favorited" : "newest";

    const [classes, showMyClasses] = await Promise.all([
        getDiscoverClasses(),
        hasEnrolledClasses(),
    ]);
    const rawClass = firstParam(params.class);
    const isValidClass =
        (rawClass === "mine" && showMyClasses) || classes.some((c) => c.id === rawClass);
    const classId = isValidClass ? rawClass : "";

    const hasFilters = q !== "" || classId !== "";

    const { notes, total, page, totalPages } = await getDiscoverNotes({
        page: requestedPage,
        q: q || undefined,
        classId: classId || undefined,
        sort,
    });

    const feedNotes =
        page === 1 && !hasFilters ? await getClassFeedNotes(sort) : [];

    // passed to the note page so its back button returns here with the same filters and page
    const discoverHref = buildPageHref("/discover", params, page);

    return (
        <div className="mx-auto max-w-5xl">
            <h1 className="mb-6 text-2xl font-semibold text-page-text">
                Discover
                {total > 0 && (
                    <span className="ml-2 text-base font-normal text-subtle-text">
                        {total} {total === 1 ? "note" : "notes"}
                    </span>
                )}
            </h1>

            <DiscoverFilters
                q={q}
                classId={classId}
                sort={sort}
                classes={classes}
                showMyClasses={showMyClasses}
            >
                {feedNotes.length > 0 && (
                    <section className="mb-10">
                        <div className="mb-4 flex items-baseline justify-between gap-4">
                            <h2 className="text-xl font-semibold text-page-text">
                                From your classes
                            </h2>
                            <Link
                                href="/discover?class=mine"
                                className="text-sm text-subtle-text transition-colors hover:text-page-text"
                            >
                                See all
                            </Link>
                        </div>
                        <NoteGrid notes={feedNotes} from={discoverHref} oneRow />
                    </section>
                )}

                <section>
                    {feedNotes.length > 0 && (
                        <h2 className="mb-4 text-xl font-semibold text-page-text">
                            All public notes
                        </h2>
                    )}

                    {total === 0 ? (
                        hasFilters ? (
                            <div className="rounded-xl border border-divider bg-panel px-6 py-12 text-center">
                                <p className="mb-2 text-lg font-medium text-panel-text">
                                    No public notes match your search
                                </p>
                                <Link href="/discover" className="text-sm text-subtle-text underline">
                                    Clear filters
                                </Link>
                            </div>
                        ) : (
                            <div className="rounded-xl border border-divider bg-panel px-6 py-12 text-center">
                                <p className="mb-2 text-lg font-medium text-panel-text">
                                    No public notes yet
                                </p>
                                <p className="text-sm text-subtle-text">
                                    Make one of your notes public to share it here.{" "}
                                    <Link href="/notes" className="underline">
                                        Go to your notes
                                    </Link>
                                </p>
                            </div>
                        )
                    ) : (
                        <>
                            <NoteGrid notes={notes} from={discoverHref} />

                            <Pagination
                                currentPage={page}
                                totalPages={totalPages}
                                buildHref={(p) => buildPageHref("/discover", params, p)}
                            />
                        </>
                    )}
                </section>
            </DiscoverFilters>
        </div>
    );
}

// oneRow hides cards that would start a second row: 1 on mobile, 2 on sm, 3 on lg
const ONE_ROW_CLASSES = ["flex", "hidden sm:flex", "hidden lg:flex"];

function NoteGrid({ notes, from, oneRow = false }: { notes: DiscoverNote[]; from: string; oneRow?: boolean }) {
    const visible = oneRow ? notes.slice(0, ONE_ROW_CLASSES.length) : notes;
    return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((note, i) => (
                <NoteCard
                    key={note.id}
                    note={note}
                    from={from}
                    className={oneRow ? ONE_ROW_CLASSES[i] : "flex"}
                />
            ))}
        </div>
    );
}

function NoteCard({ note, from, className = "flex" }: { note: DiscoverNote; from: string; className?: string }) {
    const preview = notePreview(note.body);
    const favoriteCount = note._count.favorites;
    const noteHref = `/notes/${note.id}?from=${encodeURIComponent(from)}`;

    return (
        <div className={`relative flex-col rounded-xl border border-divider bg-panel p-5 transition-colors hover:bg-outline-hover ${className}`}>
            <Link
                href={noteHref}
                className="absolute inset-0 z-0 rounded-xl"
                aria-hidden="true"
                tabIndex={-1}
            />
            {(note.class || note.module) && (
                <p className="mb-1 truncate text-xs font-medium uppercase tracking-wide text-subtle-text">
                    {note.class?.classId}
                    {note.class && note.module && " › "}
                    {note.module?.name}
                </p>
            )}
            <Link
                href={noteHref}
                className="relative z-10 mb-1 self-start text-lg font-semibold text-panel-text hover:underline"
            >
                {note.title}
            </Link>
            <p className="mb-3 text-xs text-subtle-text">
                by {note.user.username} · edited {formatRelativeTime(note.updatedAt)}
            </p>
            {preview && (
                <p className="mb-4 line-clamp-3 text-sm text-subtle-text">
                    {preview}
                </p>
            )}
            <div className="mt-auto flex items-center gap-2">
                <div className="relative z-10">
                    <FavoriteButton
                        noteId={note.id}
                        isFavorited={note.favorites.length > 0}
                    />
                </div>
                <span className="text-sm text-subtle-text">
                    {favoriteCount}
                    <span className="sr-only">
                        {favoriteCount === 1 ? " favorite" : " favorites"}
                    </span>
                </span>
            </div>
        </div>
    );
}
