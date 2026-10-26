import Link from "next/link";
import { getCurrentUser } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import ClientDate from "@/app/components/clientDate";
import { formatRelativeTime } from "@/app/lib/timeSince";

export default async function HomePage() {
    const user = await getCurrentUser();
    if (!user) return null;

    const enrollments = await prisma.enrollment.findMany({
        where: { userId: user.id },
        take: 6,
        include: {
            class: {
                include: {
                    notes: {
                        where: {
                            OR: [{ visibility: "PUBLIC" }, { userId: user.id }],
                        },
                        select: { userId: true, visibility: true },
                    },
                },
            },
        },
    });

    const classCards = enrollments.map(({ class: cls }) => ({
        id: cls.id,
        classId: cls.classId,
        name: cls.name,
        publicNoteCount: cls.notes.filter((n) => n.visibility === "PUBLIC").length,
        yourNoteCount: cls.notes.filter((n) => n.userId === user.id).length,
    }));

    const recentlyEditedNotes = await prisma.note.findMany({
        where: { userId: user.id },
        orderBy: { updatedAt: "desc" },
        take: 5,
        include: {
            module: { include: { parentClass: true } },
            class: true,
        },
    });

    return (
        <div className="mx-auto max-w-5xl">
            <p className="mb-6 text-sm text-subtle-text">
                <ClientDate />
            </p>

            <section className="mb-10">
                <h2 className="mb-4 text-xl font-semibold text-page-text">
                    Your Classes
                </h2>

                {classCards.length === 0 ? (
                    <p className="rounded-lg border border-divider bg-panel px-4 py-6 text-sm text-subtle-text">
                        You haven&apos;t joined any classes yet.
                    </p>
                ) : (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {classCards.map((cls) => (
                            <Link
                                key={cls.id}
                                href={`/classes/${cls.classId}`}
                                className="rounded-xl border border-divider bg-panel p-5 transition-colors hover:bg-outline-hover"
                            >
                                <p className="mb-1 text-xs font-medium uppercase tracking-wide text-subtle-text">
                                    {cls.classId}
                                </p>
                                <h3 className="mb-4 text-lg font-semibold text-panel-text">
                                    {cls.name}
                                </h3>
                                <div className="flex gap-6 text-sm">
                                    <div>
                                        <p className="text-subtle-text">Public notes</p>
                                        <p className="font-medium text-panel-text">
                                            {cls.publicNoteCount}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-subtle-text">Your notes</p>
                                        <p className="font-medium text-panel-text">
                                            {cls.yourNoteCount}
                                        </p>
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </section>

            <section>
                <h2 className="mb-4 text-xl font-semibold text-page-text">
                    Recently Edited
                </h2>

                {recentlyEditedNotes.length === 0 ? (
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
                                <th className="px-4 py-3 font-medium text-subtle-text">
                                    Title
                                </th>
                                <th className="px-4 py-3 font-medium text-subtle-text">
                                    Class
                                </th>
                                <th className="px-4 py-3 font-medium text-subtle-text">
                                    Last edited
                                </th>
                                <th className="px-4 py-3 font-medium text-subtle-text">
                                    Visibility
                                </th>
                            </tr>
                            </thead>
                            <tbody>
                            {recentlyEditedNotes.map((note) => (
                                <tr
                                    key={note.id}
                                    className="border-b border-divider hover:bg-panel"
                                >
                                    <td className="px-4 py-3">
                                        <Link
                                            href={`/notes/${note.id}/edit`}
                                            className="font-medium text-panel-text hover:underline"
                                        >
                                            {note.title}
                                        </Link>
                                    </td>
                                    <td className="px-4 py-3 text-subtle-text">
                                        {note.class?.classId ??
                                            note.module?.parentClass.classId ??
                                            "—"}
                                    </td>
                                    <td className="px-4 py-3 text-subtle-text">
                                        {formatRelativeTime(note.updatedAt)}
                                    </td>
                                    <td className="px-4 py-3 text-subtle-text">
                                        {note.visibility === "PUBLIC" ? "Public" : "Private"}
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