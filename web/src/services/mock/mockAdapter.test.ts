import { beforeEach, describe, expect, it } from "vitest";
import { mockAdapter, resetMockStore } from "./mockAdapter";
import { formatIsoDate } from "./seed";
import { formatNumber } from "@/lib/format";

describe("mockAdapter API contract", () => {
  beforeEach(() => {
    resetMockStore();
  });

  it("enforces { data, meta, error } envelope on auth flows", async () => {
    const bad = await mockAdapter.auth.login({
      email: "alex@kcallift.app",
      password: "WrongPassword",
    });
    expect(bad.data).toBeNull();
    expect(bad.meta.request_id).toMatch(/^req_mock_/);
    expect(bad.error?.code).toBe("INVALID_CREDENTIALS");

    const good = await mockAdapter.auth.loginDemo();
    expect(good.error).toBeNull();
    expect(good.data?.user.email).toBe("alex@kcallift.app");
    expect(good.data?.csrf_token).toBeTruthy();
  });

  it("updates profile weight atomically when logging daily weight", async () => {
    const logRes = await mockAdapter.profile.logWeight({
      weight_kg: 72.0,
      logged_date: formatIsoDate(),
      note: "Morning weigh-in",
    });
    expect(logRes.error).toBeNull();

    const profileRes = await mockAdapter.profile.get();
    expect(profileRes.error).toBeNull();
    expect(profileRes.data?.current_weight_kg).toBe(72.0);
    expect(profileRes.data?.target_calories).toBeGreaterThan(1200);
  });

  it("creates, filters, and deletes meals while updating dashboard summary", async () => {
    const today = formatIsoDate();
    const created = await mockAdapter.meals.create({
      logged_date: today,
      meal_type: "dinner",
      title: "Salmon Quinoa Plate",
      source: "note",
      raw_note: "Grilled salmon 180g and quinoa",
      image_url: null,
      ai_confidence: "high",
      portion_multiplier: 1.5,
      items: [
        {
          food_ref_id: null,
          name: "Grilled Salmon",
          portion_text: "180g",
          calories: 320,
          protein_g: 36,
          carbs_g: 0,
          fat_g: 18,
          sort_order: 0,
        },
      ],
    });
    expect(created.error).toBeNull();
    expect(created.data?.total_calories).toBe(480);

    const filtered = await mockAdapter.meals.list({
      q: "salmon",
      meal_type: "dinner",
    });
    expect(filtered.error).toBeNull();
    expect(filtered.data).toHaveLength(1);
    expect(filtered.meta.pagination?.total_items).toBe(1);

    const summary = await mockAdapter.dashboard.getSummary(today);
    expect(summary.error).toBeNull();
    expect(summary.data?.consumed_calories).toBeGreaterThanOrEqual(480);
    expect(summary.data?.seven_day_trend).toHaveLength(7);
  });

  it("returns Graceful Demo Fallback items when upstream fallback triggers", async () => {
    const res = await mockAdapter.meals.analyzeMeal({
      note: "Grilled chicken",
      hasImage: false,
      forceDemoFallback: true,
    });
    expect(res.error).toBeNull();
    expect(res.data?.is_fallback).toBe(true);
    expect(res.data?.confidence).toBe("low");
    expect(res.data?.items.length).toBeGreaterThan(0);
  });

  it("matches note keywords even in Demo Fallback and uses nutrition thumbnail", async () => {
    const pho = await mockAdapter.meals.analyzeMeal({
      note: "1 bowl beef pho",
      hasImage: false,
      forceDemoFallback: true,
    });
    expect(pho.error).toBeNull();
    expect(pho.data?.is_fallback).toBe(true);
    expect(pho.data?.suggested_title).toContain("Beef Pho");
    expect(pho.data?.items[0]?.name).toContain("Beef Pho");

    const meals = await mockAdapter.meals.list({});
    const chickenBowl = meals.data?.find((m) => m.id === "meal-seed-2");
    expect(chickenBowl?.image_url).toBe("/images/habit-nutrition.webp");

    expect(formatNumber(2647)).toBe("2,647");
  });

  it("filters exercises dynamically and syncs workout completions to dashboard", async () => {
    const ex = await mockAdapter.workouts.listExercises({
      muscle_group: "back",
      equipment: "full_gym",
    });
    expect(ex.error).toBeNull();
    expect(ex.data?.every((item) => item.muscle_group === "back")).toBe(true);

    const rec = await mockAdapter.workouts.getRecommendation();
    expect(rec.error).toBeNull();
    const progId = rec.data!.program.id;
    const before = rec.data!.completed_this_week;

    await mockAdapter.workouts.toggleCompletion(progId, 2);
    const after = await mockAdapter.workouts.getRecommendation();
    expect(after.data!.completed_this_week).toBe(before + 1);
  });
});
