// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MealReviewSheet } from "./MealReviewSheet";
import type { MealReviewActions, MealReviewState } from "@/hooks/useMealLogger";

afterEach(cleanup);

function makeReviewState(overrides?: Partial<MealReviewState>): MealReviewState {
  return {
    open: true,
    title: "Beef Pho Bowl",
    confidence: "low",
    isFallback: true,
    fallbackReason: "Demo Fallback active — scrub the portion slider to verify your macros.",
    portionMultiplier: 1.5,
    items: [
      {
        tempId: "item-1",
        food_ref_id: null,
        name: "Beef Pho",
        portion_text: "1 bowl",
        calories: 500,
        protein_g: 30,
        carbs_g: 60,
        fat_g: 12,
      },
    ],
    isSaving: false,
    saveError: null,
    ...overrides,
  };
}

describe("MealReviewSheet integration", () => {
  it("renders scaled portion totals, Demo Fallback notice, and triggers actions", () => {
    const actions: MealReviewActions = {
      setTitle: vi.fn(),
      setPortionMultiplier: vi.fn(),
      updateItem: vi.fn(),
      addItem: vi.fn(),
      removeItem: vi.fn(),
      save: vi.fn().mockResolvedValue(undefined),
    };

    render(<MealReviewSheet review={makeReviewState()} actions={actions} />);

    expect(screen.getByText("Demo Fallback")).toBeTruthy();
    expect(screen.getByText(/1\.50x: 750 kcal/)).toBeTruthy();
    expect(screen.getByText("45g")).toBeTruthy();
    expect(screen.getByText("90g")).toBeTruthy();
    expect(screen.getByText("18g")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Meal Title"), {
      target: { value: "Beef Pho Large" },
    });
    expect(actions.setTitle).toHaveBeenCalledWith("Beef Pho Large");

    fireEvent.click(screen.getByRole("button", { name: /Add Item/i }));
    expect(actions.addItem).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: /Save Meal to Log \(750 kcal\)/i }));
    expect(actions.save).toHaveBeenCalledTimes(1);
  });
});
