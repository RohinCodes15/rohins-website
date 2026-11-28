import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("the production homepage exposes the portfolio heading without JavaScript", async ({ browser, baseURL }, testInfo) => {
  const page = await browser.newPage({ ...testInfo.project.use, baseURL, javaScriptEnabled: false });
  try {
    const response = await page.goto("/");
    expect(response?.status()).toBe(200);
    const headers = response?.headers();
    expect(headers?.["x-robots-tag"]).toContain("noindex");
    expect(headers?.["x-content-type-options"]).toBe("nosniff");
    expect(headers?.["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(headers?.["content-security-policy"]).not.toContain("'unsafe-eval'");
    expect(headers?.["x-powered-by"]).toBeUndefined();
    await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toHaveText("Rohin Pidathala");
    await expect(page).toHaveTitle(/Rohin Pidathala/);
    await expect(page.getByRole("link", { name: /View activity on GitHub/ })).toBeVisible();
    await expect(page.getByRole("button", { name: "Languages" })).toBeHidden();
    // The stack inventory rows render without JavaScript (the featured logo row also names TypeScript).
    await expect(page.getByText("TypeScript", { exact: true }).last()).toBeVisible();
    // The theme toggle needs JavaScript, so it stays hidden (keeping its space) and the OS theme applies.
    await expect(page.getByRole("group", { name: "Theme" })).toBeHidden();
  } finally {
    await page.close();
  }
});

test("the page grid reflows across the viewport range", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "These widths are exercised in one Chromium project.");

  for (const [width, columns, margin] of [
    [320, 4, 20],
    [639, 4, 20],
    [640, 8, 32],
    [768, 8, 32],
    [1023, 8, 32],
    [1024, 12, 51.2],
    [1440, 12, 64],
    [2560, 12, 64],
  ]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const layout = await page.getByRole("heading", { level: 1 }).evaluate((heading) => {
      const grid = heading.parentElement!;
      const style = getComputedStyle(grid);
      const rect = grid.getBoundingClientRect();
      const { scrollWidth, clientWidth } = document.documentElement;
      return {
        columns: style.gridTemplateColumns.split(" ").length,
        margin: Number.parseFloat(style.paddingInlineStart),
        start: rect.left,
        width: rect.width,
        headingColumn: getComputedStyle(heading).gridColumnStart,
        overflows: scrollWidth > clientWidth,
      };
    });
    expect(layout.columns, `${width}px columns`).toBe(columns);
    expect(layout.margin, `${width}px margin`).toBeCloseTo(margin, 0);
    const cap = Math.min(width, 1320 + 2 * margin);
    // Centred: on wide screens the space left over is split evenly on both sides.
    expect(layout.start, `${width}px left edge`).toBeCloseTo((width - cap) / 2, 0);
    expect(layout.width, `${width}px content cap`).toBeCloseTo(cap, 0);
    expect(layout.headingColumn, `${width}px heading placement`).toBe(columns === 12 ? "4" : "1");
    expect(layout.overflows, `${width}px horizontal overflow`).toBe(false);
  }
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`the production homepage passes axe in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto("/");
    // Contrast is judged on the settled page, not mid-way through the hero entrance's fades.
    await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a instanceof CSSAnimation && a.animationName.startsWith("hero-")).map((a) => a.finished)));
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  });
}

test("the development showcase is not part of the production build", async ({ page }) => {
  const response = await page.goto("/showcase");
  expect(response?.status()).toBe(404);
});

test("the stack logos name themselves on keyboard focus and link to projects", async ({ page }) => {
  await page.goto("/");
  const logos = page.getByRole("list", { name: "Featured technologies" }).getByRole("listitem");
  await expect(logos).toHaveCount(9);
  const python = logos.first().locator(".logo-assembly-item");
  await expect(python).toHaveAttribute("href", "/work/accessforge");
  await python.focus();
  await expect(python.locator(".logo-assembly-label")).toHaveCSS("opacity", "1");
  await expect(python).toContainText("Python");
  await expect(page.getByRole("list", { name: "Featured technologies" })).toContainText("C++");
});

test("navigation labels roll on keyboard focus without changing their names or size", async ({ page }, testInfo) => {
  await page.goto("/");
  // Desktop: the sidebar. Below lg: the same label inside the opened menu.
  if (testInfo.project.name !== "desktop") await page.getByRole("button", { name: "Menu" }).click();
  const scope = testInfo.project.name === "desktop" ? page.getByRole("navigation", { name: "Portfolio sections" }) : page.getByRole("dialog", { name: "Site menu" });
  const link = scope.getByRole("link", { name: "Selected work", exact: true });
  await expect(link).toBeVisible();
  // Measure once the menu's entrance has finished moving the links.
  if (testInfo.project.name !== "desktop") await page.waitForFunction(() => (document.querySelector(".menu-root")?.getAnimations({ subtree: true }) ?? []).every((animation) => animation.playState !== "running"));
  const before = await link.boundingBox();
  await link.focus();
  const letter = link.locator(".text-roll-letter").first();
  if (testInfo.project.name === "desktop") await expect(letter).not.toHaveCSS("transform", "none");
  expect(await link.boundingBox()).toEqual(before);
  await expect(link.locator("[aria-hidden='true']").first()).toBeAttached();
});

test("selected work pins numbered panels of real screens, links each case study, and stays still under reduced motion", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const work = page.getByRole("region", { name: "Selected work" });
  const items = work.locator(".work-item");
  await expect(items).toHaveCount(5);
  await expect(items.first()).toHaveCSS("position", "sticky");
  // A pinned panel must fit the viewport, or the next one covers its link for good.
  for (const height of await items.locator(".work-panel").evaluateAll((panels) => panels.map((panel) => panel.getBoundingClientRect().height))) expect(height).toBeLessThanOrEqual(900 - 64);
  await expect(work.getByRole("link", { name: "Read the case study: AccessForge AI" })).toHaveAttribute("href", "/work/accessforge");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(items.first()).toHaveCSS("position", "static");
  await expect(work.locator(".work-shot-0").first()).toHaveCSS("animation-name", "none");
  // Every featured project shows three screens; Rotation Index's third is its model diagnostics.
  const screens = work.getByRole("img");
  await expect(screens).toHaveCount(15);
  await expect(work.getByRole("img", { name: /model diagnostics/ })).toBeAttached();
  await expect(work.getByRole("img", { name: /Model Available/ })).toBeVisible();
});

test("the hero name reads as one heading, Explore my work opens the projects, and the lines stay decorative and static under reduced motion", async ({ page }) => {
  const lineRequests: string[] = [];
  page.on("request", (request) => { if (/floating-lines/.test(request.url())) lineRequests.push(request.url()); });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const lines = page.locator(".hero-lines");
  await expect(lines).toHaveAttribute("aria-hidden", "true");
  await expect(lines).toHaveCSS("pointer-events", "none");
  await expect(lines.locator("svg path")).toHaveCount(18);
  const box = await lines.boundingBox();
  expect(box?.width).toBeGreaterThan(1440 * 0.55);
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("Rohin Pidathala");
  await page.getByRole("link", { name: /LinkedIn/ }).first().click({ trial: true });
  await page.getByRole("link", { name: "Explore my work" }).click();
  await expect(page).toHaveURL(/#work$/);
  await page.waitForTimeout(1500);
  await expect(lines.locator("canvas")).toHaveCount(0);
  expect(lineRequests).toEqual([]);
});

test("certifications swap front to back with labelled controls and a counter", async ({ page }) => {
  await page.goto("/");
  const region = page.getByRole("region", { name: "Certifications" });
  await expect(region.getByRole("listitem")).toHaveCount(10);
  await region.locator(".cert-swap").hover();
  const counter = region.locator(".cert-controls p").first();
  await expect(counter).toHaveText("01 / 10");
  await region.getByRole("button", { name: "Next certification" }).click();
  await expect(counter).toHaveText("02 / 10");
  await expect(region.locator(".cert-card[data-front] .cert-name")).toHaveText("AI Fundamentals: Language and Vision in AI");
  await region.getByRole("button", { name: "Previous certification" }).click();
  await region.getByRole("button", { name: "Previous certification" }).click();
  await expect(counter).toHaveText("10 / 10");
  await expect(region.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
});

test("the mobile menu opens as a dialog, traps focus, closes on Escape, and jumps to a chosen section", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const toggle = page.getByRole("button", { name: "Menu" });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  const dialog = page.getByRole("dialog", { name: "Site menu" });
  await expect(dialog.getByRole("link", { name: "Tech Stack", exact: true })).toBeVisible();
  await expect.poll(() => page.evaluate(() => Boolean(document.activeElement?.closest(".menu-panel")))).toBe(true);
  await page.keyboard.press("Escape");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toBeFocused();
  await toggle.click();
  await dialog.getByRole("link", { name: "Tech Stack", exact: true }).click();
  await expect(page).toHaveURL(/#stack$/);
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect.poll(() => page.locator("#stack").evaluate((heading) => Math.round(heading.getBoundingClientRect().top))).toBeLessThan(80);
});

