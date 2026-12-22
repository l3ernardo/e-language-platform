import Image from "next/image";

export type BrandBackground = "light" | "dark";

export type BrandLogoVariant = "standard" | "tagline" | "symbol";

type BrandLogoProps = {
  background?: BrandBackground;
  variant?: BrandLogoVariant;
  width?: number;
  decorative?: boolean;
  className?: string;
};

const assets = {
  standard: {
    light: "/brand/2we.svg",
    dark: "/brand/2we-dark.svg",
    width: 2060,
    height: 615,
    minimumWidth: 160,
    defaultWidth: 240,
    alt: "2WE",
  },
  tagline: {
    light: "/brand/2we-tagline.svg",
    dark: "/brand/2we-tagline-dark.svg",
    width: 2060,
    height: 730,
    minimumWidth: 440,
    defaultWidth: 440,
    alt: "2WE — A space to teach. A world to learn.",
  },
  symbol: {
    light: "/brand/2we-symbol.svg",
    dark: "/brand/2we-symbol.svg",
    width: 785,
    height: 585,
    minimumWidth: 32,
    defaultWidth: 40,
    alt: "2WE",
  },
} as const;

export function BrandLogo({
  background = "light",
  variant = "standard",
  width,
  decorative = false,
  className = "",
}: BrandLogoProps) {
  const asset = assets[variant];

  const displayWidth = Math.max(
    width ?? asset.defaultWidth,
    asset.minimumWidth,
  );

  return (
    <Image
      src={asset[background]}
      alt={decorative ? "" : asset.alt}
      width={asset.width}
      height={asset.height}
      unoptimized
      className={`block ${className}`}
      style={{
        width: displayWidth,
        maxWidth: "100%",
        height: "auto",
      }}
    />
  );
}