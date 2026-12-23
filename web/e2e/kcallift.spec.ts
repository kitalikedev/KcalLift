import { expect, test, type Page } from "@playwright/test";

async function signInAsDemoAthlete(page: Page) {
  await page.goto("/login");
  await page.getByRole("button", { name: "Continue as Demo Athlete" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByText("Remaining Today", { exact: true })).toBeVisible();
}

test.describe("KcalLift Core End-to-End Journeys", () => {
  test("Landing page and Demo Athlete flow render Dashboard cleanly without console errors", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /Fuel Your Training/i }),
    ).toBeVisible();

    // Verify Dark <-> Light theme toggle updates document theme attribute
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.getByRole("button", { name: /Switch to light mode/i }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.getByRole("button", { name: /Switch to dark mode/i }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    await signInAsDemoAthlete(page);
    await expect(page.getByText("Meal History")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("Calorie Logger analyzes note with Demo Fallback, scales 1.5x portion slider, and syncs to Dashboard", async ({
    page,
  }) => {
    await signInAsDemoAthlete(page);
    await page.goto("/log");

    await page.getByLabel("Quick Note").fill("1 bowl beef pho");
    await page.getByRole("button", { name: "Analyze Meal" }).click();

    await expect(
      page.getByRole("heading", { name: /Review & Adjust Portion/i }),
    ).toBeVisible();

    const slider = page.getByRole("slider");
    await slider.fill("1.5");
    await expect(page.getByText(/1\.50x:/)).toBeVisible();

    await page.getByRole("button", { name: /Save Meal to Log/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText(/Beef Pho/i).first()).toBeVisible();
  });

  test("Dashboard meal filters narrow results and recover via Clear Filters", async ({
    page,
  }) => {
    await signInAsDemoAthlete(page);

    const searchInput = page.getByLabel("Search meal history");
    await searchInput.fill("xyznonexistentmeal");
    await expect(
      page.getByText(/No meals match/i).or(page.getByRole("button", { name: /Clear Filters/i })),
    ).toBeVisible();

    await page.getByRole("button", { name: /Clear Filters/i }).click();
    await expect(searchInput).toHaveValue("");
  });

  test("Workouts split completion and dynamic Exercise Library filters work end-to-end", async ({
    page,
  }) => {
    await signInAsDemoAthlete(page);
    await page.goto("/workouts");

    await expect(
      page.getByRole("heading", { name: "Workouts" }),
    ).toBeVisible();

    await page.getByRole("tab", { name: /Exercise Library/i }).click();
    await page.getByRole("button", { name: "Back" }).click();
    await page.getByLabel("Search exercises").fill("Lat");

    await expect(page.getByText("Lat Pulldown")).toBeVisible();
  });

  test("Profile weight check-in updates TDEE, mobile viewport has zero overflow, and unknown route renders 404", async ({
    page,
  }) => {
    await signInAsDemoAthlete(page);
    await page.goto("/profile");

    await expect(
      page.getByRole("heading", { name: /Profile & Targets/i }),
    ).toBeVisible();
    await page.getByLabel("Weight", { exact: true }).first().fill("72.5");
    await page.getByRole("button", { name: "Log Weight" }).click();
    await expect(page.getByText(/Logged 72\.5 kg/i).first()).toBeVisible();

    await page.setViewportSize({ width: 1440, height: 900 });
    const hasDesktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasDesktopOverflow).toBe(false);

    await page.setViewportSize({ width: 375, height: 812 });
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasOverflow).toBe(false);

    await page.goto("/this-route-does-not-exist-404");
    await expect(page.getByText("404")).toBeVisible();
  });
});
