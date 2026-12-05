import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { swaggerSpec } from "../swagger";

const backendRoot = process.cwd();

const expectedPaths = [
  "/health",
  "/api/v1/auth/login",
  "/api/v1/auth/refresh-token",
  "/api/v1/auth/logout",
  "/api/v1/auth/change-password",
  "/api/v1/auth/me",
  "/api/v1/products",
  "/api/v1/products/admin",
  "/api/v1/products/admin/{slug}",
  "/api/v1/products/{product}",
  "/api/v1/products/{slug}/reviews",
  "/api/v1/collections",
  "/api/v1/collections/admin",
  "/api/v1/collections/{collection}",
  "/api/v1/homepage",
  "/api/v1/homepage/admin",
  "/api/v1/settings",
  "/api/v1/reviews",
  "/api/v1/reviews/{id}",
  "/api/v1/dashboard/stats",
];

const adminOperations = [
  ["/api/v1/auth/logout", "post"],
  ["/api/v1/auth/change-password", "post"],
  ["/api/v1/auth/me", "get"],
  ["/api/v1/products/admin", "get"],
  ["/api/v1/products/admin/{slug}", "get"],
  ["/api/v1/products", "post"],
  ["/api/v1/products/{product}", "patch"],
  ["/api/v1/products/{product}", "delete"],
  ["/api/v1/collections/admin", "get"],
  ["/api/v1/collections", "post"],
  ["/api/v1/collections/{collection}", "patch"],
  ["/api/v1/collections/{collection}", "delete"],
  ["/api/v1/homepage/admin", "get"],
  ["/api/v1/homepage", "patch"],
  ["/api/v1/settings", "patch"],
  ["/api/v1/reviews", "get"],
  ["/api/v1/reviews/{id}", "patch"],
  ["/api/v1/reviews/{id}", "delete"],
  ["/api/v1/dashboard/stats", "get"],
] as const;

type Operation = {
  security?: Array<Record<string, unknown>>;
  responses?: Record<string, unknown>;
};

const paths = swaggerSpec.paths as unknown as Record<
  string,
  Record<string, Operation>
>;

describe("OpenAPI specification", () => {
  it("is a serialisable OpenAPI 3 document", () => {
    expect(swaggerSpec.openapi).toMatch(/^3\./);
    expect(swaggerSpec.info.title).toBe("Riwaaz API");
    expect(JSON.parse(JSON.stringify(swaggerSpec))).toBeTruthy();
  });

  it("documents every contract path", () => {
    for (const expected of expectedPaths) {
      expect(paths[expected], `missing path ${expected}`).toBeDefined();
    }
  });

  it("uses the contract response envelope and safety schemes", () => {
    expect(swaggerSpec.components.schemas.ErrorResponse).toBeDefined();
    expect(swaggerSpec.components.schemas.PaginationMeta).toBeDefined();
    expect(
      swaggerSpec.components.securitySchemes.bearerAuth,
    ).toMatchObject({
      type: "http",
      scheme: "bearer",
      bearerFormat: "JWT",
    });
  });

  it("protects every admin operation with bearer auth", () => {
    for (const [route, method] of adminOperations) {
      const operation = paths[route]?.[method];
      expect(operation, `missing ${method.toUpperCase()} ${route}`).toBeDefined();
      expect(operation?.security, `${method} ${route} has no security`).toEqual(
        [{ bearerAuth: [] }],
      );
    }
  });

  it("documents multipart admin uploads", () => {
    const multipartRoutes: Array<[string, string]> = [
      ["/api/v1/products", "post"],
      ["/api/v1/products/{product}", "patch"],
      ["/api/v1/collections", "post"],
      ["/api/v1/collections/{collection}", "patch"],
      ["/api/v1/homepage", "patch"],
      ["/api/v1/settings", "patch"],
    ];

    for (const [route, method] of multipartRoutes) {
      const operation = paths[route]?.[method];
      expect(
        operation?.requestBody,
        `${method} ${route} has no request body`,
      ).toBeDefined();
      expect(
        JSON.stringify(operation?.requestBody),
        `${method} ${route} is not multipart`,
      ).toContain("multipart/form-data");
    }
  });
});

describe("Postman collection", () => {
  const collectionPath = path.join(
    backendRoot,
    "postman",
    "riwaaz.postman_collection.json",
  );
  const environmentPath = path.join(
    backendRoot,
    "postman",
    "riwaaz.postman_environment.json",
  );

  it("has valid collection and environment JSON", () => {
    expect(existsSync(collectionPath)).toBe(true);
    expect(existsSync(environmentPath)).toBe(true);

    const collection = JSON.parse(readFileSync(collectionPath, "utf8")) as {
      info: { schema: string };
      item: Array<{ name: string; item?: unknown[] }>;
      variable: Array<{ key: string }>;
    };
    const environment = JSON.parse(
      readFileSync(environmentPath, "utf8"),
    ) as { values: Array<{ key: string }> };

    expect(collection.info.schema).toContain("v2.1.0");
    expect(collection.item.length).toBeGreaterThan(0);

    const collectionVariables = new Set(
      collection.variable.map((variable) => variable.key),
    );
    const environmentVariables = new Set(
      environment.values.map((variable) => variable.key),
    );

    for (const key of ["baseUrl", "accessToken", "refreshToken"]) {
      expect(collectionVariables.has(key), `collection ${key}`).toBe(true);
      expect(environmentVariables.has(key), `environment ${key}`).toBe(true);
    }

    for (const key of ["productId", "collectionId", "reviewId"]) {
      expect(environmentVariables.has(key), `environment ${key}`).toBe(true);
    }
  });

  it("captures auth tokens and uses multipart form-data", () => {
    const raw = readFileSync(collectionPath, "utf8");
    expect(raw).toContain('"accessToken"');
    expect(raw).toContain('"refreshToken"');
    expect(raw).toContain('"mode": "formdata"');
    expect(raw).toContain("/api/v1/auth/login");
  });
});

describe("Deployment documentation", () => {
  it("exists under Backend/docs and covers the required operations", () => {
    const docsPath = path.join(backendRoot, "docs", "DEPLOYMENT.md");
    expect(existsSync(docsPath)).toBe(true);

    const content = readFileSync(docsPath, "utf8");
    for (const keyword of [
      "MongoDB Atlas",
      "Cloudinary",
      "Render",
      "Railway",
      "Vercel",
      "FRONTEND_URL",
      "CORS_ORIGINS",
      "/health",
      "/api-docs",
      "Credential rotation",
      "Troubleshooting",
    ]) {
      expect(content, `missing ${keyword}`).toContain(keyword);
    }
  });
});
