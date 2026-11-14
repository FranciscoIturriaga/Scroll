import Link from "next/link";

const navBar = [
    { href: "/home", label: "Home" },
    { href: "/notes", label: "My Notes" },
    { href: "/classes", label: "Classes" },
    { href: "/discover", label: "Discover" },       //TODO: a search page
    { href: "/favorites", label: "Favorites" },     //TODO: favorited notes
    { href: "/shared", label: "Shared With Me" },   //TODO: shared notes
    { href: "/settings", label: "Settings" },       //TODO: user settings
];

type Props = {
// Shows the Admin link. Only pass true for admins 
    isAdmin?: boolean;
};

export default function Sidebar({ isAdmin = false }: Props) {
    const links = isAdmin ? [...navBar, { href: "/admin", label: "Admin" }] : navBar;

    return (
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-divider bg-panel lg:flex">
            <div className="px-6 py-5">
                <Link
                    href="/home"
                    className="text-2xl font-bold tracking-tight text-page-text"
                >
                    Scroll
                </Link>
            </div>

            <div className="px-4 pb-4">
                <Link
                    href="/notes/new"
                    className="block rounded-lg bg-action px-4 py-2.5 text-center text-sm font-medium text-action-text transition-colors hover:bg-action-hover"
                >
                    + New Note
                </Link>
            </div>

            <nav className="flex flex-1 flex-col gap-1 px-2 py-2">
                {links.map((item) => (
                    <Link
                        key={item.href}
                        href={item.href}
                        className="rounded-lg px-4 py-2 text-sm text-panel-text transition-colors hover:bg-outline-hover"
                    >
                        {item.label}
                    </Link>
                ))}
            </nav>
        </aside>
    );
}