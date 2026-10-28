import Link from "next/link";
import { getProfile } from "./actions";

// Formats the join date. Example: Oct 20, 2026
function formatDate(date: Date): string {
    return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
}

export default async function ProfilePage() {
    const profile = await getProfile();
    const roleLabel = profile.role === "ADMIN" ? "Administrator" : "Student";

    const details = [
        { label: "Email", value: profile.email },
        { label: "Member since", value: formatDate(profile.createdAt) },
        { label: "Notes", value: String(profile._count.notes) },
        { label: "Classes", value: String(profile._count.enrollments) },
    ];

    return (
        <div className="mx-auto max-w-2xl">
            <h1 className="mb-6 text-2xl font-semibold text-page-text">Profile</h1>

            <section className="rounded-xl border border-divider bg-panel p-6">
                <div className="mb-6 flex items-center gap-4">
                    <div
                        aria-hidden="true"
                        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-action text-xl font-semibold text-action-text"
                    >
                        {profile.username.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                        <p className="truncate text-xl font-semibold text-panel-text">
                            {profile.username}
                        </p>
                        <p className="text-sm text-subtle-text">{roleLabel}</p>
                    </div>
                </div>

                <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {details.map((d) => (
                        <div key={d.label} className="min-w-0">
                            <dt className="text-xs font-medium uppercase tracking-wide text-subtle-text">
                                {d.label}
                            </dt>
                            <dd className="truncate text-sm text-panel-text">{d.value}</dd>
                        </div>
                    ))}
                </dl>
            </section>

            <Link href="/settings" className="btn-outline mt-6 inline-block">
                Account settings
            </Link>
        </div>
    );
}
