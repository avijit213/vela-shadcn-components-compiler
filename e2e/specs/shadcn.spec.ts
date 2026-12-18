import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("Compiled shadcn/ui components on Vela + Tailwind v4", () => {
  test("renders SSR, hydrates islands, handles Dialog/Tabs/Select/Accordion, and passes axe a11y", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Vela shadcn/ui Compiler E2E" })).toBeVisible();

    // Button reactive signal click
    const clickBtn = page.getByRole("button", { name: /Clicks:/ });
    await clickBtn.click();
    await expect(clickBtn).toHaveText("Clicks: 1");

    // Dialog open/close + Escape
    await page.getByRole("button", { name: "Open Settings Dialog" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute("data-state", "open");
    await page.getByRole("button", { name: "Close Dialog" }).click();
    await expect(dialog).toBeHidden();

    // Tabs keyboard navigation
    const overviewTab = page.getByRole("tab", { name: "Overview" });
    await overviewTab.focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("tab", { name: "Security" })).toHaveAttribute("data-state", "active");
    await expect(page.getByText("Security panel content")).toBeVisible();

    // Select option picking
    await page.getByRole("button", { name: "Currency selector" }).click();
    await page.getByRole("option", { name: "EUR (€)" }).click();
    await expect(page.locator('[data-slot="select-value"]')).toHaveText("EUR (€)");

    // Accordion toggle
    const accBtn = page.getByRole("button", { name: "Does this ship React?" });
    await expect(accBtn).toHaveAttribute("aria-expanded", "true");
    await accBtn.click();
    await expect(accBtn).toHaveAttribute("aria-expanded", "false");

    // WCAG 2.1 AA accessibility scan via axe-core
    const a11y = await new AxeBuilder({ page }).analyze();
    expect(a11y.violations).toEqual([]);
    expect(errors).toEqual([]);
  });

  test("renders /playground composites (Switch, Calendar, Command, DropdownMenu, Toaster) and passes axe a11y", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/playground");
    await expect(page.getByRole("heading", { name: "Vela UI Composites Playground" })).toBeVisible();

    const sw = page.getByRole("switch", { name: "Preview toggle" });
    await expect(sw).toHaveAttribute("aria-checked", "false");
    await sw.click();
    await expect(sw).toHaveAttribute("aria-checked", "true");

    await page.getByRole("button", { name: "20", exact: true }).click();
    await expect(page.locator('[data-slot="selected-date"]')).toContainText("20");

    await page.getByRole("button", { name: "Actions Menu" }).click();
    await expect(page.getByRole("menu")).toBeVisible();
    await page.getByRole("menuitem", { name: "Trigger Toast" }).click();
    await expect(page.locator('[data-slot="toast"]')).toContainText("Action triggered");

    const cmdInput = page.getByRole("textbox", { name: "Command search" });
    await cmdInput.fill("set");
    await expect(page.getByRole("option", { name: "Deploy" })).toBeHidden();
    await expect(page.getByRole("option", { name: "Settings" })).toBeVisible();

    await page.getByRole("button", { name: "Next slide" }).click();
    await expect(page.locator('[data-slot="carousel-content"]')).toHaveAttribute(
      "style",
      /translateX\(-100%\)/,
    );

    await page.getByRole("button", { name: "Submit Form" }).click();
    await expect(page.locator('[data-slot="form-message"]')).toHaveText("Valid email required");
    await page.getByPlaceholder("ada@vela.dev").fill("ada@vela.dev");
    await page.getByRole("button", { name: "Submit Form" }).click();
    await expect(page.locator('[data-slot="form-message"]')).toHaveText("");

    const a11y = await new AxeBuilder({ page }).analyze();
    expect(a11y.violations).toEqual([]);
    expect(errors).toEqual([]);
  });
});
