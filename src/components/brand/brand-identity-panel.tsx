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
        px-6 py-6
        text-brand-white
        lg:px-10 lg:py-12
        ${className}
      `}
    >
      <div className="
        w-full max-w-lg space-y-4 text-center
        lg:space-y-8
      ">
        <div className="
          flex flex-col items-center gap-3
          lg:gap-6
        ">
          <div className="lg:hidden">
            <BrandLogo
              background="dark"
              variant="standard"
              width={180}
            />
          </div>

          <div className="hidden lg:block">
            <BrandLogo
              background="dark"
              variant="standard"
              width={280}
            />
          </div>

          <p className="
            text-sm font-normal leading-relaxed
            lg:text-2xl
          ">
            A space to teach.
            <br />
            A world to learn.
          </p>
        </div>

        <div
          aria-hidden="true"
          className="
            mx-auto hidden h-1 w-10 rounded-full
            bg-brand-violet lg:block
          "
        />

        <p className="
          hidden text-sm font-normal lg:block
        ">
          Teaching &amp; Learning Ecosystem
        </p>
      </div>
    </section>
  );
}