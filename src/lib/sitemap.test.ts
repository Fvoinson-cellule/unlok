import { createRootRoute, createRoute, createRouter, createMemoryHistory } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { sitemapStaticPaths, sitemapXML } from "./sitemap";

describe("sitemap", () => {
  it("inclut les pages publiques, exclut paiement, extraits noindex, redirections et espace privé", () => {
    const root = createRootRoute({ staticData: { sitemap: false } });
    const pages = ["/", "/coach", "/tarifs", "/methode", "/clubs", "/cgv", "/mentions-legales"].map((path) => createRoute({ getParentRoute: () => root, path, staticData: { sitemap: true } }));
    const hidden = ["/paiement", "/extrait-tir", "/extrait-ramp", "/offre", "/sitemap.xml"].map((path) => createRoute({ getParentRoute: () => root, path, staticData: { sitemap: false } }));
    const admin = createRoute({ getParentRoute: () => root, path: "/admin", staticData: { sitemap: "exclude-subtree" } });
    const adminChild = createRoute({ getParentRoute: () => admin, path: "/clients", staticData: { sitemap: true } });
    const router = createRouter({ routeTree: root.addChildren([...pages, ...hidden, admin.addChildren([adminChild])]), history: createMemoryHistory({ initialEntries: ["/"] }) });
    expect(sitemapStaticPaths(router)).toEqual(["/", "/cgv", "/clubs", "/coach", "/mentions-legales", "/methode", "/tarifs"]);
  });
  it("omet lastmod sans timestamp de contenu et déduplique les URLs", () => {
    const xml = sitemapXML("https://unlokbasketball.com", [{ path: "/" }, { path: "/coach" }, { path: "/coach" }]);
    expect(xml.match(/<url>/g)).toHaveLength(2);
    expect(xml).not.toContain("lastmod");
    expect(xml).toContain("<loc>https://unlokbasketball.com/coach</loc>");
  });
  it("rejette une URL externe ou contenant des paramètres", () => {
    expect(() => sitemapXML("https://unlokbasketball.com", [{ path: "//other.example" }])).toThrow();
    expect(() => sitemapXML("https://unlokbasketball.com", [{ path: "/coach?session_id=private" }])).toThrow();
  });
});