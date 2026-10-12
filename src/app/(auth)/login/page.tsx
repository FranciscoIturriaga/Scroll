import Link from "next/link";

export default function LoginPage() {
    return (
        <>
            <h1 className="page-heading mb-6">Log in</h1>

            <form className="space-y-4">
                <div>
                    <label htmlFor="email" className="input-label">
                        Email
                    </label>
                    <input
                        id="email"
                        name="email"
                        type="email"
                        required
                        autoComplete="email"
                        className="input-field"
                    />
                </div>

                <div>
                    <label htmlFor="password" className="input-label">
                        Password
                    </label>
                    <input
                        id="password"
                        name="password"
                        type="password"
                        required
                        autoComplete="current-password"
                        className="input-field"
                    />
                </div>

                <button type="submit" className="btn-primary">
                    Log in
                </button>
            </form>

            <p className="mt-6 text-center text-sm text-subtle-text">
                Don&apos;t have an account?{" "}
                <Link href="/register" className="font-medium text-page-text underline">
                    Register
                </Link>
            </p>
        </>
    );
}