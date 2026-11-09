import Link from "next/link";

type Props = {
    currentPage: number;
    totalPages: number;
    buildHref: (page: number) => string;
};

const BASE_CLASSES =
    "rounded-md border border-divider px-3 py-1.5 text-sm transition-colors";

const ACTIVE_CLASSES = `${BASE_CLASSES} text-page-text hover:bg-panel`;
const DISABLED_CLASSES = `${BASE_CLASSES} text-subtle-text opacity-50 cursor-default`;

export default function Pagination({ currentPage, totalPages, buildHref }: Props) {
    if (totalPages <= 1) return null;

    const hasPrev = currentPage > 1;
    const hasNext = currentPage < totalPages;

    return (
        <nav
            aria-label="Pagination"
            className="mt-6 grid grid-cols-3 items-center"
        >
            <div className="justify-self-start">
                {hasPrev ? (
                    <Link href={buildHref(currentPage - 1)} className={ACTIVE_CLASSES}>
                        ← Previous
                    </Link>
                ) : (
                    <button type="button" disabled className={DISABLED_CLASSES}>
                        ← Previous
                    </button>
                )}
            </div>

            <span className="justify-self-center text-sm text-subtle-text">
                Page {currentPage} of {totalPages}
            </span>

            <div className="justify-self-end">
                {hasNext ? (
                    <Link href={buildHref(currentPage + 1)} className={ACTIVE_CLASSES}>
                        Next →
                    </Link>
                ) : (
                    <button type="button" disabled className={DISABLED_CLASSES}>
                        Next →
                    </button>
                )}
            </div>
        </nav>
    );
}
