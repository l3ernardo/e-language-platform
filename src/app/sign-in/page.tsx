import { SignInForm } from "./sign-in-form";

export default function SignInPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-brand-surface px-6 py-12 text-brand-text">
      <div className="w-full max-w-sm space-y-6 rounded-lg border border-brand-border bg-white p-6">
        <header className="space-y-2">
          <p className="text-xs font-semibold tracking-wide text-brand-muted">
            2WE | Teaching &amp; Learning Ecosystem
          </p>
          <h1 className="text-2xl font-semibold text-brand-deep-navy">
            Sign in
          </h1>
          <p className="text-sm text-brand-muted">
            Access your learning space.
          </p>
        </header>
        <SignInForm />
      </div>
    </main>
  );
}
