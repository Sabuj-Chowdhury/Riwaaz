import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StarRating } from "./star-rating";

describe("StarRating", () => {
  it("exposes the rating to assistive technology", () => {
    render(<StarRating rating={4.6} />);

    expect(
      screen.getByRole("img", { name: "4.6 out of 5 stars" }),
    ).toBeInTheDocument();
  });
});
