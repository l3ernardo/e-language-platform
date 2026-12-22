import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const navigation = vi.hoisted(() => ({ pathname: "/teacher/content" }));
vi.mock("next/navigation", () => ({ usePathname: () => navigation.pathname }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: React.ComponentProps<"a">) => <a href={href} {...props}>{children}</a>,
}));
vi.mock("@/app/teacher/content/content-catalog", () => ({ ContentCatalog: () => <div>Catalog results</div> }));

import { ContentNavigation } from "@/app/teacher/content/components/content-navigation";
import { ContentDiscover } from "@/app/teacher/content/components/content-discover";
import { ContentSummary } from "@/app/teacher/content/components/content-summary";

describe("teacher content library design", () => {
  it("marks the correct active section for nested editor routes", () => {
    navigation.pathname = "/teacher/content/capsules/a";
    const html = renderToStaticMarkup(<ContentNavigation />);
    expect(html).toContain('href="/teacher/content/capsules" aria-current="location"');
    expect(html.match(/aria-current="location"/g)).toHaveLength(1);
    for (const label of ["Discover", "Building Blocks", "Learning Sequences", "My Stuff"]) expect(html).toContain(label);
    navigation.pathname = "/teacher/content";
  });

  it("renders all real browse and create destinations even in an empty library", () => {
    const html = renderToStaticMarkup(<ContentDiscover capsules={[]} contentPacks={[]} />);
    for (const path of ["capsules", "packs", "assets", "capsules/new", "packs/new"]) expect(html).toContain(`href="/teacher/content/${path}"`);
    expect(html.match(/0 items/g)).toHaveLength(2);
    expect(html).toContain("Upload learning material");
    expect(html).toContain("Catalog results");
  });

  it("renders actual summary values for all statuses", () => {
    const html = renderToStaticMarkup(<ContentSummary summary={{ total: 9, published: 5, draft: 3, archived: 1 }} />);
    for (const label of ["Total Building Blocks", "Published", "Drafts", "Archived"]) expect(html).toContain(label);
    for (const value of [9, 5, 3, 1]) expect(html).toContain(`>${value}</dd>`);
  });
});
