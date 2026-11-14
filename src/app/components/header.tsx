import Link from "next/link";
import { getCurrentUser } from "@/app/lib/auth";
import UserMenu from "./userMenu";
import ThemeToggle from "./themeToggle";
import MobileSearch from "./mobileSearch";
import MobileSidebar from "./mobileSidebar";

type Props = {
    /** Hides the title logo when the sidebar is displayed */
    showLogo?: boolean;
    showMobileNavigation?: boolean;

};

export default async function SiteHeader({
    showLogo = true,
    showMobileNavigation = false,
}: Props) {
    const user = await getCurrentUser();
    const roleLabel = user?.role === "ADMIN" ? "Administrator" : "Student";

    return (
        <header className="sticky top-0 z-30 flex w-full min-w-0 flex-wrap items-center justify-between gap-4 border-b border-divider bg-page px-4 py-3 lg:static lg:flex-nowrap lg:px-6">
            {showMobileNavigation && (
                <MobileSidebar isAdmin={user?.role === "ADMIN"} />
            )}
            {/* Shows the logo on the left when sidebar is unavailable */}
            <div className="flex items-center">
                {showLogo && (
                    <Link
                        href="/"
                        className="text-2xl font-bold tracking-tight text-page-text transition-colors hover:text-subtle-text"
                    >
                        Scroll
                    </Link>
                )}
            </div>

            {/* Search bar - always centered */}
            {user && (
                <div className="hidden min-w-0 flex-1 px-4 md:block md:max-w-md lg:mx-auto">
                    <SearchBar />
                </div>
            )}

            {/* Theme toggle, notification button, user menu - right side */}
            <div className="flex shrink-0 items-center gap-3">
                {user ? (
                    <>
                        <MobileSearch />
                        <ThemeToggle />
                        <button
                            type="button"
                            aria-label="Notifications"
                            className="rounded-lg border border-divider p-2 text-subtle-text transition-colors hover:bg-outline-hover"
                        >
                            <BellIcon />
                        </button>
                        <UserMenu username={user.username} roleLabel={roleLabel} />
                    </>
                ) : (
                    <nav className="flex gap-3">
                        <Link href="/login" className="btn-outline">
                            Log in
                        </Link>
                        <Link href="/register" className="btn-outline">
                            Register
                        </Link>
                    </nav>
                )}
            </div>
        </header>
    );
}

function SearchBar() {
    return (
        <div className="relative">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle-text">
        <SearchIcon />
      </span>
            <input
                type="search"
                placeholder="Search"
                className="w-full rounded-lg border border-divider bg-panel py-2 pl-10 pr-4 text-sm text-panel-text focus:outline-none"
            />
        </div>
    );
}

function SearchIcon() {
    return (
        <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
        </svg>
    );
}

function BellIcon() {
    return (
        <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
    );
}