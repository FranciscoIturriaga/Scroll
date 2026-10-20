import { requireAdmin } from "@/app/lib/auth";
import { getUsers, setBanned, setRole } from "./actions";

// Formats the join date, i.e.: Oct 20, 2026 
function formatDate(date: Date): string {
    return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
}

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

            <div className="overflow-hidden rounded-xl border border-divider">
                <table className="w-full text-left text-sm">
                    <thead className="bg-panel">
                    <tr className="border-b border-divider">
                        <th className="px-4 py-3 font-medium text-subtle-text">User</th>
                        <th className="px-4 py-3 font-medium text-subtle-text">Role</th>
                        <th className="px-4 py-3 font-medium text-subtle-text">Status</th>
                        <th className="px-4 py-3 font-medium text-subtle-text">Notes</th>
                        <th className="px-4 py-3 font-medium text-subtle-text">Joined</th>
                        <th className="px-4 py-3 font-medium text-subtle-text">Actions</th>
                    </tr>
                    </thead>
                    <tbody>
                    {users.map((u) => (
                        <tr
                            key={u.id}
                            className="border-b border-divider hover:bg-panel"
                        >
                            <td className="px-4 py-3">
                                <p className="font-medium text-panel-text">{u.username}</p>
                                <p className="text-xs text-subtle-text">{u.email}</p>
                            </td>
                            <td className="px-4 py-3 text-subtle-text">
                                {u.role === "ADMIN" ? "Administrator" : "Student"}
                            </td>
                            <td className="px-4 py-3">
                                {u.banned ? (
                                    <span className="rounded-full bg-error px-2.5 py-0.5 text-xs text-error-text">
                                        Banned
                                    </span>
                                ) : (
                                    <span className="text-subtle-text">Active</span>
                                )}
                            </td>
                            <td className="px-4 py-3 text-subtle-text">{u._count.notes}</td>
                            <td className="px-4 py-3 text-subtle-text">
                                {formatDate(u.createdAt)}
                            </td>
                            <td className="px-4 py-3">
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
            </div>
        </div>
    );
}
