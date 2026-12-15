import { SignInForm } from "./sign-in-form";

export default function SignInPage() {
  return (
    <main className="grid min-h-dvh bg-workspace-surface text-brand-charcoal dark:bg-neutral-950 dark:text-neutral-100 md:grid-cols-2">
      <section aria-labelledby="sign-in-heading" className="flex items-center justify-center px-6 py-12 sm:px-12 md:py-16">
        <div className="w-full max-w-sm space-y-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-ink dark:text-neutral-400">Your learning workspace</p>
          <header className="space-y-3">
            <h1 id="sign-in-heading" className="text-3xl font-semibold tracking-tight sm:text-4xl">Welcome back.</h1>
            <p className="text-sm leading-6 text-neutral-600 dark:text-neutral-400">Sign in to access your learning space.</p>
          </header>
          <SignInForm />
          <section aria-labelledby="account-access-heading" className="space-y-2 border-t border-workspace-border pt-6 dark:border-neutral-800">
            <h2 id="account-access-heading" className="text-sm font-semibold">New to the platform?</h2>
            <p className="text-sm leading-6 text-neutral-600 dark:text-neutral-400">Student accounts are created by invitation. Ask your teacher to send you an invitation to get started.</p>
          </section>
        </div>
      </section>
      <section aria-labelledby="brand-heading" className="relative isolate flex min-h-72 items-center justify-center overflow-hidden bg-brand-charcoal px-6 py-12 text-white sm:px-12 md:min-h-dvh">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_center,#7d7f85_1px,transparent_1px)] [background-size:18px_18px] opacity-20 [mask-image:radial-gradient(ellipse_at_85%_30%,black,transparent_75%)]" />
        <div className="w-full max-w-md space-y-8">
          <div>
            <p id="brand-heading" className="text-5xl font-bold tracking-tight sm:text-6xl">2connect<span className="text-brand-accent">.</span></p>
            <p className="mt-3 text-xs font-semibold uppercase tracking-[0.25em] text-neutral-300">Learning Platform</p>
          </div>
          <div className="h-1 w-16 rounded-full bg-brand-accent" aria-hidden="true" />
          <div className="space-y-4">
            <p className="text-2xl font-semibold leading-tight tracking-tight sm:text-4xl">A space to teach.<br />A world to learn.</p>
            <p className="max-w-sm text-sm leading-6 text-neutral-300">An integrated workspace for teachers and learners.</p>
          </div>
        </div>
      </section>
    </main>
  );
}
