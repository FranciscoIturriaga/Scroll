import Link from "next/link";
import { getCurrentUser } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import { EnrollButton, LeaveClassButton } from "@/app/components/enrollButton";

export default async function EnrollPage() {
    const user = await getCurrentUser();
    if (!user) return null;

    const classes = await prisma.class.findMany({
        orderBy: { classId: "asc" },
        include: {
            _count: {
                select: {
                    modules: true,
                    notes: { where: { visibility: "PUBLIC" } },
                },
            },
            enrollments: {
                where: { userId: user.id },
                select: { id: true },
            },
        },
    });

    return (
        <div className="mx-auto max-w-3xl">
            <Link
                href="/classes"
                className="mb-4 inline-flex items-center gap-1.5 text-sm text-subtle-text transition-colors hover:text-page-text"
            >
                <ArrowLeftIcon />
                Back to classes
            </Link>

            <h1 className="mb-2 text-2xl font-semibold text-page-text">
                Enroll in a class
            </h1>
            <p className="mb-6 text-sm text-subtle-text">
                Browse the classes below. Click one to view its modules, or enroll directly.
            </p>

            {classes.length === 0 ? (
                <p className="rounded-xl border border-divider bg-panel px-6 py-12 text-center text-sm text-subtle-text">
                    No classes are available yet.
                </p>
            ) : (
                <ul className="overflow-hidden rounded-xl border border-divider">
                    {classes.map((cls) => {
                        const enrolled = cls.enrollments.length > 0;
                        return (
                            <li
                                key={cls.id}
                                className="flex items-center justify-between gap-4 border-b border-divider px-4 py-3 last:border-b-0 hover:bg-panel"
                            >
                                <Link
                                    href={`/classes/${cls.classId}`}
                                    className="min-w-0 flex-1"
                                >
                                    <p className="text-xs font-medium uppercase tracking-wide text-subtle-text">
                                        {cls.classId}
                                    </p>
                                    <p className="truncate font-medium text-page-text">
                                        {cls.name}
                                    </p>
                                    <p className="mt-0.5 text-xs text-subtle-text">
                                        {cls._count.modules} module
                                        {cls._count.modules === 1 ? "" : "s"}
                                        {" · "}
                                        {cls._count.notes} public note
                                        {cls._count.notes === 1 ? "" : "s"}
                                    </p>
                                </Link>
                                <div className="shrink-0">
                                    {enrolled ? (
                                        <LeaveClassButton classId={cls.id} />
                                    ) : (
                                        <EnrollButton classId={cls.id} />
                                    )}
                                </div>
                            </li>
                        );
                    })}
                </ul>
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
