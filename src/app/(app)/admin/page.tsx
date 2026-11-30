import { requireAdmin } from "@/app/lib/auth";
import { formatDate } from "@/app/lib/date";
import { getUsers, setBanned, setRole } from "./actions";
import ScrollableTable from "@/app/components/scrollableTable";

// Divider line and soft shadow on the sticky User column, shown once the table is scrolled
const STICKY_EDGE_CLASSES =
    "group-data-[scrolled=true]/scroll:shadow-[inset_-1px_0_0_var(--divider),6px_0_8px_-6px_rgb(0_0_0/0.25)]";

// Muted status pill colors, used by both the cards and the table
const STATUS_PILL_CLASSES = "rounded-full border px-2.5 py-0.5 text-xs";
const ACTIVE_PILL_CLASSES =
    "border-green-700/25 bg-green-700/10 text-green-800 dark:border-green-400/25 dark:bg-green-950/60 dark:text-green-300";
const BANNED_PILL_CLASSES =
    "border-red-700/25 bg-red-700/10 text-red-800 dark:border-red-400/25 dark:bg-red-950/60 dark:text-red-300";

function StatusPill({ banned }: { banned: boolean }) {
    return (
        <span className={`${STATUS_PILL_CLASSES} ${banned ? BANNED_PILL_CLASSES : ACTIVE_PILL_CLASSES}`}>
            {banned ? "Banned" : "Active"}
        </span>
    );
}

export default async function AdminPage() {
    const admin = await requireAdmin();
    const users = await getUsers();

    return (
        <div className="@container mx-auto max-w-5xl">
            <h1 className="mb-2 text-2xl font-semibold text-page-text">
                Admin
            </h1>
            <p className="mb-6 text-sm text-subtle-text">
                {users.length} user{users.length === 1 ? "" : "s"}. Banned users can&apos;t log
                in, and are signed out right away.
            </p>

            {/* Narrow content area: one card per user instead of the table.
                The switch width is the table's measured minimum width, plus a little margin. */}
            <ul className="space-y-3 @min-[820px]:hidden">
                {users.map((u) => (
                    <li
                        key={u.id}
                        className="rounded-xl border border-divider bg-panel p-4 text-sm"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                                <p className="truncate font-medium text-panel-text">{u.username}</p>
                                <p className="truncate text-xs text-subtle-text">{u.email}</p>
                            </div>
                            {u.id === admin.id ? (
                                <span className="shrink-0 text-xs text-subtle-text">You</span>
                            ) : (
                                <div className="flex shrink-0 flex-wrap justify-end gap-2">
                                    <form action={setBanned.bind(null, u.id, !u.banned)}>
                                        <button
                                            type="submit"
                                            className="btn-outline px-3 py-1 text-xs"
                                        >
                                            {u.banned ? "Unban" : "Ban"}
                                        </button>
                                    </form>
                                    <form
                                        action={setRole.bind(
                                            null,
                                            u.id,
                                            u.role === "ADMIN" ? "USER" : "ADMIN"
                                        )}
                                    >
                                        <button
                                            type="submit"
                                            className="btn-outline px-3 py-1 text-xs"
                                        >
                                            {u.role === "ADMIN" ? "Make student" : "Make admin"}
                                        </button>
                                    </form>
                                </div>
                            )}
                        </div>
                        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-subtle-text">
                            <StatusPill banned={u.banned} />
                            <span>
                                {u.role === "ADMIN" ? "Administrator" : "Student"} ·{" "}
                                {u._count.notes} note{u._count.notes === 1 ? "" : "s"} ·{" "}
                                {formatDate(u.createdAt)}
                            </span>
                        </div>
                    </li>
                ))}
            </ul>

            {/* Content area wide enough for the full table */}
            <div className="hidden @min-[820px]:block">
            <ScrollableTable>
                <table className="w-full min-w-3xl text-left text-sm">
                    <thead className="bg-panel">
                    <tr className="border-b border-divider">
                        <th className={`sticky left-0 z-10 bg-panel px-3 py-3 font-medium text-subtle-text sm:px-4 ${STICKY_EDGE_CLASSES}`}>
                            User
                        </th>
                        <th className="px-3 py-3 font-medium text-subtle-text sm:px-4">Role</th>
                        <th className="px-3 py-3 font-medium text-subtle-text sm:px-4">Status</th>
                        <th className="px-3 py-3 font-medium text-subtle-text sm:px-4">Notes</th>
                        <th className="px-3 py-3 font-medium text-subtle-text sm:px-4">Joined</th>
                        <th className="px-3 py-3 font-medium text-subtle-text sm:px-4">Actions</th>
                    </tr>
                    </thead>
                    <tbody>
                    {users.map((u) => (
                        <tr
                            key={u.id}
                            className="group border-b border-divider hover:bg-panel"
                        >
                            <td className={`sticky left-0 z-10 bg-page px-3 py-3 group-hover:bg-panel sm:px-4 ${STICKY_EDGE_CLASSES}`}>
                                <p className="font-medium text-panel-text">{u.username}</p>
                                <p className="text-xs text-subtle-text">{u.email}</p>
                            </td>
                            <td className="whitespace-nowrap px-3 py-3 text-subtle-text sm:px-4">
                                {u.role === "ADMIN" ? "Administrator" : "Student"}
                            </td>
                            <td className="whitespace-nowrap px-3 py-3 sm:px-4">
                                <StatusPill banned={u.banned} />
                            </td>
                            <td className="px-3 py-3 text-subtle-text sm:px-4">{u._count.notes}</td>
                            <td className="whitespace-nowrap px-3 py-3 text-subtle-text sm:px-4">
                                {formatDate(u.createdAt)}
                            </td>
                            <td className="whitespace-nowrap px-3 py-3 sm:px-4">
                                {u.id === admin.id ? (
                                    <span className="text-xs text-subtle-text">You</span>
                                ) : (
                                    <div className="flex gap-2">
                                        <form action={setBanned.bind(null, u.id, !u.banned)}>
                                            <button
                                                type="submit"
                                                className="btn-outline px-3 py-1 text-xs"
                                            >
                                                {u.banned ? "Unban" : "Ban"}
                                            </button>
                                        </form>
                                        <form
                                            action={setRole.bind(
                                                null,
                                                u.id,
                                                u.role === "ADMIN" ? "USER" : "ADMIN"
                                            )}
                                        >
                                            <button
                                                type="submit"
                                                className="btn-outline px-3 py-1 text-xs"
                                            >
                                                {u.role === "ADMIN" ? "Make student" : "Make admin"}
                                            </button>
                                        </form>
                                    </div>
                                )}
                            </td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            </ScrollableTable>
            </div>
        </div>
    );
}
