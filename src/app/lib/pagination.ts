export const DEFAULT_PAGE_SIZE = 20;

export type Paginated<T> = {
    items: T[];
    total: number;
    page: number;
    totalPages: number;
};

/** Always returns at least 1 page. */
export function clampPage(page: number, totalPages: number): number {
    return Math.min(Math.max(1, page), Math.max(1, totalPages));
}

export function parsePageParam(
    raw: string | string[] | undefined,
    fallback = 1,
): number {
    const str = Array.isArray(raw) ? raw[0] : raw;
    if (!str) return fallback;
    const n = Number.parseInt(str, 10);
    return Number.isFinite(n) && n > 0 ? n : fallback;
}

/**
 * Builds a URL for a target page.
 */
export function buildPageHref(
    pathname: string,
    currentSearchParams: Record<string, string | string[] | undefined>,
    page: number,
): string {
    const next = new URLSearchParams();
    for (const [key, value] of Object.entries(currentSearchParams)) {
        if (key === "page" || value === undefined) continue;
        if (Array.isArray(value)) {
            for (const v of value) next.append(key, v);
        } else {
            next.set(key, value);
        }
    }
    if (page > 1) next.set("page", String(page));

    const qs = next.toString();
    return qs ? `${pathname}?${qs}` : pathname;
}

/**
 * Runs a count-then-find paginated query.
 * Count runs first so an out-of-range requested page can be clamped.
 */
export async function paginate<T>(args: {
    page: number;
    pageSize?: number;
    count: () => Promise<number>;
    find: (range: { skip: number; take: number }) => Promise<T[]>;
}): Promise<Paginated<T>> {
    const pageSize = args.pageSize ?? DEFAULT_PAGE_SIZE;
    const total = await args.count();
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const page = clampPage(args.page, totalPages);

    const items = await args.find({
        skip: (page - 1) * pageSize,
        take: pageSize,
    });

    return { items, total, page, totalPages };
}
