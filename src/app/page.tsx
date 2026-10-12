/**
 * Home page for visitors not logged in
 * Will change to src/app/(app)/page.tsx after successful login
 */
export default function HomePage() {
  return (
      <div className="flex flex-1 items-center justify-center px-8 py-24">
        <div className="max-w-3xl text-center">
          <h1 className="mb-6 text-5xl font-semibold tracking-tight text-page-text">
            Scroll.
          </h1>

          <p className="mx-auto max-w-2xl text-lg leading-8 text-subtle-text">
            A note-taking app.
          </p>
        </div>
      </div>
  );
}