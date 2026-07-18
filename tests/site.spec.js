import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const siteRoot = path.join(repoRoot, "_site");

const pages = [
  { route: "/", file: "index.html", indexed: true },
  { route: "/ueber-mich.html", file: "ueber-mich.html", indexed: true },
  { route: "/it-hilfe-augsburg.html", file: "it-hilfe-augsburg.html", indexed: true },
  { route: "/impressum.html", file: "impressum.html", indexed: true },
  { route: "/datenschutz.html", file: "datenschutz.html", indexed: true },
  { route: "/danke.html", file: "danke.html", indexed: false }
];

for (const entry of pages) {
  test(`${entry.file} renders without browser errors`, async ({ page }, testInfo) => {
    const browserErrors = [];
    page.on("pageerror", (error) => browserErrors.push(error.message));
    page.on("response", (response) => {
      const url = new URL(response.url());
      if (url.origin === new URL(page.url()).origin && response.status() >= 400) {
        browserErrors.push(`${response.status()} ${url.pathname}`);
      }
    });

    const response = await page.goto(entry.route, { waitUntil: "domcontentloaded" });

    expect(response?.ok(), `${entry.route} should return 2xx`).toBeTruthy();
    expect(response?.headers()["content-security-policy"]).toContain("default-src 'self'");
    await expect(page.locator("body")).toBeVisible();
    await expect(page.locator("h1")).toHaveCount(1);
    expect((await page.title()).trim()).not.toBe("");
    const horizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(horizontalOverflow, `${entry.file} should not overflow horizontally`).toBeLessThanOrEqual(1);

    if (entry.indexed) {
      await expect(page.locator('meta[name="description"]')).toHaveCount(1);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /^https:\/\/www\.desens\.dev\//);
    } else {
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/i);
    }

    if (testInfo.project.name === "mobile-chromium") {
      const menuButton = page.locator(".nav-toggle");
      if (await menuButton.count()) {
        await menuButton.click();
        await expect(page.locator(".mobile-nav")).toHaveClass(/open/);
        await expect(menuButton).toHaveAttribute("aria-expanded", "true");
        await menuButton.click();
        await expect(page.locator(".mobile-nav")).not.toHaveClass(/open/);
      }
    }

    expect(browserErrors).toEqual([]);
  });
}

test("local assets and internal page targets exist", async ({ page }) => {
  const missingTargets = [];

  for (const entry of pages) {
    await page.goto(entry.route, { waitUntil: "domcontentloaded" });
    const references = await page.locator("a[href], link[href], img[src], script[src], form[action]").evaluateAll((nodes) =>
      nodes.map((node) => node.getAttribute("href") ?? node.getAttribute("src") ?? node.getAttribute("action"))
    );

    for (const reference of references) {
      if (!reference || reference.startsWith("#") || /^(mailto:|tel:|data:)/i.test(reference)) continue;

      const url = new URL(reference, page.url());
      if (url.origin !== new URL(page.url()).origin) continue;

      let relativePath = decodeURIComponent(url.pathname).replace(/^\/+/, "");
      if (!relativePath) relativePath = "index.html";

      const target = path.resolve(siteRoot, relativePath);
      if (!target.startsWith(siteRoot) || !fs.existsSync(target)) {
        missingTargets.push(`${entry.file}: ${reference}`);
      }
    }
  }

  expect(missingTargets).toEqual([]);
});

test("new-tab links prevent opener access", async ({ page }) => {
  const unsafeLinks = [];

  for (const entry of pages) {
    await page.goto(entry.route, { waitUntil: "domcontentloaded" });
    const links = await page.locator('a[target="_blank"]').evaluateAll((nodes) =>
      nodes.map((node) => ({ href: node.getAttribute("href"), rel: node.getAttribute("rel") ?? "" }))
    );

    for (const link of links) {
      if (!/\b(noopener|noreferrer)\b/i.test(link.rel)) {
        unsafeLinks.push(`${entry.file}: ${link.href}`);
      }
    }
  }

  expect(unsafeLinks).toEqual([]);
});

test("homepage shows the current public projects", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });

  await expect(page.locator("#projekte h2")).toHaveText("Werkzeuge für echte Arbeit.");
  await expect(page.locator("#projekte .project-card")).toHaveCount(2);
  await expect(page.locator('a[href="https://github.com/cyyprezz/krita-codex-mcp"]')).toBeVisible();
  await expect(page.locator('a[href="https://github.com/cyyprezz/krita-codex-mcp/releases/tag/v0.2.0"]')).toBeVisible();
  await expect(page.locator('a[href="https://github.com/cyyprezz/codex-serverops-mcp"]')).toBeVisible();
  await expect(page.locator('a[href="https://github.com/cyyprezz/codex-serverops-mcp/releases/tag/v0.1.0"]')).toBeVisible();
  await expect(page.getByText("Dokumenten-Extraktion", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Firebird-Assistent", { exact: true })).toHaveCount(0);
});

test("project inquiry is clear and fully labelled", async ({ page }) => {
  await page.goto("/#kontakt", { waitUntil: "domcontentloaded" });

  const form = page.locator("#kontakt form");
  await expect(form).toBeVisible();
  await expect(form.locator('input[name="name"]')).toHaveAttribute("required", "");
  await expect(form.locator('input[name="email"]')).toHaveAttribute("required", "");
  await expect(form.locator('select[name="project_type"]')).toHaveAttribute("required", "");
  await expect(form.locator('textarea[name="message"]')).toHaveAttribute("required", "");
  await expect(form.getByRole("button", { name: "Unverbindlich anfragen" })).toBeVisible();
  await expect(page.getByText("Release-Info zum Firebird-Assistenten", { exact: true })).toHaveCount(0);
});

test("homepage visual preview", async ({ page }, testInfo) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("h1")).toBeVisible();

  const previewDir = path.join(repoRoot, "output", "playwright", "previews");
  fs.mkdirSync(previewDir, { recursive: true });
  await page.screenshot({
    path: path.join(previewDir, `home-${testInfo.project.name}.png`),
    fullPage: true
  });
});
