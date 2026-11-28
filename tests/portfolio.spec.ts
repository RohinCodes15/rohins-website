import { expect, test } from "@playwright/test";

test("activity reports unavailable without a credential and never loads the terrain", async ({ page }) => {
  const terrainRequests: string[] = [];
  page.on("request", (request) => {
    if (/activity-terrain|kokonutui/.test(request.url())) terrainRequests.push(request.url());
  });
  await page.goto("/");
  await expect(page.getByText("GitHub activity unavailable")).toBeVisible();
  await expect(page.getByRole("link", { name: /View profile on GitHub/ })).toHaveAttribute("href", "https://github.com/RohinCodes15");
  await expect(page.getByRole("button", { name: "View as terrain" })).toHaveCount(0);
  await expect(page.getByText("Synthetic test fixture")).toHaveCount(0);
  expect(terrainRequests).toEqual([]);
});

test("navigation, keyboard filters, and the featured project work", async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  if (testInfo.project.name === "desktop") {
    const stackLink = page.getByRole("navigation", { name: "Portfolio sections" }).getByRole("link", { name: "Tech Stack" });
    await stackLink.click();
    await expect(page).toHaveURL(/#stack$/);
    await expect(stackLink).toHaveAttribute("aria-current", "location");
  } else {
    // Below lg the sections are in the menu, which marks the current one the same way.
    const menu = page.getByRole("button", { name: "Menu" });
    await menu.click();
    await page.getByRole("dialog", { name: "Site menu" }).getByRole("link", { name: "Tech Stack", exact: true }).click();
    await expect(page).toHaveURL(/#stack$/);
    await menu.click();
    await expect(page.getByRole("dialog", { name: "Site menu" }).getByRole("link", { name: "Tech Stack", exact: true })).toHaveAttribute("aria-current", "location");
    await page.keyboard.press("Escape");
  }

  const language = page.getByRole("button", { name: "Languages" });
  await language.focus();
  await page.keyboard.press("Space");
  await expect(language).toHaveAttribute("aria-pressed", "true");
  const stack = page.getByRole("region", { name: "Tech Stack" });
  // The inventory is the region's last list; the first is the featured logo row.
  const rows = stack.getByRole("list").last().getByRole("listitem");
  await expect(rows).toHaveCount(7);
  await expect(rows.filter({ hasText: "TypeScript" })).toHaveCount(1);
  await expect(rows.filter({ hasText: "Python" })).toHaveCount(1);
  await expect(stack.getByRole("status")).toHaveText("7 technologies shown");

  // A focused technology names its projects in its description and links them in the detail line; then follow
  // the Selected work row.
  const typescript = stack.getByRole("button", { name: "TypeScript", exact: true });
  await typescript.focus();
  await expect(typescript).toHaveAccessibleDescription(/Used in .*AccessForge AI/);
  await expect(stack.locator(".stack-stage").getByRole("link", { name: "AccessForge AI" })).toHaveAttribute("href", "/work/accessforge");
  await page.getByRole("region", { name: "Selected work" }).getByRole("link", { name: "Developer portfolio" }).click();
  await expect(page).toHaveURL(/\/work\/portfolio$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Developer portfolio");
  await page.getByRole("link", { name: "Back to selected work" }).click();
  await expect(page).toHaveURL(/#work$/);
});

test("a case study shows its status, sections, and captioned figure", async ({ page }, testInfo) => {
  await page.goto("/");
  const work = page.getByRole("region", { name: "Selected work" });
  await expect(work.getByText("In development")).toHaveCount(1);
  await work.getByRole("link", { name: "AccessForge AI" }).click();
  await expect(page).toHaveURL(/\/work\/accessforge$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("AccessForge AI");
  for (const name of ["Problem", "Solution", "Architecture", "Technical complexity", "Engineering decisions", "Verified outcomes"]) {
    await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
  }
  await expect(page.getByRole("img", { name: /AccessForge overview page/ })).toBeVisible();
  await expect(page.getByText(/API was not running/)).toBeVisible();
  // Desktop shows the case-study sidebar; below lg its sections are behind the Menu button.
  if (testInfo.project.name === "desktop") await expect(page.getByRole("navigation", { name: "Case study sections" })).toBeVisible();
  else await expect(page.getByRole("button", { name: "Menu" })).toBeVisible();
});

test("an unknown case study renders the not-found page", async ({ page }) => {
  // With Cache Components the first request for an unlisted slug streams a 200 shell before notFound()
  // resolves; later requests get 404. Assert the rendered content, which is the same either way.
  await page.goto("/work/not-a-project");
  await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Go to the homepage" })).toHaveAttribute("href", "/");
});

test("contact offers email with a working copy button and profile links", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  const contact = page.getByRole("region", { name: "Contact" });
  await expect(contact.getByRole("link", { name: "rohinpidathala15@gmail.com" })).toHaveAttribute("href", "mailto:rohinpidathala15@gmail.com");
  await contact.getByRole("button", { name: "Copy email" }).click();
  await expect(contact.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("rohinpidathala15@gmail.com");
  await expect(contact.getByRole("button", { name: "Copy email" })).toBeVisible({ timeout: 3000 });
  await expect(contact.getByRole("link", { name: /LinkedIn/ })).toHaveAttribute("href", "https://www.linkedin.com/in/rohin-pidathala-53002842b/");
});

test("case studies show the architecture flows and dated repository facts", async ({ page }) => {
  await page.goto("/work/accessforge");
  const architecture = page.getByRole("region", { name: "Architecture" });
  await expect(architecture.getByRole("listitem").filter({ hasText: "services/api" }).first()).toBeAttached();
  await expect(architecture.getByText("worker imports")).toBeVisible();
  // Repository facts live in a disclosure under the metadata; they must be reachable and complete once opened.
  const repository = page.locator("details.case-repo");
  await expect(repository).not.toHaveAttribute("open");
  await repository.getByText("Repository details").click();
  await expect(repository.locator("dt", { hasText: "Checked" }).locator("+ dd")).toHaveText("2026-11-25");
  await expect(repository.getByText("No license file")).toBeVisible();
});

test("the journal stays unpublished while it has no entries", async ({ page }) => {
  await page.goto("/journal");
  await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
  await page.goto("/");
  await expect(page.getByRole("link", { name: /journal/i })).toHaveCount(0);
});

test("a case study's screen viewer steps through every screen with controls and the keyboard", async ({ page }) => {
  await page.goto("/work/ledger");
  await expect(page.getByRole("heading", { level: 2, name: "Screens" })).toBeVisible();
  const viewer = page.getByRole("group", { name: "Ledger screens" });
  await expect(viewer.locator(".screen-shot")).toHaveCount(9);
  for (const alt of await viewer.locator(".screen-shot").evaluateAll((images) => images.map((image) => image.getAttribute("alt") ?? ""))) expect(alt.length === 0 || alt.length > 20).toBe(true);
  await expect(viewer.getByText("01 / 09")).toBeVisible();
  await viewer.getByRole("button", { name: "Next screen" }).click();
  await expect(viewer.getByText("02 / 09")).toBeVisible();
  await viewer.getByRole("button", { name: "Previous screen" }).click();
  await viewer.getByRole("button", { name: "Previous screen" }).click();
  await expect(viewer.getByText("09 / 09")).toBeVisible();
  await viewer.focus();
  await page.keyboard.press("ArrowRight");
  await expect(viewer.getByText("01 / 09")).toBeVisible();
  await expect(page.getByText(/Nine screens rendered by the game/)).toBeVisible();
});

test("case studies show reading progress once reading starts; the homepage has none", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".reading-progress")).toHaveCount(0);
  await page.goto("/work/accessforge");
  const progress = page.locator(".reading-progress");
  await expect(progress).toHaveAttribute("data-shown", "false");
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect(progress).toHaveAttribute("aria-valuenow", "100");
  await expect(progress).toHaveAttribute("data-shown", "true");
  const corner = await progress.boundingBox();
  await progress.focus();
  await page.keyboard.press("ArrowLeft");
  expect((await progress.boundingBox())?.x).toBeLessThan(corner?.x ?? 0);
  await page.keyboard.press("Home");
  // Within half a pixel: WebKit reports layout positions with subpixel remainders.
  await expect.poll(async () => (await progress.boundingBox())?.x).toBeCloseTo(corner?.x ?? 0, 0);
});

test("a case study opens its lead screenshot full size, and Escape returns focus to it", async ({ page }) => {
  await page.goto("/work/rotation-index");
  const trigger = page.locator(".case-hero-media .fullsize-trigger").first();
  await trigger.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: /Full size: Rotation Index dashboard/ });
  await expect(dialog).toBeVisible();
  // The original file, not an optimised variant.
  await expect(dialog.locator("img")).toHaveAttribute("src", "/work/rotation-index/dashboard.jpg");
  await expect(dialog.getByRole("button", { name: "Close" })).toBeFocused();
  await dialog.getByRole("button", { name: "Actual size" }).click();
  await expect(dialog.getByRole("button", { name: "Actual size" })).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});
