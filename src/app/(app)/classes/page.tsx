import Link from "next/link";
import { getCurrentUser } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import { paginate } from "@/app/lib/pagination";
import { parsePageParam, buildPageHref } from "@/app/lib/pagination";
import Pagination from "@/app/components/pagination";

type Props = {
    searchParams: Promise<{ page?: string }>;
};

export default async function ClassesPage({ searchParams }: Props) {
    const user = await getCurrentUser();
    if (!user) return null;

    const params = await searchParams;
    const requestedPage = parsePageParam(params.page);

    const where = { userId: user.id };
    const { items: enrollments, total, page, totalPages } = await paginate({
        page: requestedPage,
        count: () => prisma.enrollment.count({ where }),
        find: ({ skip, take }) =>
            prisma.enrollment.findMany({
                where,
                include: {
                    class: {
                        include: {
                            _count: {
                                select: {
                                    modules: true,
                                    notes: { where: { visibility: "PUBLIC" } },
                                },
                            },
                        },
                    },
                },
                orderBy: [{ class: { classId: "asc" } }, { id: "asc" }],
                skip,
                take,
            }),
    });

    const classes = enrollments.map((e) => ({
        id: e.class.id,
        classId: e.class.classId,
        name: e.class.name,
        moduleCount: e.class._count.modules,
        publicNoteCount: e.class._count.notes,
    }));

    return (
        <div className="mx-auto max-w-5xl">
            <div className="mb-6 flex items-center justify-between">
                <h1 className="text-2xl font-semibold text-page-text">My Classes</h1>
                <Link
                    href="/classes/enroll"
                    className="flex items-center gap-2 rounded-full bg-action px-5 py-2.5 text-sm font-medium text-action-text transition-colors hover:bg-action-hover"
                >
                    <PlusIcon />
                    Enroll in a class
                </Link>
            </div>

            {total === 0 ? (
                <div className="rounded-xl border border-divider bg-panel px-6 py-12 text-center">
                    <p className="mb-2 text-lg font-medium text-panel-text">
                        You haven&apos;t enrolled in any classes yet
                    </p>
                    <p className="text-sm text-subtle-text">
                        Click &quot;Enroll in a class&quot; above to join your first one.
                    </p>
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {classes.map((cls) => (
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
                                        <p className="text-subtle-text">Modules</p>
                                        <p className="font-medium text-panel-text">
                                            {cls.moduleCount}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-subtle-text">Public notes</p>
                                        <p className="font-medium text-panel-text">
                                            {cls.publicNoteCount}
                                        </p>
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>

                    <Pagination
                        currentPage={page}
                        totalPages={totalPages}
                        buildHref={(p) => buildPageHref("/classes", params, p)}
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
