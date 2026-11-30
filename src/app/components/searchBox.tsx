"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { searchAll, type SearchResults } from "@/app/(app)/search/actions";

type Props = {
    autoFocus?: boolean;
    /** Called after a result is chosen (the mobile popup uses this to close itself) */
    onNavigate?: () => void;
};

type Option = {
    key: string;
    href: string;
    group: "Classes" | "Modules" | "Notes";
    tag: string;
    label: string;
    detail?: string;
    badge?: string;
};

const DEBOUNCE_MS = 250;
const MIN_QUERY_LENGTH = 2;

// Flattens the grouped results into one list so the arrow keys can move through every row in order.
function toOptions(results: SearchResults): Option[] {
    return [
        ...results.classes.map((c): Option => ({
            key: `class-${c.id}`,
            href: `/classes/${c.classId}`,
            group: "Classes",
            tag: "Class",
            label: `${c.classId} · ${c.name}`,
            badge: c.enrolled ? "Enrolled" : undefined,
        })),
        ...results.modules.map((m): Option => ({
            key: `module-${m.id}`,
            href: `/modules/${m.id}`,
            group: "Modules",
            tag: "Module",
            label: m.name,
            detail: m.classId,
        })),
        ...results.notes.map((n): Option => {
            const location = [n.classId, n.moduleName].filter(Boolean).join(" › ");
            return {
                key: `note-${n.id}`,
                href: `/notes/${n.id}`,
                group: "Notes",
                tag: "Note",
                label: n.title,
                detail: location || undefined,
                badge: n.isOwn ? "Yours" : n.username,
            };
        }),
    ];
}

