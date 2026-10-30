"use client";

import { useFormStatus } from "react-dom";
import { toggleFavorite } from "@/app/(app)/notes/actions";

type Props = {
    noteId: string;
    isFavorited: boolean;
};

export default function FavoriteButton({ noteId, isFavorited }: Props) {
    return (
        <form action={toggleFavorite.bind(null, noteId)}>
            <FavoriteSubmit isFavorited={isFavorited} />
        </form>
    );
}

function FavoriteSubmit({ isFavorited }: Omit<Props, "noteId">) {
    const { pending } = useFormStatus();
    return (
        <button
            type="submit"
            disabled={pending}
            aria-label={isFavorited ? "Remove from favorites" : "Add to favorites"}
            title={isFavorited ? "Remove from favorites" : "Add to favorites"}
            className="rounded-lg border border-divider p-1.5 text-subtle-text transition-colors hover:bg-outline-hover disabled:opacity-50"
        >
            <HeartIcon filled={isFavorited} />
        </button>
    );
}

function HeartIcon({ filled }: { filled: boolean }) {
    return (
        <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill={filled ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className={filled ? "text-red-500" : ""}
        >
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
        </svg>
    );
}
