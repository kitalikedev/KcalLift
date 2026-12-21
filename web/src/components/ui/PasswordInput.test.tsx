// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PasswordInput } from "./PasswordInput";

afterEach(cleanup);

describe("PasswordInput integration", () => {
  it("toggles visibility between masked password and plain text", () => {
    render(<PasswordInput placeholder="Enter secret" />);
    const input = screen.getByPlaceholderText("Enter secret") as HTMLInputElement;
    expect(input.type).toBe("password");

    const toggle = screen.getByRole("button", { name: "Show password" });
    fireEvent.click(toggle);
    expect(input.type).toBe("text");

    const hide = screen.getByRole("button", { name: "Hide password" });
    fireEvent.click(hide);
    expect(input.type).toBe("password");
  });
});
