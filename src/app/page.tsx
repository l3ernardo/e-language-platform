import { SignInForm } from "@/app/sign-in/sign-in-form";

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

      <section
        aria-labelledby="institution-heading"
        className="flex min-h-[30vh] items-center justify-center bg-brand-deep-navy px-6 py-12 text-white md:min-h-screen md:border-l md:border-t-0 md:px-10"
      >
        <div className="w-full max-w-sm space-y-6">
          <p className="text-sm font-semibold tracking-wide">
            2WE | Teaching &amp; Learning Ecosystem
          </p>
          <div className="h-1 w-12 rounded-full bg-brand-violet" />
          <h2
            id="institution-heading"
            className="text-3xl font-semibold leading-tight sm:text-4xl"
          >
            A space to teach.
            <br />
            A world to learn.
          </h2>
        </div>
      </section>
    </main>
  );
}
