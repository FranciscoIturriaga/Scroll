import { redirect } from "next/navigation";
import SiteHeader from "@/app/components/header";
import { getCurrentUser } from "@/app/lib/auth";

export default async function HomePage() {
    const user = await getCurrentUser();
    /**
     * If already logged in, go to /home
     */
    if (user) redirect("/home");

    return (
        <div className="flex min-h-screen flex-col">
            <SiteHeader />
            <main className="flex flex-1 items-center justify-center px-8 py-24">
                <div className="max-w-3xl text-center">
                    <h1 className="mb-6 text-5xl font-semibold tracking-tight text-page-text">
                        Scroll
                    </h1>
                    <p className="mx-auto max-w-2xl text-lg leading-8 text-subtle-text">
                        a note-taking app.
                    </p>
                </div>
            </main>
        </div>
    );
}