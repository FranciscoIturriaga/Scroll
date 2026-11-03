export default function FavoritesPage() {
    return (
        <div className="mx-auto max-w-5xl">
            <h1 className="mb-6 text-2xl font-semibold text-page-text">
                Favorites
            </h1>

            <div className="rounded-xl border border-divider bg-panel px-6 py-12 text-center">
                <p className="text-lg font-medium text-panel-text">
                    Coming Soon
                </p>
                <p className="mt-2 text-sm text-subtle-text">
                    Your favorited notes will appear here.
                </p>
            </div>
        </div>
    );
}