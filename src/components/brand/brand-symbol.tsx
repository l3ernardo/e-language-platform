import {
  BrandLogo,
  type BrandBackground,
} from "./brand-logo";

type BrandSymbolProps = {
  size?: number;
  background?: BrandBackground;
  decorative?: boolean;
  className?: string;
};

export function BrandSymbol({
  size = 40,
  background = "light",
  decorative = false,
  className = "",
}: BrandSymbolProps) {
  return (
    <BrandLogo
      variant="symbol"
      background={background}
      width={size}
      decorative={decorative}
      className={className}
    />
  );
}