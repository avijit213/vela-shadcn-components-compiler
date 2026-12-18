import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const DASHBOARD_URL = "http://localhost:5702";

test.describe("Dashboard Mock Login & Console E2E", () => {
  test("validates mock login, signs in, invites a member, filters table, signs out, and passes axe a11y", async ({
    page,
  }) => {
    const pageErrors: Error[] = [];
    page.on("pageerror", (err) => pageErrors.push(err));

    await page.goto(DASHBOARD_URL);
    await expect(page.locator("#vela-error-overlay, .vela-dev-error")).toHaveCount(0);
    await expect(page.getByText("Sign in to Vela Cloud")).toBeVisible();

    const loginAxe = await new AxeBuilder({ page }).analyze();
    expect(loginAxe.violations).toEqual([]);

    // Trigger form validation on invalid email / short password
    await page.getByPlaceholder("ada@vela.dev").fill("invalid-email");
    await page.getByPlaceholder("••••••").fill("123");
    await page.getByRole("button", { name: "Sign In" }).click();
    await expect(page.getByText("Enter a valid work email")).toBeVisible();
    await expect(page.getByText("Password must be at least 6 characters")).toBeVisible();

    // Sign in with valid mock credentials
    await page.getByPlaceholder("ada@vela.dev").fill("ada@vela.dev");
    await page.getByPlaceholder("••••••").fill("secret123");
    await page.getByRole("button", { name: "Sign In" }).click();

    await expect(page.getByRole("heading", { name: "Vela Cloud Console" })).toBeVisible();
    await expect(page.getByText("Signed in as Ada (ada@vela.dev) · Admin")).toBeVisible();

    // Reload preserves authenticated session without flashing login or hydration errors
    await page.reload();
    await expect(page.getByRole("heading", { name: "Vela Cloud Console" })).toBeVisible();
    await expect(page.locator("#vela-error-overlay, .vela-dev-error")).toHaveCount(0);

    const consoleAxe = await new AxeBuilder({ page }).analyze();
    expect(consoleAxe.violations).toEqual([]);

    // Invite a new member via Dialog
    await page.getByRole("button", { name: "Invite Member" }).click();
    await page.getByPlaceholder("ada@vela.dev").fill("linus@vela.dev");
    await page.getByRole("button", { name: "Send Invite" }).click();
    await expect(page.getByRole("cell", { name: "linus" })).toBeVisible();

    // Filter team table
    await page.getByLabel("Filter team members").fill("Grace");
    await expect(page.getByText("Grace Hopper")).toBeVisible();
    await expect(page.getByText("Alan Turing")).toHaveCount(0);

    // Sign out returns to mock login screen
    await page.getByRole("button", { name: "Sign Out" }).click();
    await expect(page.getByText("Sign in to Vela Cloud")).toBeVisible();
    await expect(page.locator("#vela-error-overlay, .vela-dev-error")).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });
});
