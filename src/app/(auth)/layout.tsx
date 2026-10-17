import SiteHeader from "@/app/components/header";

export default function AuthLayout({
                                       children,
                                   }: {
    children: React.ReactNode;
}) {
    return (
        <div className="flex min-h-screen flex-col">
            <SiteHeader />
            <div className="flex flex-1 items-center justify-center">
                <div className="w-full max-w-md px-8 py-16">{children}</div>
            </div>
        </div>
    );
}