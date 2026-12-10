import { SignInForm } from "@/app/sign-in/sign-in-form";

export default function HomePage() {
  return (
    <main className="grid min-h-screen grid-cols-1 md:grid-cols-2">
      <section
        aria-labelledby="welcome-heading"
        className="flex min-h-[70vh] items-center justify-center px-6 py-12 md:min-h-screen md:px-10"
      >
        <div className="w-full max-w-xs space-y-6">
          <header className="space-y-2">
            <h1 id="welcome-heading" className="text-2xl font-semibold">
              Welcome back
            </h1>
            <p className="text-sm text-neutral-600">
              Sign in to access your learning space.
            </p>
          </header>

          <SignInForm />

          <section
            aria-labelledby="account-access-heading"
            className="space-y-2 border-t border-neutral-200 pt-5"
          >
            <h2
              id="account-access-heading"
              className="text-sm font-medium"
            >
              New to the platform?
            </h2>
            <p className="text-sm text-neutral-600">
              Student accounts are created by invitation. Ask your teacher
              to send you an invitation to get started.
            </p>
          </section>
        </div>
      </section>

      <section
        aria-labelledby="institution-heading"
        className="flex min-h-[30vh] items-center justify-center border-t border-neutral-200 bg-neutral-50 px-6 py-12 md:min-h-screen md:border-l md:border-t-0"
      >
        <div className="w-full max-w-sm space-y-5 text-center">
          <div
            aria-label="Company logo placeholder"
            className="mx-auto flex size-16 items-center justify-center border border-dashed border-neutral-400 text-xs text-neutral-500"
          >
            LOGO
          </div>

          <div className="space-y-2">
            <p className="text-xs uppercase tracking-wider text-neutral-500">
              Language learning
            </p>
            <h2 id="institution-heading" className="text-xl font-semibold">
              Company name
            </h2>
            <p className="text-sm text-neutral-600">
              Institutional message or tagline — to be defined.
            </p>
          </div>

          <div className="space-y-1 border-t border-neutral-200 pt-5">
            <span
              aria-disabled="true"
              className="text-sm font-medium underline underline-offset-4"
            >
              Institutional website
            </span>
            <p className="text-xs text-neutral-500">
              Destination to be defined
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
