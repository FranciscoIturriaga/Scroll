import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import { moduleSort } from "@/app/lib/sort";
import { EnrollButton, LeaveClassButton } from "@/app/components/enrollButton";

type Props = {
    params: Promise<{ classId: string }>;
};

export default async function ClassDetailPage({ params }: Props) {
    const { classId } = await params;
    const user = await getCurrentUser();
    if (!user) return null;

    const cls = await prisma.class.findUnique({
        where: { classId },
        include: {
            modules: {
                include: {
                    _count: {
                        select: {
                            notes: { where: { visibility: "PUBLIC" } },
                        },
                    },
                },
            },
            enrollments: {
                where: { userId: user.id },
                select: { id: true },
            },
            _count: {
                select: {
                    // Notes visible to this user: public + their own.
                    notes: { where: { OR: [{ visibility: "PUBLIC" }, { userId: user.id }] } },
                },
            },
        },
    });

    if (!cls) notFound();

    const isEnrolled = cls.enrollments.length > 0;
    const visibleNoteCount = cls._count.notes;
    const sortedModules = moduleSort(cls.modules);

    return (
        <div className="mx-auto max-w-3xl">
            <Link
                href="/classes"
                className="mb-4 inline-flex items-center gap-1.5 text-sm text-subtle-text transition-colors hover:text-page-text"
            >
                <ArrowLeftIcon />
                Back to classes
            </Link>

            {/* ---- Header with enroll/leave ---- */}
            <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="mb-1 text-xs font-medium uppercase tracking-wide text-subtle-text">
                        {cls.classId}
                    </p>
                    <h1 className="text-2xl font-semibold text-page-text">
                        {cls.name}
                    </h1>
                </div>
                <div className="shrink-0">
                    {isEnrolled ? (
                        <LeaveClassButton classId={cls.id} />
                    ) : (
                        <EnrollButton classId={cls.id} />
                    )}
                </div>
            </div>

            {/* Note */}
            <div className="mb-8 flex items-center justify-between gap-3 rounded-xl border border-divider bg-panel px-5 py-4">
                <div>
                    <p className="text-sm text-subtle-text">Notes in this class</p>
                    <p className="text-2xl font-semibold text-panel-text">
                        {visibleNoteCount}
                    </p>
                </div>
                <Link
                    href={`/classes/${cls.classId}/notes`}
                    className="flex items-center gap-1.5 rounded-full border border-divider px-4 py-2 text-sm font-medium text-outline-text transition-colors hover:bg-outline-hover"
                >
                    Browse notes
                    <ChevronRightIcon />
                </Link>
            </div>

            {/* Module list */}
            <section>
                <h2 className="mb-4 text-lg font-semibold text-page-text">
                    Modules
                </h2>

                {sortedModules.length === 0 ? (
                    <p className="rounded-lg border border-divider bg-panel px-4 py-6 text-sm text-subtle-text">
                        This class has no modules yet.
                    </p>
                ) : (
                    <ul className="overflow-hidden rounded-xl border border-divider">
                        {sortedModules.map((m) => (
                            <li
                                key={m.id}
                                className="border-b border-divider last:border-b-0"
                            >
                                <Link
                                    href={`/modules/${m.id}`}
                                    className="flex items-center justify-between gap-4 px-4 py-3 transition-colors hover:bg-panel"
                                >
                                    <div className="min-w-0">
                                        <p className="truncate font-medium text-page-text">
                                            {m.name}
                                        </p>
                                        <p className="mt-0.5 text-xs text-subtle-text">
                                            {m._count.notes} public note
                                            {m._count.notes === 1 ? "" : "s"}
                                        </p>
                                    </div>
                                    <ChevronRightIcon />
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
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

function ChevronRightIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 text-subtle-text">
            <path d="m9 18 6-6-6-6" />
        </svg>
    );
}
