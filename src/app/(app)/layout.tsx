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
        <div className="flex min-h-screen">
            <Sidebar isAdmin={user.role === "ADMIN"} />

            <div className="flex min-w-0 flex-1 flex-col">
                <SiteHeader showLogo={false} />
                <main className="flex-1 px-8 py-8">{children}</main>
            </div>
        </div>
    );
}