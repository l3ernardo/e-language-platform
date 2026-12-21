import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import Link from "next/link";
import type { ReactNode } from "react";

import { BrandNavigation } from "@/components/brand/brand-navigation";
import styles from "./brand-guidelines.module.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "2WE Brand Guidelines",
  description: "The 2WE brand documentation and implementation reference.",
};

export default function BrandGuidelinesLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className={`${poppins.variable} ${styles.brandGuide} min-h-screen bg-[#F6F7FB] text-[#10172F]`}>
      <aside className="border-b border-[#DCE0E9] bg-white lg:fixed lg:inset-y-0 lg:left-0 lg:w-72 lg:border-b-0 lg:border-r">
        <div className="px-5 py-5 lg:h-dvh lg:overflow-y-auto">
          <Link
            className="inline-block rounded-sm text-xl font-bold outline-offset-4 focus-visible:outline-2 focus-visible:outline-[#665AF1]"
            href="/brand-guidelines/overview"
          >
            2WE Guidelines
          </Link>
          <p className="mt-1 text-xs text-[#5A6075]">Brand system · v1.0 planning</p>
          <div className="mt-5">
            <BrandNavigation />
          </div>
        </div>
      </aside>
      <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 lg:ml-72 lg:px-10 lg:py-10">
        {children}
      </main>
    </div>
  );
}
