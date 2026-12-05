import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Price } from "@/components/shared/price";
import { HomePageSkeleton } from "@/components/skeletons/product-skeletons";
import { Button } from "@/components/ui/button";

describe("Price", () => {
  it("renders the formatted BDT value", () => {
    render(<Price value={3200} />);
    expect(screen.getByText("৳ 3,200")).toBeInTheDocument();
  });
});

describe("skeletons", () => {
  it("marks the home skeleton for the loader hand-off", () => {
    const { container } = render(<HomePageSkeleton />);

    expect(container.querySelector("[data-home-skeleton]")).not.toBeNull();
    expect(
      screen.getByRole("status", { name: /loading homepage/i }),
    ).toBeInTheDocument();
  });
});

describe("Button", () => {
  it("exposes a disabled state for pending actions", () => {
    render(<Button disabled>Save</Button>);
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  });
});
