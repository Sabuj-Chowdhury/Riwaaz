import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AboutPage } from "./components/about-page";

describe("AboutPage", () => {
  it("renders the editorial sections and collection CTA", () => {
    const { container } = render(<AboutPage />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Know about RIWAAZ" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "About Us" }),
    ).toBeInTheDocument();

    for (const value of ["Craft", "Culture", "Considered"]) {
      expect(screen.getByRole("heading", { name: value })).toBeInTheDocument();
    }

    expect(
      screen.getByRole("link", { name: "Explore the Collection" }),
    ).toHaveAttribute("href", "/products");
    expect(container.textContent).not.toMatch(/comfort in scents/i);
  });
});
