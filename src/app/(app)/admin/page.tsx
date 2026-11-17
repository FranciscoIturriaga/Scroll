import { requireAdmin } from "@/app/lib/auth";
import { formatDate } from "@/app/lib/date";
import { getUsers, setBanned, setRole } from "./actions";
import ScrollableTable from "@/app/components/scrollableTable";

// Divider line and soft shadow on the sticky User column, shown once the table is scrolled
const STICKY_EDGE_CLASSES =
    "group-data-[scrolled=true]/scroll:shadow-[inset_-1px_0_0_var(--divider),6px_0_8px_-6px_rgb(0_0_0/0.25)]";

export default async function AdminPage() {
    const admin = await requireAdmin();
    const users = await getUsers();

    return (
        <div className="mx-auto max-w-5xl">
            <h1 className="mb-2 text-2xl font-semibold text-page-text">
                Admin
            </h1>
            <p className="mb-6 text-sm text-subtle-text">
                {users.length} user{users.length === 1 ? "" : "s"}. Banned users can&apos;t log
                in, and are signed out right away.
            </p>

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
                                {u.banned ? (
                                    <span className="rounded-full bg-error px-2.5 py-0.5 text-xs text-error-text">
                                        Banned
                                    </span>
                                ) : (
                                    <span className="text-subtle-text">Active</span>
                                )}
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
    );
}
