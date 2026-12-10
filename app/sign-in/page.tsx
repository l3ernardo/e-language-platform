import { SignInForm } from "./sign-in-form";

export default function SignInPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-50 px-6 py-12">
      <div className="w-full max-w-sm space-y-6 rounded-lg border border-neutral-200 bg-white p-6">
        <header className="space-y-2">
          <h1 className="text-2xl font-semibold">Sign in</h1>
          <p className="text-sm text-neutral-600">
            Access your learning space.
          </p>
        </header>
        <SignInForm />
      </div>
    </main>
  );
}
