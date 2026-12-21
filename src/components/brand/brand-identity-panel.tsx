import { BrandLogo } from "./brand-logo";

type BrandIdentityPanelProps = {
  className?: string;
};

export function BrandIdentityPanel({
  className = "",
}: BrandIdentityPanelProps) {
  return (
    <section
      aria-label="2WE — Teaching & Learning Ecosystem"
      className={`
        flex items-center justify-center
        bg-brand-deep-navy
        px-6 py-12
        text-brand-white
        ${className}
      `}
    >
      <div className="w-full max-w-lg space-y-8 text-center">
        <div className="flex flex-col items-center gap-6">
          <BrandLogo
            background="dark"
            variant="standard"
            width={280}
          />

          <p className="text-xl font-normal leading-relaxed sm:text-2xl">
            A space to teach.
            <br />
            A world to learn.
          </p>
        </div>

        <div
          aria-hidden="true"
          className="mx-auto h-1 w-10 rounded-full bg-brand-violet"
        />

        <p className="text-sm font-normal">
          Teaching &amp; Learning Ecosystem
        </p>
      </div>
    </section>
  );
}