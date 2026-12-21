import { SignInForm } from "@/app/sign-in/sign-in-form";
import { BrandIdentityPanel } from "@/components/brand/brand-identity-panel";

export function SignInLayout() {
  return (
    <main
      className="
        grid min-h-dvh grid-cols-1
        bg-brand-white font-sans text-brand-text
        lg:grid-cols-2
      "
    >
      <BrandIdentityPanel
        className="
          min-w-0
          lg:order-2 lg:min-h-dvh
        "
      />

      <section
        aria-labelledby="welcome-heading"
        className="
          flex min-w-0 items-center justify-center
          bg-brand-white px-6 py-10
          sm:px-10
          lg:order-1 lg:min-h-dvh lg:py-12
        "
      >
        <div className="w-full max-w-sm space-y-8">
          <header className="space-y-3">
            <h1
              id="welcome-heading"
              className="
                text-[28px] font-bold leading-tight
                text-brand-deep-navy sm:text-[32px]
              "
            >
              Welcome back
            </h1>

            <p className="text-base font-normal text-brand-muted">
              Sign in to access your learning space.
            </p>
          </header>

          <SignInForm />

          <section
            aria-labelledby="account-access-heading"
            className="
              space-y-2 border-t
              border-brand-border pt-6
            "
          >
            <h2
              id="account-access-heading"
              className="text-sm font-bold text-brand-deep-navy"
            >
              New to the platform?
            </h2>

            <p className="
              text-sm font-normal leading-relaxed
              text-brand-muted
            ">
              Student accounts are created by invitation.
              Ask your teacher to send you an invitation
              to get started.
            </p>
          </section>
        </div>
      </section>
    </main>
  );
}