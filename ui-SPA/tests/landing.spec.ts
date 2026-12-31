import { expect, test } from "@playwright/test";

test("landing page exposes the primary product path", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Read Scripture/i })).toBeVisible();
  await expect(page.getByText("npm install -g jesuschrist")).toBeVisible();
  const faqLauncher = page.getByRole("button", { name: "Quick answers" });
  await expect(faqLauncher).toBeVisible();
  await faqLauncher.click();
  const faqDialog = page.getByRole("dialog", { name: "A few things you might be wondering." });
  await expect(faqDialog).toBeVisible();
  await expect(faqDialog.getByText('jesuschrist read "Psalm 23:1-6"')).toBeVisible();
  await faqDialog.getByRole("button", { name: "Close quick answers" }).click();
  await expect(faqDialog).not.toBeVisible();
  await expect(faqLauncher).toBeFocused();

  await faqLauncher.click();
  await page.keyboard.press("Escape");
  await expect(faqDialog).not.toBeVisible();
  await expect(page.getByRole("link", { name: /GitHub/i })).toHaveAttribute("href", /github\.com/);
});

test("theme toggle and install copy provide feedback", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Switch to light mode/i }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.locator(".install-command > span")).toHaveCSS("color", "rgb(16, 43, 69)");
  await expect(page.getByRole("link", { name: "jesuschrist home" })).toHaveCSS("color", "rgb(16, 43, 69)");
  await page.getByRole("button", { name: /Copy install command/i }).click();
  await expect(page.getByText("Install command copied")).toBeVisible();
});

test("mobile navigation opens and closes with Escape", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: /Toggle navigation/i }).click();
  await expect(page.getByRole("link", { name: "Features" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("link", { name: "Features" })).not.toBeVisible();
});

test("floating navbar hides on downward scroll and returns on upward scroll", async ({ page }) => {
  await page.goto("/");
  const navbar = page.locator(".floating-dock");
  await expect(navbar).toHaveAttribute("aria-hidden", "false");

  await page.evaluate(() => window.scrollTo(0, 500));
  await expect(navbar).toHaveAttribute("aria-hidden", "true");

  await page.evaluate(() => window.scrollTo(0, 300));
  await expect(navbar).toHaveAttribute("aria-hidden", "false");
});

test("hero terminal wraps long lines on mobile without horizontal clipping", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  const headline = page.locator(".cipher-reveal");
  await expect(headline.locator("br")).toHaveCount(1);
  await expect(headline).toHaveAttribute("aria-label", "right in your ter- minal.");

  const terminalCode = page.locator(".code-morph-code");
  await expect(terminalCode).toHaveCSS("white-space", "pre-wrap");
  const { clientWidth, scrollWidth } = await terminalCode.evaluate((element) => ({
    clientWidth: element.clientWidth,
    scrollWidth: element.scrollWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
});

test("mobile navigation stays compact and offsets section anchors", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  const dockSize = await page.locator(".floating-dock").evaluate((element) => {
    const { width, height } = element.getBoundingClientRect();
    return { width, height };
  });
  expect(dockSize.width).toBeLessThanOrEqual(366);
  expect(dockSize.height).toBeLessThan(56);
  await expect(page.locator("html")).toHaveCSS("scroll-padding-top", "78px");
});
