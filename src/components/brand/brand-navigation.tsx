"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState } from "react";

import { brandSections } from "@/lib/brand/content";

export function BrandNavigation() {
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const results = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return brandSections;
    return brandSections.filter((section) =>
      [section.title, section.summary, ...section.keywords]
        .join(" ")
        .toLowerCase()
        .includes(normalized),
    );
  }, [query]);

  return (
    <div className="space-y-5">
      <label className="block">
        <span className="sr-only">Search brand guidelines</span>
        <input
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-offset-2 placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-indigo-600"
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search guidelines"
          type="search"
          value={query}
        />
      </label>
      <nav aria-label="Brand guidelines sections">
        {results.length ? (
          <ul className="space-y-1">
            {results.map((section) => {
              const href = `/brand-guidelines/${section.id}`;
              const active = pathname === href;
              return (
                <li key={section.id}>
                  <Link
                    aria-current={active ? "page" : undefined}
                    className={`block rounded-md px-3 py-2 text-sm font-medium outline-offset-2 focus-visible:outline-2 focus-visible:outline-indigo-600 ${
                      active
                        ? "bg-slate-900 text-white"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                    href={href}
                  >
                    {section.title}
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="px-3 text-sm text-slate-600">No matching sections.</p>
        )}
      </nav>
    </div>
  );
}
