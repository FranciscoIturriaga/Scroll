
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/app/lib/auth";
import Sidebar from "@/app/components/sidebar";
import SiteHeader from "@/app/components/header";


export default async function AppLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const user = await getCurrentUser();
    if (!user) redirect("/login");

    return (
        <div className="flex min-h-screen min-w-0">
            <Sidebar isAdmin={user.role === "ADMIN"} />
            <div className="flex min-w-0 flex-1 flex-col">
                <SiteHeader showLogo={false} showMobileNavigation />
                <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
                    {children}
                </main>
            </div>
        </div>
    );
}
