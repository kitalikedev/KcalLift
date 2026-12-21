import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  analyzeMealInputSchema,
  createApiEnvelopeSchema,
  createMealSchema,
  createWeightLogSchema,
  loginSchema,
  onboardingPayloadSchema,
  signupSchema,
  updateProfileSchema,
  zodIssuesToFieldErrors,
} from "./index";

describe("zod validators", () => {
  it("validates login and signup schemas", () => {
    expect(
      loginSchema.safeParse({
        email: "alex@kcallift.app",
        password: "Password123",
      }).success,
    ).toBe(true);

    const badSignup = signupSchema.safeParse({
      display_name: "Alex",
      email: "alex@kcallift.app",
      password: "Password123",
      confirm_password: "MismatchPassword",
    });
    expect(badSignup.success).toBe(false);
  });

  it("validates 3-step onboarding bounds", () => {
    const valid = onboardingPayloadSchema.safeParse({
      display_name: "Alex Morgan",
      sex: "male",
      age: 26,
      height_cm: 174,
      current_weight_kg: 74.5,
      activity_level: "moderate",
      goal: "cut",
      experience_level: "intermediate",
      equipment: "full_gym",
      workout_days_per_week: 4,
      target_calories: 2250,
      target_protein_g: 175,
      target_carbs_g: 230,
      target_fat_g: 70,
    });
    expect(valid.success).toBe(true);

    expect(
      onboardingPayloadSchema.safeParse({
        display_name: "A",
        sex: "male",
        age: 10,
        height_cm: 174,
        current_weight_kg: 74.5,
        activity_level: "moderate",
        goal: "cut",
        experience_level: "intermediate",
        equipment: "full_gym",
        workout_days_per_week: 4,
        target_calories: 2250,
        target_protein_g: 175,
        target_carbs_g: 230,
        target_fat_g: 70,
      }).success,
    ).toBe(false);
  });

  it("enforces meal note/image input and portion multiplier range", () => {
    expect(
      analyzeMealInputSchema.safeParse({ note: "", hasImage: false }).success,
    ).toBe(false);
    expect(
      analyzeMealInputSchema.safeParse({ note: "", hasImage: true }).success,
    ).toBe(true);

    const invalidMultiplier = createMealSchema.safeParse({
      logged_date: "2026-12-16",
      meal_type: "lunch",
      title: "Chicken Bowl",
      source: "note",
      raw_note: "Chicken and rice",
      image_url: null,
      ai_confidence: "high",
      portion_multiplier: 3.0,
      items: [
        {
          food_ref_id: null,
          name: "Chicken",
          portion_text: "150g",
          calories: 250,
          protein_g: 45,
          carbs_g: 0,
          fat_g: 5,
          sort_order: 0,
        },
      ],
    });
    expect(invalidMultiplier.success).toBe(false);
  });

  it("validates weight logs and standard API envelope shape", () => {
    expect(
      createWeightLogSchema.safeParse({
        weight_kg: 74.2,
        logged_date: "2026-12-16",
        note: "Morning fasted",
      }).success,
    ).toBe(true);

    const schema = createApiEnvelopeSchema(z.object({ ok: z.boolean() }));
    expect(
      schema.safeParse({
        data: { ok: true },
        meta: { request_id: "req_1" },
        error: null,
      }).success,
    ).toBe(true);
    expect(
      schema.safeParse({
        data: null,
        meta: { request_id: "req_2" },
        error: { code: "BAD_REQUEST", message: "Invalid input" },
      }).success,
    ).toBe(true);
  });

  it("maps Zod errors to first message per top-level field and validates updateProfileSchema", () => {
    const parsed = updateProfileSchema.safeParse({
      display_name: "A",
      sex: "male",
      age: 12,
      height_cm: 174,
      current_weight_kg: 74.5,
      activity_level: "moderate",
      goal: "cut",
      experience_level: "intermediate",
      equipment: "full_gym",
      workout_days_per_week: 7,
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const errors = zodIssuesToFieldErrors(parsed.error);
      expect(errors.display_name).toBe("Display name must be at least 2 characters.");
      expect(errors.age).toBe("Minimum supported age is 14.");
      expect(errors.workout_days_per_week).toBe("Maximum 6 training days per week.");
      expect(errors.height_cm).toBeUndefined();
    }
  });
});
