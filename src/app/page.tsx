import { SignInForm } from "@/app/sign-in/sign-in-form";

import { BrandIdentityPanel } from "@/components/brand/brand-identity-panel";

export default function HomePage() {
  return (
    <main className="grid min-h-screen grid-cols-1 bg-white text-brand-text md:grid-cols-2">
      <section
        aria-labelledby="welcome-heading"
        className="flex min-h-[70vh] items-center justify-center bg-white px-6 py-12 md:min-h-screen md:px-10"
      >
        <div className="w-full max-w-xs space-y-6">
          <header className="space-y-2">
            <h1
              id="welcome-heading"
              className="text-2xl font-semibold text-brand-deep-navy"
            >
              Welcome back
            </h1>
            <p className="text-sm text-brand-muted">
              Sign in to access your learning space.
            </p>
          </header>

          <SignInForm />

          <section
            aria-labelledby="account-access-heading"
            className="space-y-2 border-t border-brand-border pt-5"
          >
            <h2
              id="account-access-heading"
              className="text-sm font-medium text-brand-deep-navy"
            >
              New to the platform?
            </h2>
            <p className="text-sm text-brand-muted">
              Student accounts are created by invitation. Ask your teacher
              to send you an invitation to get started.
            </p>
          </section>
        </div>
      </section>

<BrandIdentityPanel
  className="min-h-[30vh] md:min-h-screen"
/>
    </main>
  );
}
