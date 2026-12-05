import { describe, expect, it } from "vitest";
import { cloudinaryImage } from "@/lib/cloudinary";

const base =
  "https://res.cloudinary.com/demo/image/upload/v1712345678/riwaaz/aariz-1.jpg";

describe("cloudinaryImage", () => {
  it("injects auto format, auto quality and width into the upload path", () => {
    expect(cloudinaryImage(base, 800)).toBe(
      "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_800,c_limit/v1712345678/riwaaz/aariz-1.jpg",
    );
  });

  it("adds height and fill crop for thumbnails", () => {
    expect(
      cloudinaryImage(base, 160, {
        height: 213,
        crop: "fill",
        gravity: "north",
      }),
    ).toBe(
      "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_160,h_213,c_fill,g_north/v1712345678/riwaaz/aariz-1.jpg",
    );
  });

  it("overrides an existing transform without duplicating parameters", () => {
    const transformed =
      "https://res.cloudinary.com/demo/image/upload/f_jpg,q_80,w_1200/v1/riwaaz/a.jpg";

    expect(cloudinaryImage(transformed, 400)).toBe(
      "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_400,c_limit/v1/riwaaz/a.jpg",
    );
  });

  it("leaves local and non-Cloudinary sources untouched", () => {
    expect(cloudinaryImage("/images/hero.jpg", 800)).toBe("/images/hero.jpg");
    expect(cloudinaryImage("https://cdn.example.com/a.jpg", 800)).toBe(
      "https://cdn.example.com/a.jpg",
    );
    expect(cloudinaryImage("", 800)).toBe("");
    expect(cloudinaryImage("https://res.cloudinary.com/demo/video/upload/v1/a.mp4", 800)).toBe(
      "https://res.cloudinary.com/demo/video/upload/v1/a.mp4",
    );
  });

  it("does not mistake a version-less public id for a transform", () => {
    expect(
      cloudinaryImage(
        "https://res.cloudinary.com/demo/image/upload/f_auto_banner.jpg",
        800,
      ),
    ).toBe(
      "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_800,c_limit/f_auto_banner.jpg",
    );
  });

  it("preserves query strings and rounds fractional widths", () => {
    expect(cloudinaryImage(`${base}?crop=faces`, 799.6)).toBe(
      "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_800,c_limit/v1712345678/riwaaz/aariz-1.jpg?crop=faces",
    );
  });

  it("ignores invalid widths", () => {
    expect(cloudinaryImage(base, Number.NaN)).toBe(base);
  });
});
