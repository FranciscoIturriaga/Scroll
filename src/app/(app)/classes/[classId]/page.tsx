import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import { moduleSort } from "@/app/lib/sort";
import { paginate } from "@/app/lib/pagination";
import { parsePageParam, buildPageHref } from "@/app/lib/pagination";
import Pagination from "@/app/components/pagination";
import { EnrollButton, LeaveClassButton } from "@/app/components/enrollButton";

type Props = {
    params: Promise<{ classId: string }>;
    searchParams: Promise<{ page?: string }>;
};

export default async function ClassDetailPage({ params, searchParams }: Props) {
    const { classId } = await params;
    const user = await getCurrentUser();
    if (!user) return null;

    const cls = await prisma.class.findUnique({
        where: { classId },
        include: {
            enrollments: {
                where: { userId: user.id },
                select: { id: true },
            },
            _count: {
                select: {
                    notes: {
                        where: {
                            OR: [{ visibility: "PUBLIC" }, { userId: user.id }],
                        },
                    },
                },
            },
        },
    });

    if (!cls) notFound();

    const sp = await searchParams;
    const requestedPage = parsePageParam(sp.page);

    const allModules = await prisma.module.findMany({
        where: { classId: cls.id },
        include: {
            _count: {
                select: {
                    notes: { where: { visibility: "PUBLIC" } },
                },
            },
        },
    });
    const sorted = moduleSort(allModules);

    const { items: modules, total, page, totalPages } = await paginate({
        page: requestedPage,
        count: async () => sorted.length,
        find: async ({ skip, take }) => sorted.slice(skip, skip + take),
    });

    const isEnrolled = cls.enrollments.length > 0;
    const visibleNoteCount = cls._count.notes;

    return (
        <div className="mx-auto max-w-3xl">
            <div className="mb-8 flex items-center justify-between gap-4">
                <Link
                    href="/classes"
                    className="inline-flex items-center gap-1.5 rounded-full border border-divider px-4 py-1.5 text-sm font-medium text-outline-text transition-colors hover:bg-outline-hover"
                >
                    <ArrowLeftIcon />
                    Back to Classes
                </Link>
                <div className="shrink-0">
                    {isEnrolled ? (
                        <LeaveClassButton classId={cls.id} />
                    ) : (
                        <EnrollButton classId={cls.id} />
                    )}
                </div>
            </div>

            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
                <h1 className="text-3xl font-semibold text-page-text">
                    {cls.name}
                </h1>
                <div className="flex items-baseline gap-3">
                    <span className="text-sm text-subtle-text">
                        {visibleNoteCount} note{visibleNoteCount === 1 ? "" : "s"}
                    </span>
                    <Link
                        href={`/classes/${cls.classId}/notes`}
                        className="rounded-full border border-divider px-4 py-1.5 text-sm font-medium text-outline-text transition-colors hover:bg-outline-hover"
                    >
                        Browse notes
                    </Link>
                </div>
            </div>

            <p className="mb-10 text-sm font-medium uppercase tracking-wide text-subtle-text">
                {cls.classId}
            </p>

            <section>
                <h2 className="mb-4 text-lg font-semibold text-page-text">
                    Modules
                </h2>

                {total === 0 ? (
                    <p className="rounded-lg border border-divider bg-panel px-4 py-6 text-sm text-subtle-text">
                        This class has no modules yet.
                    </p>
                ) : (
                    <>
                        <ul className="overflow-hidden rounded-xl border border-divider">
                            {modules.map((m) => (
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

                        <Pagination
                            currentPage={page}
                            totalPages={totalPages}
                            buildHref={(p) => buildPageHref(`/classes/${cls.classId}`, sp, p)}
                        />
                    </>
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