export default function SearchBox({ autoFocus = false, onNavigate }: Props) {
    const router = useRouter();
    const listId = useId();
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<SearchResults | null>(null);
    // The query the current results belong to, so a stale empty result never shows "No results" for new text.
    const [resultsQuery, setResultsQuery] = useState("");
    const [open, setOpen] = useState(false);
    const [activeIndex, setActiveIndex] = useState(-1);
    const [pending, startTransition] = useTransition();

    const containerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    // Each request gets a number; only the latest one is allowed to update the results.
    const requestRef = useRef(0);

    // Close the dropdown when clicking anywhere outside the search box.
    useEffect(() => {
        function handleMouseDown(e: MouseEvent) {
            if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
        }
        document.addEventListener("mousedown", handleMouseDown);
        return () => document.removeEventListener("mousedown", handleMouseDown);
    }, []);

    // Clear any waiting search when the component goes away.
    useEffect(() => {
        return () => {
            if (timerRef.current) clearTimeout(timerRef.current);
        };
    }, []);

    const trimmed = query.trim();
    const options = results ? toOptions(results) : [];
    const showDropdown = open && trimmed.length >= MIN_QUERY_LENGTH;
    const activeId = activeIndex >= 0 ? `${listId}-option-${activeIndex}` : undefined;

    function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
        const value = e.target.value;
        setQuery(value);
        setActiveIndex(-1);
        setOpen(true);

        if (timerRef.current) clearTimeout(timerRef.current);
        // Invalidate any request still in flight so its response is ignored.
        const requestId = ++requestRef.current;

        if (value.trim().length < MIN_QUERY_LENGTH) {
            setResults(null);
            return;
        }

        timerRef.current = setTimeout(() => {
            startTransition(async () => {
                try {
                    const next = await searchAll(value);
                    if (requestId === requestRef.current) {
                        setResults(next);
                        setResultsQuery(value.trim());
                    }
                } catch {
                    if (requestId === requestRef.current) {
                        setResults({ classes: [], modules: [], notes: [], hasMore: false });
                        setResultsQuery(value.trim());
                    }
                }
            });
        }, DEBOUNCE_MS);
    }

    // Empties the input and results and closes the dropdown.
    function reset() {
        if (timerRef.current) clearTimeout(timerRef.current);
        requestRef.current++;
        setQuery("");
        setResults(null);
        setOpen(false);
        setActiveIndex(-1);
    }

    // Resets the box after a result is chosen.
    function finish() {
        reset();
        onNavigate?.();
    }

    function handleClear() {
        reset();
        inputRef.current?.focus();
    }

    function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
        if (e.key === "Escape") {
            if (open) {
                e.preventDefault();
                setOpen(false);
                setActiveIndex(-1);
            }
            return;
        }

        if (!showDropdown || options.length === 0) return;

        if (e.key === "ArrowDown") {
            e.preventDefault();
            setActiveIndex((i) => (i + 1) % options.length);
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActiveIndex((i) => (i <= 0 ? options.length - 1 : i - 1));
        } else if (e.key === "Enter") {
            e.preventDefault();
            const option = options[activeIndex >= 0 ? activeIndex : 0];
            router.push(option.href);
            finish();
        }
    }

    const groups = (["Classes", "Modules", "Notes"] as const)
        .map((name) => ({
            name,
            items: options
                .map((option, index) => ({ option, index }))
                .filter(({ option }) => option.group === name),
        }))
        .filter((group) => group.items.length > 0);

    return (
        <div ref={containerRef} className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle-text">
                <SearchIcon />
            </span>
            <input
                ref={inputRef}
                type="search"
                placeholder="Search"
                aria-label="Search"
                autoFocus={autoFocus}
                autoComplete="off"
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={showDropdown}
                aria-controls={listId}
                aria-activedescendant={showDropdown ? activeId : undefined}
                value={query}
                onChange={handleChange}
                onKeyDown={handleKeyDown}
                onFocus={() => setOpen(true)}
                className="w-full rounded-lg border border-divider bg-panel py-2 pl-10 pr-10 text-sm text-panel-text focus:outline-none [&::-webkit-search-cancel-button]:appearance-none"
            />
            {query && (
                <button
                    type="button"
                    aria-label="Clear search"
                    onClick={handleClear}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-subtle-text transition-colors hover:text-page-text"
                >
                    <ClearIcon />
                </button>
            )}

            {showDropdown && (
                <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-[calc(100dvh-10rem)] md:max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-xl border border-divider bg-panel py-2 shadow-lg">
                    <div id={listId} role="listbox" aria-label="Search results">
                        {groups.map((group) => (
                            <div key={group.name} role="group" aria-label={group.name}>
                                <div className="px-4 pb-1 pt-2 text-xs font-medium text-subtle-text">
                                    {group.name}
                                </div>
                                {group.items.map(({ option, index }) => (
                                    <Link
                                        key={option.key}
                                        id={`${listId}-option-${index}`}
                                        href={option.href}
                                        role="option"
                                        aria-selected={index === activeIndex}
                                        tabIndex={-1}
                                        onClick={finish}
                                        onMouseEnter={() => setActiveIndex(index)}
                                        className={`flex items-center gap-2 px-4 py-2 text-sm text-panel-text transition-colors hover:bg-outline-hover ${
                                            index === activeIndex ? "bg-outline-hover" : ""
                                        }`}
                                    >
                                        <Tag>{option.tag}</Tag>
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate">{option.label}</span>
                                            {option.detail && (
                                                <span className="block truncate text-xs text-subtle-text">
                                                    {option.detail}
                                                </span>
                                            )}
                                        </span>
                                        {option.badge && (
                                            <Tag className="max-w-32 truncate">{option.badge}</Tag>
                                        )}
                                    </Link>
                                ))}
                            </div>
                        ))}
                    </div>

                    {options.length === 0 && (pending || resultsQuery !== trimmed) ? (
                        <p className="px-4 py-2 text-sm text-subtle-text">Searching…</p>
                    ) : (
                        options.length === 0 && (
                            <p className="px-4 py-2 text-sm text-subtle-text">
                                No results for &ldquo;{trimmed}&rdquo;
                            </p>
                        )
                    )}

                    {results?.hasMore && (
                        <p className="border-t border-divider px-4 pb-1 pt-2 text-xs text-subtle-text">
                            Showing top results. Keep typing to narrow your search.
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}

function Tag({ children, className = "" }: { children: React.ReactNode; className?: string }) {
    return (
        <span className={`shrink-0 rounded-full border border-divider px-2 py-0.5 text-xs text-subtle-text ${className}`}>
            {children}
        </span>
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
