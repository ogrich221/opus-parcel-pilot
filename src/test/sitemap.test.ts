import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { routeTree } from "@/routeTree.gen";
import { sitemapStaticPaths, sitemapXML } from "@/lib/sitemap";

describe("Search discovery", () => {
  it("includes all five public pages but excludes staff, recovery and sitemap routes", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(sitemapStaticPaths(router)).toEqual(["/", "/about", "/contact", "/services", "/track"]);
  });

  it("uses the public domain and omits invented modification dates", () => {
    const xml = sitemapXML("https://opusexpresssdelivery.click", [
      { path: "/" },
      { path: "/about" },
    ]);
    const document = new DOMParser().parseFromString(xml, "application/xml");
    expect([...document.getElementsByTagName("loc")].map((element) => element.textContent)).toEqual(
      ["https://opusexpresssdelivery.click/", "https://opusexpresssdelivery.click/about"],
    );
    expect(document.getElementsByTagName("lastmod").length).toBe(0);
  });

  it("rejects external paths", () => {
    expect(() =>
      sitemapXML("https://opusexpresssdelivery.click", [{ path: "//other.example/" }]),
    ).toThrow("Invalid sitemap path");
  });
});
