"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

type ClassOption = {
    id: string;
    classId: string;
    name: string;
};

type Props = {
    q: string;
    classId: string;
    sort: "newest" | "favorited";
    classes: ClassOption[];
    showMyClasses: boolean;
    children: React.ReactNode;
};

type Filters = {
    q: string;
    classId: string;
    sort: string;
};

const SEARCH_DELAY_MS = 300;

export default function DiscoverFilters({
    q,
    classId,
    sort,
    classes,
    showMyClasses,
    children,
}: Props) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const [isPending, startTransition] = useTransition();
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const [query, setQuery] = useState(q);
    const [classValue, setClassValue] = useState(classId);
    const [sortValue, setSortValue] = useState<string>(sort);

    // Sync with the URL when it changes from outside this form (links, back/forward).
    // pushedQ is the last search we sent, so our own debounced updates don't overwrite typing.
    const [pushedQ, setPushedQ] = useState(q);
    const [prevProps, setPrevProps] = useState({ q, classId, sort });
    if (prevProps.q !== q || prevProps.classId !== classId || prevProps.sort !== sort) {
        setPrevProps({ q, classId, sort });
        if (q !== pushedQ) {
            setQuery(q);
            setPushedQ(q);
        }
        setClassValue(classId);
        setSortValue(sort);
    }

    useEffect(() => {
        return () => {
            if (timerRef.current) clearTimeout(timerRef.current);
        };
    }, []);

    function cancelPendingSearch() {
        if (timerRef.current) {
            clearTimeout(timerRef.current);
            timerRef.current = null;
        }
    }

    function navigate(filters: Filters) {
        const params = new URLSearchParams(searchParams.toString());
        params.delete("page");

        const search = filters.q.trim();
        if (search) params.set("q", search);
        else params.delete("q");

        if (filters.classId) params.set("class", filters.classId);
        else params.delete("class");

        if (filters.sort && filters.sort !== "newest") params.set("sort", filters.sort);
        else params.delete("sort");

        setPushedQ(search);
        const qs = params.toString();
        startTransition(() => {
            router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
        });
    }

    function handleQueryChange(e: React.ChangeEvent<HTMLInputElement>) {
        const next = e.target.value;
        setQuery(next);
        cancelPendingSearch();
        timerRef.current = setTimeout(() => {
            timerRef.current = null;
            navigate({ q: next, classId: classValue, sort: sortValue });
        }, SEARCH_DELAY_MS);
    }

    function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        cancelPendingSearch();
        navigate({ q: query, classId: classValue, sort: sortValue });
    }

    function handleClassChange(e: React.ChangeEvent<HTMLSelectElement>) {
        const next = e.target.value;
        setClassValue(next);
        cancelPendingSearch();
        navigate({ q: query, classId: next, sort: sortValue });
    }

    function handleSortChange(e: React.ChangeEvent<HTMLSelectElement>) {
        const next = e.target.value;
        setSortValue(next);
        cancelPendingSearch();
        navigate({ q: query, classId: classValue, sort: next });
    }

    // Empties only the search text and updates the URL right away, keeping class and sort.
    function handleClearSearch() {
        cancelPendingSearch();
        setQuery("");
        navigate({ q: "", classId: classValue, sort: sortValue });
        inputRef.current?.focus();
    }

    function handleClear() {
        cancelPendingSearch();
        setQuery("");
        setClassValue("");
        setSortValue("newest");
        setPushedQ("");
        startTransition(() => {
            router.replace(pathname, { scroll: false });
        });
    }

    const hasFilters = query.trim() !== "" || classValue !== "" || sortValue !== "newest";

    return (
        <>
            <form
                role="search"
                onSubmit={handleSubmit}
                className="mb-8 flex flex-wrap items-center gap-3"
            >
                <div className="relative w-full sm:w-auto sm:min-w-64 sm:flex-1">
                    <label htmlFor="discover-q" className="sr-only">
                        Search by title
                    </label>
                    <SearchIcon />
                    <input
                        ref={inputRef}
                        id="discover-q"
                        type="search"
                        name="q"
                        value={query}
                        onChange={handleQueryChange}
                        placeholder="Search by title"
                        className="input-field mt-0 pl-10 pr-10 focus:outline-none [&::-webkit-search-cancel-button]:appearance-none"
                    />
                    {query && (
                        <button
                            type="button"
                            aria-label="Clear search"
                            onClick={handleClearSearch}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-subtle-text transition-colors hover:text-page-text"
                        >
                            <ClearIcon />
                        </button>
                    )}
                </div>
                <div className="relative min-w-0 flex-1 sm:flex-none">
                    <label htmlFor="discover-class" className="sr-only">
                        Class
                    </label>
                    <select
                        id="discover-class"
                        name="class"
                        value={classValue}
                        onChange={handleClassChange}
                        className="input-field mt-0 appearance-none pr-10 sm:max-w-xs"
                    >
                        <option value="">All classes</option>
                        {showMyClasses && <option value="mine">My classes</option>}
                        {classes.map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.classId} · {c.name}
                            </option>
                        ))}
                    </select>
                    <ChevronDownIcon />
                </div>
                <div className="relative min-w-0 flex-1 sm:flex-none">
                    <label htmlFor="discover-sort" className="sr-only">
                        Sort
                    </label>
                    <select
                        id="discover-sort"
                        name="sort"
                        value={sortValue}
                        onChange={handleSortChange}
                        className="input-field mt-0 appearance-none pr-10"
                    >
                        <option value="newest">Newest</option>
                        <option value="favorited">Most favorited</option>
                    </select>
                    <ChevronDownIcon />
                </div>
                {hasFilters && (
                    <button type="button" onClick={handleClear} className="btn-outline shrink-0">
                        Clear
                    </button>
                )}
            </form>

            <div
                aria-busy={isPending}
                className={`transition-opacity ${isPending ? "opacity-60" : ""}`}
            >
                {children}
            </div>
        </>
    );
}

function SearchIcon() {
    return (
        <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-subtle-text"
        >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
        </svg>
    );
}

function ClearIcon() {
    return (
        <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
        </svg>
    );
}

function ChevronDownIcon() {
    return (
        <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-subtle-text"
        >
            <path d="m6 9 6 6 6-6" />
        </svg>
    );
}
