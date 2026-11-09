import Link from "next/link";
import { getCurrentUser } from "@/app/lib/auth";
import { getFavorites } from "./actions";
import { formatRelativeTime } from "@/app/lib/timeSince";
import { buildPageHref, parsePageParam } from "@/app/lib/pagination";
import Pagination from "@/app/components/pagination";
import FavoriteButton from "@/app/components/favoriteButton";

type Props = {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function FavoritesPage({ searchParams }: Props) {
    const user = await getCurrentUser();
    if (!user) return null;

    const params = await searchParams;
    const requestedPage = parsePageParam(params.page);

    const { favorites, total, page, totalPages } = await getFavorites(requestedPage);

    return (
        <div className="mx-auto max-w-5xl">
            <h1 className="mb-6 text-2xl font-semibold text-page-text">
                Favorites
                {total > 0 && (
                    <span className="ml-2 text-base font-normal text-subtle-text">
                        {total} {total === 1 ? "note" : "notes"}
                    </span>
                )}
            </h1>

            {total === 0 ? (
                <div className="rounded-xl border border-divider bg-panel px-6 py-12 text-center">
                    <p className="mb-2 text-lg font-medium text-panel-text">
                        You don&apos;t have any favorite notes yet
                    </p>
                    <p className="text-sm text-subtle-text">
                        Tap the heart on any note to favorite it.
                    </p>
                </div>
            ) : (
                <>
                    <div className="overflow-hidden rounded-xl border border-divider">
                        <table className="block w-full text-left text-sm sm:table">
                            <tbody className="block sm:table-row-group">
                            {favorites.map(({ note, createdAt: favoritedAt }) => {
                                const isOwner = note.userId === user.id;
                                const href = isOwner
                                    ? `/notes/${note.id}/edit`
                                    : `/notes/${note.id}`;
                                return (
                                    <tr
                                        key={note.id}
                                        className="block border-b border-divider last:border-b-0 hover:bg-panel sm:table-row"
                                    >
                                        <td className="block min-w-0 px-4 pt-4 pb-2 sm:table-cell sm:py-3">
                                            <Link
                                                href={href}
                                                className="font-medium text-page-text hover:underline"
                                            >
                                                {note.title}
                                            </Link>
                                            <p className="mt-0.5 text-xs text-subtle-text">
                                                {isOwner ? "by you" : `by ${note.user.username}`}
                                                {" · favorited "}
                                                {formatRelativeTime(favoritedAt)}
                                                {" · edited "}
                                                {formatRelativeTime(note.updatedAt)}
                                            </p>
                                        </td>
                                        <td className="block px-4 pb-4 sm:table-cell sm:py-3">
                                            <div className="flex flex-wrap items-center justify-start gap-2 sm:justify-end">
                                                <FavoriteButton
                                                    noteId={note.id}
                                                    isFavorited={true}
                                                />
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
                        buildHref={(p) => buildPageHref("/favorites", params, p)}
                    />
                </>
            )}
        </div>
    );
}
