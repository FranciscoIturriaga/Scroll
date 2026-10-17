import Link from "next/link";
import { getCurrentUser } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import ClientDate from "@/app/components/clientDate";

/** Formats date relative to the current time i.e.: 5 minutes ago, an hour ago, etc. */
function relativeTime(date: Date): string {
    const diffMs = Date.now() - date.getTime();
    const seconds = Math.round(diffMs / 1000);
    if (seconds < 60) return "just now";

    const minutes = Math.round(seconds / 60);
    if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;

    const hours = Math.round(minutes / 60);
    if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;

    const days = Math.round(hours / 24);
    if (days === 1) return "yesterday";
    if (days < 7) return `${days} days ago`;

    return date.toLocaleDateString();
}

export default async function HomePage() {
    const user = await getCurrentUser();
    if (!user) return null;

    const classes = await prisma.class.findMany({   //TODO: Make this a query when classes are added
        take: 6,
        orderBy: { name: "asc" },
        include: {
            modules: {
                include: { _count: { select: { notes: true } } },
            },
        },
    });

    const classSummaries = classes.map((c) => {
        const totalNotes = c.modules.reduce((sum, m) => sum + m._count.notes, 0);
        return {
            id: c.id,
            classId: c.classId,
            name: c.name,
            totalNotes,
            yourNotes: 0, // TODO: needs note visbility settings
        };
    });

    // ---- Recently edited notes ----
    const recentNotes = await prisma.note.findMany({
        where: { userId: user.id },
        orderBy: { updatedAt: "desc" },
        take: 5,
        include: {
            module: { include: { parentClass: true } },
        },
    });

    return (
        <div className="mx-auto max-w-5xl">
            <p className="mb-6 text-sm text-subtle-text">
                <ClientDate />
            </p>

            {/* Your Classes section */}
            <section className="mb-10">
                <h2 className="mb-4 text-xl font-semibold text-page-text">
                    Your Classes
                </h2>

                {classSummaries.length === 0 ? (
                    <p className="rounded-lg border border-divider bg-panel px-4 py-6 text-sm text-subtle-text">
                        You haven&apos;t joined any classes yet.
                    </p>
                ) : (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {classSummaries.map((c) => (
                            <Link
                                key={c.id}
                                href={`/classes/${c.classId}`}
                                className="rounded-xl border border-divider bg-panel p-5 transition-colors hover:bg-outline-hover"
                            >
                                <p className="mb-1 text-xs font-medium uppercase tracking-wide text-subtle-text">
                                    {c.classId}
                                </p>
                                <h3 className="mb-4 text-lg font-semibold text-panel-text">
                                    {c.name}
                                </h3>
                                <div className="flex gap-6 text-sm">
                                    <div>
                                        <p className="text-subtle-text">Public notes</p>
                                        <p className="font-medium text-panel-text">{c.totalNotes}</p>
                                    </div>
                                    <div>
                                        <p className="text-subtle-text">Your notes</p>
                                        <p className="font-medium text-panel-text">{c.yourNotes}</p>
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </section>

            {/* Recently Edited Notes section */}
            <section>
                <h2 className="mb-4 text-xl font-semibold text-page-text">
                    Recently Edited
                </h2>

                {recentNotes.length === 0 ? (
                    <p className="rounded-lg border border-divider bg-panel px-4 py-6 text-sm text-subtle-text">
                        You haven&apos;t written any notes yet.{" "}
                        <Link href="/notes/new" className="underline">
                            Create your first one
                        </Link>
                        .
                    </p>
                ) : (
                    <div className="overflow-hidden rounded-xl border border-divider">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-panel">
                            <tr className="border-b border-divider">
                                <th className="px-4 py-3 font-medium text-subtle-text">Title</th>
                                <th className="px-4 py-3 font-medium text-subtle-text">Class</th>
                                <th className="px-4 py-3 font-medium text-subtle-text">
                                    Last edited
                                </th>
                                <th className="px-4 py-3 font-medium text-subtle-text">
                                    Visibility
                                </th>
                            </tr>
                            </thead>
                            <tbody>
                            {recentNotes.map((note) => (
                                <tr
                                    key={note.id}
                                    className="border-b border-divider hover:bg-panel"
                                >
                                    <td className="px-4 py-3">
                                        <Link
                                            href={`/notes/${note.id}`}
                                            className="font-medium text-panel-text hover:underline"
                                        >
                                            {note.title}
                                        </Link>
                                    </td>
                                    <td className="px-4 py-3 text-subtle-text">
                                        {note.module?.parentClass.classId ?? "—"}
                                    </td>
                                    <td className="px-4 py-3 text-subtle-text">
                                        {relativeTime(note.updatedAt)}
                                    </td>
                                    <td className="px-4 py-3 text-subtle-text">
                                        {/* TODO: needs note visibility option */}
                                        Private
                                    </td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    );
}