import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/app/lib/auth";
import UsernameForm from "@/app/components/usernameForm";
import PasswordForm from "@/app/components/passwordForm";

export default async function SettingsPage() {
    const user = await getCurrentUser();
    if (!user) redirect("/login");

    return (
        <div className="mx-auto max-w-2xl">
            <div className="mb-6 flex flex-col gap-1">
                <h1 className="text-2xl font-semibold text-page-text">Settings</h1>
                <p className="text-sm text-subtle-text">
                    Signed in as {user.email}.{" "}
                    <Link href="/profile" className="underline">
                        View your profile
                    </Link>
                </p>
            </div>

            <section className="mb-6 rounded-xl border border-divider bg-panel p-6">
                <h2 className="mb-4 text-lg font-semibold text-panel-text">Username</h2>
                <UsernameForm username={user.username} />
            </section>

            <section className="rounded-xl border border-divider bg-panel p-6">
                <h2 className="mb-4 text-lg font-semibold text-panel-text">Password</h2>
                <PasswordForm />
            </section>
        </div>
    );
}
