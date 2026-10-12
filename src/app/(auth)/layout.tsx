/**
 * Shared layout for authentication pages (login, register).
 * Currently only for centering the page under the header.
 */
export default function AuthLayout({
                                       children,
                                   }: {
    children: React.ReactNode;
}) {
    return (
        <div className="flex flex-1 items-center justify-center">
            <div className="w-full max-w-md px-8 py-16">{children}</div>
        </div>
    );
}