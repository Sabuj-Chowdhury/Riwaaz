/**
 * Riwaaz OpenAPI 3.0 specification.
 *
 * Served by `swagger-ui-express` at `/api-docs`. It mirrors
 * `contracts/API_CONTRACT.md`; runtime route behaviour is unchanged.
 */
const paginationMeta = {
  type: "object",
  required: ["page", "limit", "total", "totalPage"],
  properties: {
    page: { type: "integer", example: 1 },
    limit: { type: "integer", example: 12 },
    total: { type: "integer", example: 24 },
    totalPage: { type: "integer", example: 2 },
  },
} as const;

const errorResponse = {
  type: "object",
  required: ["success", "message"],
  properties: {
    success: { type: "boolean", example: false },
    message: { type: "string", example: "Validation error" },
    errorSource: {
      type: "array",
      nullable: true,
      items: {
        type: "object",
        properties: {
          path: { type: "string", example: "price" },
          message: {
            type: "string",
            example: "Price must be a positive number",
          },
        },
      },
    },
    err: {
      nullable: true,
      description: "Development only. Production returns null.",
    },
    stack: {
      type: "string",
      nullable: true,
      description: "Development only. Production returns null.",
    },
  },
} as const;

const collectionRef = {
  type: "object",
  required: ["_id", "name", "slug"],
  properties: {
    _id: { type: "string", example: "665f1f77bcf86cd799439011" },
    name: { type: "string", example: "New Arrivals" },
    slug: { type: "string", example: "new-arrivals" },
  },
} as const;

const productCard = {
  type: "object",
  required: [
    "_id",
    "name",
    "slug",
    "price",
    "images",
    "collections",
    "stockStatus",
    "sizes",
    "isFeatured",
  ],
  properties: {
    _id: { type: "string", example: "665f1f77bcf86cd799439021" },
    name: { type: "string", example: "Aariz" },
    slug: { type: "string", example: "aariz" },
    price: { type: "number", example: 28500 },
    images: {
      type: "array",
      items: {
        type: "string",
        format: "uri",
        example:
          "https://res.cloudinary.com/demo/image/upload/riwaaz/seed/products/aariz/01.jpg",
      },
    },
    collections: {
      type: "array",
      items: { $ref: "#/components/schemas/CollectionRef" },
    },
    stockStatus: {
      type: "string",
      enum: ["IN_STOCK", "OUT_OF_STOCK"],
      example: "IN_STOCK",
    },
    sizes: {
      type: "array",
      items: { type: "string", enum: ["S", "M", "L"] },
      example: ["S", "M", "L"],
    },
    isFeatured: { type: "boolean", example: true },
  },
} as const;

const adminProduct = {
  allOf: [
    { $ref: "#/components/schemas/ProductCard" },
    {
      type: "object",
      properties: {
        description: { type: "string" },
        status: {
          type: "string",
          enum: ["DRAFT", "PUBLISHED"],
          example: "PUBLISHED",
        },
        tags: { type: "array", items: { type: "string" } },
        fabric: { type: "string" },
        careInstructions: { type: "string" },
        deliveryInfo: { type: "string" },
        returnPolicy: { type: "string" },
        displayOrder: { type: "integer", example: 1 },
        createdAt: { type: "string", format: "date-time" },
        updatedAt: { type: "string", format: "date-time" },
      },
    },
  ],
} as const;

const adminCollection = {
  allOf: [
    { $ref: "#/components/schemas/Collection" },
    {
      type: "object",
      properties: {
        createdAt: { type: "string", format: "date-time" },
        updatedAt: { type: "string", format: "date-time" },
      },
    },
  ],
} as const;

const reviewProductRef = {
  type: "object",
  required: ["_id", "name", "slug", "images"],
  properties: {
    _id: { type: "string", example: "665f1f77bcf86cd799439021" },
    name: { type: "string", example: "Aariz" },
    slug: { type: "string", example: "aariz" },
    images: { type: "array", items: { type: "string", format: "uri" } },
  },
} as const;

const adminReview = {
  type: "object",
  required: [
    "_id",
    "product",
    "name",
    "rating",
    "comment",
    "isVisible",
    "createdAt",
  ],
  properties: {
    _id: { type: "string", example: "665f1f77bcf86cd799439031" },
    product: {
      nullable: true,
      oneOf: [{ $ref: "#/components/schemas/ReviewProductRef" }],
    },
    name: { type: "string", example: "Tanvir" },
    email: {
      type: "string",
      format: "email",
      nullable: true,
      example: "tanvir@example.com",
    },
    rating: { type: "integer", minimum: 1, maximum: 5, example: 5 },
    comment: { type: "string", example: "The fabric and finishing are exceptional." },
    isVisible: { type: "boolean", example: true },
    createdAt: { type: "string", format: "date-time" },
  },
} as const;

const recentProduct = {
  type: "object",
  required: [
    "_id",
    "name",
    "slug",
    "price",
    "images",
    "stockStatus",
    "status",
    "createdAt",
  ],
  properties: {
    _id: { type: "string" },
    name: { type: "string", example: "Aariz" },
    slug: { type: "string", example: "aariz" },
    price: { type: "number", example: 28500 },
    images: { type: "array", items: { type: "string", format: "uri" } },
    stockStatus: {
      type: "string",
      enum: ["IN_STOCK", "OUT_OF_STOCK"],
    },
    status: { type: "string", enum: ["DRAFT", "PUBLISHED"] },
    createdAt: { type: "string", format: "date-time" },
  },
} as const;

const successEnvelope = (dataSchema: unknown, withMeta = false) => ({
  type: "object",
  required: ["success", "message", "data"],
  properties: {
    success: { type: "boolean", example: true },
    message: { type: "string" },
    ...(withMeta
      ? { meta: { $ref: "#/components/schemas/PaginationMeta" } }
      : {}),
    data: dataSchema,
  },
});

const unauthorized = {
  description: "Missing, invalid or expired access token",
  content: {
    "application/json": {
      schema: { $ref: "#/components/schemas/ErrorResponse" },
    },
  },
} as const;

const forbidden = {
  description: "Authenticated admin does not have the required role",
  content: {
    "application/json": {
      schema: { $ref: "#/components/schemas/ErrorResponse" },
    },
  },
} as const;

const notFound = {
  description: "Resource not found",
  content: {
    "application/json": {
      schema: { $ref: "#/components/schemas/ErrorResponse" },
    },
  },
} as const;

const validationError = {
  description: "Validation or bad request",
  content: {
    "application/json": {
      schema: { $ref: "#/components/schemas/ErrorResponse" },
    },
  },
} as const;

const unauthorizedAdminResponses = {
  "401": unauthorized,
  "403": forbidden,
} as const;

const productMultipartBody = (update: boolean) => ({
  required: true,
  content: {
    "multipart/form-data": {
      schema: {
        type: "object",
        required: update ? [] : ["data"],
        properties: {
          data: {
            type: "string",
            description:
              "JSON string with the product fields. On PATCH every field is optional and may include deleteImagesUrl.",
            example: update
              ? JSON.stringify({
                  price: 27500,
                  stockStatus: "OUT_OF_STOCK",
                  sizes: ["S", "M"],
                  deleteImagesUrl: [],
                })
              : JSON.stringify({
                  name: "Aariz",
                  description:
                    "A quiet statement piece in hand-loomed cotton silk.",
                  price: 28500,
                  collections: ["665f1f77bcf86cd799439011"],
                  stockStatus: "IN_STOCK",
                  sizes: ["S", "M", "L"],
                  status: "PUBLISHED",
                  tags: ["panjabi", "festive"],
                  fabric: "hand-loomed cotton silk",
                  careInstructions: "Dry clean only.",
                  deliveryInfo:
                    "Delivery across Bangladesh within 3–5 working days.",
                  returnPolicy:
                    "Exchange within 3 days of purchase with the original bill.",
                  isFeatured: true,
                  displayOrder: 1,
                }),
          },
          files: {
            type: "array",
            items: { type: "string", format: "binary" },
            description: "One or more product images (max 8, 5 MB each).",
          },
        },
      },
    },
  },
});

export const swaggerSpec = {
  openapi: "3.0.3",
  info: {
    title: "Riwaaz API",
    version: "1.0.0",
    description:
      "Riwaaz storefront and admin API. Public read endpoints plus Bearer-protected admin endpoints. " +
      "Base URL: `/api/v1`. Errors follow the shared envelope; `err` and `stack` are development-only.",
  },
  servers: [
    ...(process.env.API_PUBLIC_URL
      ? [{ url: process.env.API_PUBLIC_URL, description: "Deployed" }]
      : []),
    {
      url: "http://localhost:5000",
      description: "Local",
    },
  ],
  tags: [
    { name: "Health", description: "Liveness and database readiness" },
    { name: "Auth", description: "Bearer JWT authentication" },
    { name: "Products", description: "Public catalogue and admin CRUD" },
    { name: "Collections", description: "Public collections and admin CRUD" },
    { name: "Homepage", description: "Hero and product sections" },
    { name: "Settings", description: "Brand, contact and SEO settings" },
    { name: "Reviews", description: "Public reviews and admin moderation" },
    { name: "Dashboard", description: "Admin dashboard counters" },
  ],
  paths: {
    "/health": {
      get: {
        tags: ["Health"],
        summary: "Service health and database readiness",
        description:
          "Returns 200 when Mongoose is connected, 503 when the database is unavailable.",
        responses: {
          "200": {
            description: "Service is healthy",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Health" },
                example: {
                  success: true,
                  message: "Riwaaz API is healthy",
                  data: {
                    status: "ok",
                    database: "connected",
                    uptime: 123.4,
                  },
                },
              },
            },
          },
          "503": {
            description: "Database is unavailable",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Health" },
              },
            },
          },
        },
      },
    },

    "/api/v1/auth/login": {
      post: {
        tags: ["Auth"],
        summary: "Sign in as an admin",
        description:
          "Public. Returns an access token, a rotating refresh token and the safe admin user. Rate limited per IP.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/LoginInput" },
              example: { username: "admin", password: "your-password" },
            },
          },
        },
        responses: {
          "200": {
            description: "Logged in successfully",
            content: {
              "application/json": {
                schema: {
                  allOf: [
                    { $ref: "#/components/schemas/SuccessEnvelope" },
                    {
                      type: "object",
                      properties: {
                        data: { $ref: "#/components/schemas/AuthSession" },
                      },
                    },
                  ],
                },
                example: {
                  success: true,
                  message: "Logged in successfully",
                  data: {
                    accessToken: "eyJhbGciOi...",
                    refreshToken: "eyJhbGciOi...",
                    user: {
                      _id: "665f1f77bcf86cd799439001",
                      name: "Super Admin",
                      username: "admin",
                      role: "SUPER_ADMIN",
                      isActive: true,
                      lastLoginAt: "2026-12-04T00:00:00.000Z",
                    },
                  },
                },
              },
            },
          },
          "400": validationError,
          "401": {
            description: "Generic invalid username or password",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
                example: {
                  success: false,
                  message: "Invalid username or password",
                  errorSource: [],
                  err: null,
                  stack: null,
                },
              },
            },
          },
          "429": { description: "Rate limited" },
        },
      },
    },

    "/api/v1/auth/refresh-token": {
      post: {
        tags: ["Auth"],
        summary: "Rotate an access/refresh token pair",
        description:
          "Public. The presented refresh token is invalidated by tokenVersion rotation.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/RefreshTokenInput" },
            },
          },
        },
        responses: {
          "200": {
            description: "Token refreshed successfully",
            content: {
              "application/json": {
                schema: {
                  allOf: [
                    { $ref: "#/components/schemas/SuccessEnvelope" },
                    {
                      type: "object",
                      properties: {
                        data: { $ref: "#/components/schemas/AuthTokens" },
                      },
                    },
                  ],
                },
              },
            },
          },
          "400": validationError,
          "401": {
            description: "Invalid or expired refresh token",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
          "429": { description: "Rate limited" },
        },
      },
    },

    "/api/v1/auth/logout": {
      post: {
        tags: ["Auth"],
        summary: "Log out the current admin",
        description:
          "Increments `tokenVersion`, invalidating every outstanding refresh token.",
        security: [{ bearerAuth: [] }],
        responses: {
          "200": {
            description: "Logged out successfully",
            content: {
              "application/json": {
                schema: {
                  allOf: [
                    { $ref: "#/components/schemas/SuccessEnvelope" },
                    {
                      type: "object",
                      properties: { data: { nullable: true, example: null } },
                    },
                  ],
                },
              },
            },
          },
          ...unauthorizedAdminResponses,
        },
      },
    },

    "/api/v1/auth/change-password": {
      post: {
        tags: ["Auth"],
        summary: "Change the current admin password",
        description:
          "Increments `tokenVersion`; the client must sign in again afterwards.",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ChangePasswordInput" },
            },
          },
        },
        responses: {
          "200": {
            description: "Password changed successfully",
            content: {
              "application/json": {
                schema: {
                  allOf: [
                    { $ref: "#/components/schemas/SuccessEnvelope" },
                    {
                      type: "object",
                      properties: { data: { nullable: true, example: null } },
                    },
                  ],
                },
              },
            },
          },
          "400": validationError,
          ...unauthorizedAdminResponses,
        },
      },
    },

    "/api/v1/auth/me": {
      get: {
        tags: ["Auth"],
        summary: "Get the current admin",
        security: [{ bearerAuth: [] }],
        responses: {
          "200": {
            description: "Current user retrieved",
            content: {
              "application/json": {
                schema: {
                  allOf: [
                    { $ref: "#/components/schemas/SuccessEnvelope" },
                    {
                      type: "object",
                      properties: {
                        data: { $ref: "#/components/schemas/AdminUser" },
                      },
                    },
                  ],
                },
              },
            },
          },
          ...unauthorizedAdminResponses,
        },
      },
    },

    "/api/v1/products": {
      get: {
        tags: ["Products"],
        summary: "List published products",
        description:
          "Public. Filters combine with AND; search matches name, tags and description (case-insensitive). Pagination metadata counts the filtered query.",
        parameters: [
          {
            name: "search",
            in: "query",
            schema: { type: "string" },
            description: "Name, tag or description substring",
          },
          {
            name: "collection",
            in: "query",
            schema: { type: "string" },
            description: "Collection slug",
            example: "new-arrivals",
          },
          {
            name: "minPrice",
            in: "query",
            schema: { type: "number", minimum: 0 },
          },
          {
            name: "maxPrice",
            in: "query",
            schema: { type: "number", minimum: 0 },
          },
          {
            name: "stockStatus",
            in: "query",
            schema: {
              type: "string",
              enum: ["IN_STOCK", "OUT_OF_STOCK"],
            },
          },
          {
            name: "sort",
            in: "query",
            schema: {
              type: "string",
              enum: ["newest", "price-asc", "price-desc", "name"],
              default: "newest",
            },
          },
          {
            name: "page",
            in: "query",
            schema: { type: "integer", minimum: 1, default: 1 },
          },
          {
            name: "limit",
            in: "query",
            schema: {
              type: "integer",
              minimum: 1,
              maximum: 48,
              default: 12,
            },
          },
        ],
        responses: {
          "200": {
            description: "Products retrieved",
            content: {
              "application/json": {
                schema: successEnvelope(
                  { type: "array", items: { $ref: "#/components/schemas/ProductCard" } },
                  true,
                ),
                example: {
                  success: true,
                  message: "Products retrieved",
                  meta: { page: 1, limit: 12, total: 24, totalPage: 2 },
                  data: [
                    {
                      _id: "665f1f77bcf86cd799439021",
                      name: "Aariz",
                      slug: "aariz",
                      price: 28500,
                      images: [
                        "https://res.cloudinary.com/demo/image/upload/riwaaz/seed/products/aariz/01.jpg",
                      ],
                      collections: [
                        {
                          _id: "665f1f77bcf86cd799439011",
                          name: "New Arrivals",
                          slug: "new-arrivals",
                        },
                      ],
                      stockStatus: "IN_STOCK",
                      sizes: ["S", "M", "L"],
                      isFeatured: true,
                    },
                  ],
                },
              },
            },
          },
          "400": validationError,
        },
      },
      post: {
        tags: ["Products"],
        summary: "Create a product (admin)",
        security: [{ bearerAuth: [] }],
        requestBody: productMultipartBody(false),
        responses: {
          "201": {
            description: "Product created",
            content: {
              "application/json": {
                schema: successEnvelope({
                  $ref: "#/components/schemas/AdminProduct",
                }),
              },
            },
          },
          "400": validationError,
          ...unauthorizedAdminResponses,
        },
      },
    },

    "/api/v1/products/admin": {
      get: {
        tags: ["Products"],
        summary: "List products for the admin",
        description:
          "Phase 2 admin read. Includes DRAFT products and returns `status` on every row.",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "search", in: "query", schema: { type: "string" } },
          {
            name: "status",
            in: "query",
            schema: { type: "string", enum: ["DRAFT", "PUBLISHED"] },
          },
          {
            name: "stockStatus",
            in: "query",
            schema: { type: "string", enum: ["IN_STOCK", "OUT_OF_STOCK"] },
          },
          { name: "collection", in: "query", schema: { type: "string" } },
          { name: "page", in: "query", schema: { type: "integer", minimum: 1, default: 1 } },
          {
            name: "limit",
            in: "query",
            schema: { type: "integer", minimum: 1, maximum: 48, default: 12 },
          },
        ],
        responses: {
          "200": {
            description: "Products retrieved",
            content: {
              "application/json": {
                schema: successEnvelope(
                  { type: "array", items: { $ref: "#/components/schemas/AdminProductCard" } },
                  true,
                ),
              },
            },
          },
          ...unauthorizedAdminResponses,
        },
      },
    },

    "/api/v1/products/admin/{slug}": {
      get: {
        tags: ["Products"],
        summary: "Get a product for the admin",
        description:
          "Phase 2 admin read. Works for DRAFT and PUBLISHED products and includes every editable field.",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "slug",
            in: "path",
            required: true,
            schema: { type: "string" },
            example: "aariz",
          },
        ],
        responses: {
          "200": {
            description: "Product retrieved",
            content: {
              "application/json": {
                schema: successEnvelope({ $ref: "#/components/schemas/AdminProduct" }),
              },
            },
          },
          "404": notFound,
          ...unauthorizedAdminResponses,
        },
      },
    },

    "/api/v1/products/{product}": {
      parameters: [
        {
          name: "product",
          in: "path",
          required: true,
          description:
            "Product slug for the public GET, or the product ObjectId for admin PATCH/DELETE.",
          schema: { type: "string" },
          example: "aariz",
        },
      ],
      get: {
        tags: ["Products"],
        summary: "Get a published product by slug",
        description:
          "Public. Includes rating summary and up to four related products from the same collections.",
        responses: {
          "200": {
            description: "Product retrieved",
            content: {
              "application/json": {
                schema: successEnvelope({
                  $ref: "#/components/schemas/ProductDetail",
                }),
              },
            },
          },
          "404": notFound,
        },
      },
      patch: {
        tags: ["Products"],
        summary: "Update a product (admin)",
        description:
          "Multipart. `data` carries optional fields and `deleteImagesUrl`; newly uploaded files are appended.",
        security: [{ bearerAuth: [] }],
        requestBody: productMultipartBody(true),
        responses: {
          "200": {
            description: "Product updated",
            content: {
              "application/json": {
                schema: successEnvelope({
                  $ref: "#/components/schemas/AdminProduct",
                }),
              },
            },
          },
          "400": validationError,
          ...unauthorizedAdminResponses,
          "404": notFound,
        },
      },
      delete: {
        tags: ["Products"],
        summary: "Delete a product (admin)",
        description:
          "Deletes the product, its Cloudinary images and its reviews.",
        security: [{ bearerAuth: [] }],
        responses: {
          "200": {
            description: "Product deleted",
            content: {
              "application/json": {
                schema: successEnvelope({
                  type: "object",
                  properties: { _id: { type: "string" } },
                }),
              },
            },
          },
          ...unauthorizedAdminResponses,
          "404": notFound,
        },
      },
    },

    "/api/v1/products/{slug}/reviews": {
      parameters: [
        {
          name: "slug",
          in: "path",
          required: true,
          schema: { type: "string" },
          example: "aariz",
        },
      ],
      get: {
        tags: ["Reviews"],
        summary: "List visible reviews for a published product",
        description:
          "Public. Hidden reviews are excluded; the average is calculated from visible reviews only. Email addresses are never returned.",
        responses: {
          "200": {
            description: "Reviews retrieved",
            content: {
              "application/json": {
                schema: successEnvelope({
                  $ref: "#/components/schemas/PublicReviewSummary",
                }),
                example: {
                  success: true,
                  message: "Reviews retrieved",
                  data: {
                    reviews: [
                      {
                        _id: "665f1f77bcf86cd799439031",
                        name: "Tanvir",
                        rating: 5,
                        comment:
                          "The fabric and finishing are exceptional.",
                        createdAt: "2026-10-10T12:00:00.000Z",
                      },
                    ],
                    ratingAverage: 5,
                    reviewCount: 1,
                  },
                },
              },
            },
          },
          "404": notFound,
        },
      },
    },

    "/api/v1/collections": {
      get: {
        tags: ["Collections"],
        summary: "List active collections",
        description: "Public. Ordered by `displayOrder`, then creation time.",
        responses: {
          "200": {
            description: "Collections retrieved",
            content: {
              "application/json": {
                schema: successEnvelope({
                  type: "array",
                  items: { $ref: "#/components/schemas/Collection" },
                }),
              },
            },
          },
        },
      },
      post: {
        tags: ["Collections"],
        summary: "Create a collection (admin)",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                required: ["data"],
                properties: {
                  data: {
                    type: "string",
                    description: "JSON string with collection fields.",
                    example: JSON.stringify({
                      name: "New Arrivals",
                      description: "The latest cuts, quietly released.",
                      displayOrder: 1,
                      isActive: true,
                    }),
                  },
                  file: {
                    type: "string",
                    format: "binary",
                    description: "Optional collection image.",
                  },
                },
              },
            },
          },
        },
        responses: {
          "201": {
            description: "Collection created",
            content: {
              "application/json": {
                schema: successEnvelope({
                  $ref: "#/components/schemas/AdminCollection",
                }),
              },
            },
          },
          "400": validationError,
          ...unauthorizedAdminResponses,
        },
      },
    },

    "/api/v1/collections/admin": {
      get: {
        tags: ["Collections"],
        summary: "List collections for the admin",
        description: "Phase 2 admin read. Includes inactive collections.",
        security: [{ bearerAuth: [] }],
        responses: {
          "200": {
            description: "Collections retrieved",
            content: {
              "application/json": {
                schema: successEnvelope({
                  type: "array",
                  items: { $ref: "#/components/schemas/AdminCollection" },
                }),
              },
            },
          },
          ...unauthorizedAdminResponses,
        },
      },
    },

    "/api/v1/collections/{collection}": {
      parameters: [
        {
          name: "collection",
          in: "path",
          required: true,
          description:
            "Collection slug for the public GET, or the collection ObjectId for admin PATCH/DELETE.",
          schema: { type: "string" },
          example: "new-arrivals",
        },
      ],
      get: {
        tags: ["Collections"],
        summary: "Get an active collection by slug",
        responses: {
          "200": {
            description: "Collection retrieved",
            content: {
              "application/json": {
                schema: successEnvelope({
                  $ref: "#/components/schemas/Collection",
                }),
              },
            },
          },
          "404": notFound,
        },
      },
      patch: {
        tags: ["Collections"],
        summary: "Update a collection (admin)",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                properties: {
                  data: {
                    type: "string",
                    description: "JSON string with optional collection fields.",
                    example: JSON.stringify({
                      description: "Updated description",
                      displayOrder: 2,
                      isActive: true,
                    }),
                  },
                  file: {
                    type: "string",
                    format: "binary",
                    description: "Optional replacement image.",
                  },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Collection updated",
            content: {
              "application/json": {
                schema: successEnvelope({
                  $ref: "#/components/schemas/AdminCollection",
                }),
              },
            },
          },
          "400": validationError,
          ...unauthorizedAdminResponses,
          "404": notFound,
        },
      },
      delete: {
        tags: ["Collections"],
        summary: "Delete a collection (admin)",
        description: "Returns 409 while any product still references it.",
        security: [{ bearerAuth: [] }],
        responses: {
          "200": {
            description: "Collection deleted",
            content: {
              "application/json": {
                schema: successEnvelope({
                  type: "object",
                  properties: { _id: { type: "string" } },
                }),
              },
            },
          },
          ...unauthorizedAdminResponses,
          "404": notFound,
          "409": {
            description: "Collection is in use by products",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },

    "/api/v1/homepage/admin": {
      get: {
        tags: ["Homepage"],
        summary: "Get the raw homepage for the admin",
        description:
          "Phase 2 admin read. Includes inactive sections and each section's `collection` ObjectId.",
        security: [{ bearerAuth: [] }],
        responses: {
          "200": {
            description: "Homepage retrieved",
            content: {
              "application/json": {
                schema: successEnvelope({ $ref: "#/components/schemas/AdminHomepage" }),
              },
            },
          },
          "404": notFound,
          ...unauthorizedAdminResponses,
        },
      },
    },

    "/api/v1/homepage": {
      get: {
        tags: ["Homepage"],
        summary: "Get the public homepage",
        description:
          "Returns the hero and active sections in display order with up to `limit` products each.",
        responses: {
          "200": {
            description: "Homepage retrieved",
            content: {
              "application/json": {
                schema: successEnvelope({
                  $ref: "#/components/schemas/Homepage",
                }),
                example: {
                  success: true,
                  message: "Homepage retrieved",
                  data: {
                    hero: {
                      image:
                        "https://res.cloudinary.com/demo/image/upload/riwaaz/seed/homepage/hero.jpg",
                      eyebrow: "New Arrivals",
                      title: "RIWAAZ, WORN FORWARD",
                      subtitle: "Explore the Collection",
                      ctaLabel: "Explore the Collection",
                      ctaHref: "/products",
                    },
                    sections: [
                      {
                        title: "New Arrivals",
                        slug: "new-arrivals",
                        limit: 6,
                        displayOrder: 1,
                        isActive: true,
                        showShopAll: true,
                        products: [],
                      },
                    ],
                  },
                },
              },
            },
          },
          "404": {
            description: "Homepage is not configured yet",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
      patch: {
        tags: ["Homepage"],
        summary: "Update the homepage (admin)",
        description:
          "Multipart. `data` contains the full hero and sections; sections reference collections by ObjectId. An optional `file` replaces the hero image.",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                required: ["data"],
                properties: {
                  data: {
                    type: "string",
                    description: "JSON string with hero and sections.",
                    example: JSON.stringify({
                      hero: {
                        eyebrow: "New Arrivals",
                        title: "RIWAAZ, WORN FORWARD",
                        subtitle: "Explore the Collection",
                        ctaLabel: "Explore the Collection",
                        ctaHref: "/products",
                      },
                      sections: [
                        {
                          title: "New Arrivals",
                          collection: "665f1f77bcf86cd799439011",
                          limit: 6,
                          displayOrder: 1,
                          isActive: true,
                          showShopAll: true,
                        },
                      ],
                    }),
                  },
                  file: {
                    type: "string",
                    format: "binary",
                    description: "Optional replacement hero image.",
                  },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Homepage updated",
            content: {
              "application/json": {
                schema: successEnvelope({
                  $ref: "#/components/schemas/AdminHomepage",
                }),
              },
            },
          },
          "400": validationError,
          ...unauthorizedAdminResponses,
        },
      },
    },

    "/api/v1/settings": {
      get: {
        tags: ["Settings"],
        summary: "Get public site settings",
        responses: {
          "200": {
            description: "Settings retrieved",
            content: {
              "application/json": {
                schema: successEnvelope({
                  $ref: "#/components/schemas/SiteSettings",
                }),
                example: {
                  success: true,
                  message: "Settings retrieved",
                  data: {
                    logoLight:
                      "https://res.cloudinary.com/demo/image/upload/riwaaz/seed/settings/riwaaz-lockup-white.png",
                    logoDark:
                      "https://res.cloudinary.com/demo/image/upload/riwaaz/seed/settings/riwaaz-lockup-black.png",
                    favicon:
                      "https://res.cloudinary.com/demo/image/upload/riwaaz/seed/settings/favicon.png",
                    email: "bdriwaaz@gmail.com",
                    phones: ["+880 1632-631133"],
                    whatsapp: "+8801632631133",
                    messenger: "https://m.me/61585639251682",
                    instagram: "https://www.instagram.com/riwaaz_bd/",
                    facebook:
                      "https://www.facebook.com/p/Riwaaz-BD-61585639251682/",
                    address: "Dhaka, Bangladesh",
                    footerBlurb:
                      "Riwaaz is a contemporary menswear label rooted in quiet craftsmanship.",
                    seoTitle: "Riwaaz",
                    seoDescription:
                      "Contemporary menswear from Dhaka. Panjabi, festive and signature pieces.",
                    copyright: "© 2026 RIWAAZ. All Rights Reserved.",
                  },
                },
              },
            },
          },
          "404": {
            description: "Settings are not configured yet",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
      patch: {
        tags: ["Settings"],
        summary: "Update site settings (admin)",
        description:
          "Multipart. `data` carries any settings fields; optional `logoLight`, `logoDark` and `favicon` files replace the stored images.",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                properties: {
                  data: {
                    type: "string",
                    description: "JSON string with optional settings fields.",
                    example: JSON.stringify({
                      email: "bdriwaaz@gmail.com",
                      phones: ["+880 1632-631133"],
                      whatsapp: "+8801632631133",
                      messenger: "https://m.me/61585639251682",
                      instagram: "https://www.instagram.com/riwaaz_bd/",
                      facebook:
                        "https://www.facebook.com/p/Riwaaz-BD-61585639251682/",
                      address: "Dhaka, Bangladesh",
                      footerBlurb:
                        "Riwaaz is a contemporary menswear label rooted in quiet craftsmanship.",
                      seoTitle: "Riwaaz",
                      seoDescription:
                        "Contemporary menswear from Dhaka. Panjabi, festive and signature pieces.",
                      copyright: "© 2026 RIWAAZ. All Rights Reserved.",
                    }),
                  },
                  logoLight: { type: "string", format: "binary" },
                  logoDark: { type: "string", format: "binary" },
                  favicon: { type: "string", format: "binary" },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Settings updated",
            content: {
              "application/json": {
                schema: successEnvelope({
                  $ref: "#/components/schemas/AdminSettings",
                }),
              },
            },
          },
          "400": validationError,
          ...unauthorizedAdminResponses,
        },
      },
    },

    "/api/v1/reviews": {
      get: {
        tags: ["Reviews"],
        summary: "List reviews (admin)",
        description:
          "Paginated, newest first. Optional visibility and product filters.",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "page",
            in: "query",
            schema: { type: "integer", minimum: 1, default: 1 },
          },
          {
            name: "limit",
            in: "query",
            schema: {
              type: "integer",
              minimum: 1,
              maximum: 48,
              default: 12,
            },
          },
          {
            name: "isVisible",
            in: "query",
            schema: { type: "boolean" },
          },
          {
            name: "product",
            in: "query",
            description: "Product ObjectId",
            schema: { type: "string" },
          },
        ],
        responses: {
          "200": {
            description: "Reviews retrieved",
            content: {
              "application/json": {
                schema: successEnvelope(
                  {
                    type: "array",
                    items: { $ref: "#/components/schemas/AdminReview" },
                  },
                  true,
                ),
              },
            },
          },
          "400": validationError,
          ...unauthorizedAdminResponses,
        },
      },
      post: {
        tags: ["Reviews"],
        summary: "Submit a review",
        description:
          "Public and rate limited. Reviews are auto-published; there is no approval queue. HTML is rejected.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/CreateReviewInput" },
              example: {
                productId: "665f1f77bcf86cd799439021",
                name: "Tanvir",
                email: "tanvir@example.com",
                rating: 5,
                comment: "The fabric and finishing are exceptional.",
              },
            },
          },
        },
        responses: {
          "201": {
            description: "Review submitted",
            content: {
              "application/json": {
                schema: successEnvelope({
                  $ref: "#/components/schemas/CreatedReview",
                }),
              },
            },
          },
          "400": validationError,
          "404": notFound,
          "429": { description: "Rate limited" },
        },
      },
    },

    "/api/v1/reviews/{id}": {
      parameters: [
        {
          name: "id",
          in: "path",
          required: true,
          description: "Review ObjectId",
          schema: { type: "string" },
        },
      ],
      patch: {
        tags: ["Reviews"],
        summary: "Show or hide a review (admin)",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ReviewVisibilityInput" },
              example: { isVisible: false },
            },
          },
        },
        responses: {
          "200": {
            description: "Review updated",
            content: {
              "application/json": {
                schema: successEnvelope({
                  $ref: "#/components/schemas/AdminReview",
                }),
              },
            },
          },
          "400": validationError,
          ...unauthorizedAdminResponses,
          "404": notFound,
        },
      },
      delete: {
        tags: ["Reviews"],
        summary: "Delete a review (admin)",
        security: [{ bearerAuth: [] }],
        responses: {
          "200": {
            description: "Review deleted",
            content: {
              "application/json": {
                schema: successEnvelope({
                  type: "object",
                  properties: { _id: { type: "string" } },
                }),
              },
            },
          },
          ...unauthorizedAdminResponses,
          "404": notFound,
        },
      },
    },

    "/api/v1/dashboard/stats": {
      get: {
        tags: ["Dashboard"],
        summary: "Dashboard counters (admin)",
        description:
          "Counts every product status, every collection and every review, including hidden reviews. Returns the five newest products.",
        security: [{ bearerAuth: [] }],
        responses: {
          "200": {
            description: "Dashboard stats retrieved",
            content: {
              "application/json": {
                schema: successEnvelope({
                  $ref: "#/components/schemas/DashboardStats",
                }),
                example: {
                  success: true,
                  message: "Dashboard stats retrieved",
                  data: {
                    products: 24,
                    inStock: 20,
                    outOfStock: 4,
                    collections: 3,
                    reviews: 8,
                    recentProducts: [],
                  },
                },
              },
            },
          },
          ...unauthorizedAdminResponses,
        },
      },
    },
  },

  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
        description:
          "Admin access token from POST /api/v1/auth/login. Sent as `Authorization: Bearer <token>`.",
      },
    },
    schemas: {
      SuccessEnvelope: {
        type: "object",
        required: ["success", "message", "data"],
        properties: {
          success: { type: "boolean", example: true },
          message: { type: "string", example: "Operation successful" },
          data: { nullable: true },
        },
      },
      ErrorResponse: errorResponse,
      PaginationMeta: paginationMeta,
      LoginInput: {
        type: "object",
        required: ["username", "password"],
        properties: {
          username: { type: "string", maxLength: 64, example: "admin" },
          password: { type: "string", maxLength: 72, format: "password" },
        },
      },
      RefreshTokenInput: {
        type: "object",
        required: ["refreshToken"],
        properties: {
          refreshToken: { type: "string" },
        },
      },
      ChangePasswordInput: {
        type: "object",
        required: ["oldPassword", "newPassword"],
        properties: {
          oldPassword: { type: "string", maxLength: 72, format: "password" },
          newPassword: {
            type: "string",
            minLength: 6,
            maxLength: 72,
            format: "password",
          },
        },
      },
      AdminUser: {
        type: "object",
        required: ["_id", "name", "username", "role", "isActive"],
        properties: {
          _id: { type: "string" },
          name: { type: "string", example: "Super Admin" },
          username: { type: "string", example: "admin" },
          role: {
            type: "string",
            enum: ["SUPER_ADMIN", "ADMIN"],
            example: "SUPER_ADMIN",
          },
          isActive: { type: "boolean", example: true },
          lastLoginAt: {
            type: "string",
            format: "date-time",
            nullable: true,
          },
        },
      },
      AuthTokens: {
        type: "object",
        required: ["accessToken", "refreshToken"],
        properties: {
          accessToken: { type: "string" },
          refreshToken: { type: "string" },
        },
      },
      AuthSession: {
        allOf: [
          { $ref: "#/components/schemas/AuthTokens" },
          {
            type: "object",
            required: ["user"],
            properties: {
              user: { $ref: "#/components/schemas/AdminUser" },
            },
          },
        ],
      },
      CollectionRef: collectionRef,
      Collection: {
        type: "object",
        required: [
          "_id",
          "name",
          "slug",
          "displayOrder",
          "isActive",
        ],
        properties: {
          _id: { type: "string" },
          name: { type: "string", example: "New Arrivals" },
          slug: { type: "string", example: "new-arrivals" },
          description: {
            type: "string",
            example: "The latest cuts, quietly released.",
          },
          image: {
            type: "string",
            format: "uri",
            nullable: true,
          },
          displayOrder: { type: "integer", example: 1 },
          isActive: { type: "boolean", example: true },
        },
      },
      AdminCollection: adminCollection,
      ProductCard: productCard,
      AdminProductCard: {
        allOf: [
          { $ref: "#/components/schemas/ProductCard" },
          {
            type: "object",
            required: ["status"],
            properties: {
              status: { type: "string", enum: ["DRAFT", "PUBLISHED"] },
            },
          },
        ],
      },
      ProductDetail: {
        allOf: [
          { $ref: "#/components/schemas/ProductCard" },
          {
            type: "object",
            properties: {
              description: { type: "string" },
              status: {
                type: "string",
                enum: ["DRAFT", "PUBLISHED"],
              },
              tags: { type: "array", items: { type: "string" } },
              fabric: { type: "string" },
              careInstructions: { type: "string" },
              deliveryInfo: { type: "string" },
              returnPolicy: { type: "string" },
              displayOrder: { type: "integer" },
              ratingAverage: { type: "number", example: 4.8 },
              reviewCount: { type: "integer", example: 8 },
              related: {
                type: "array",
                items: { $ref: "#/components/schemas/ProductCard" },
              },
            },
          },
        ],
      },
      AdminProduct: adminProduct,
      Hero: {
        type: "object",
        required: [
          "image",
          "eyebrow",
          "title",
          "subtitle",
          "ctaLabel",
          "ctaHref",
        ],
        properties: {
          image: { type: "string", format: "uri" },
          eyebrow: { type: "string", example: "New Arrivals" },
          title: { type: "string", example: "RIWAAZ, WORN FORWARD" },
          subtitle: { type: "string", example: "Explore the Collection" },
          ctaLabel: { type: "string", example: "Explore the Collection" },
          ctaHref: { type: "string", example: "/products" },
        },
      },
      HomeSection: {
        type: "object",
        required: [
          "title",
          "slug",
          "limit",
          "displayOrder",
          "isActive",
          "showShopAll",
          "products",
        ],
        properties: {
          title: { type: "string", example: "New Arrivals" },
          slug: { type: "string", example: "new-arrivals" },
          limit: { type: "integer", example: 6 },
          displayOrder: { type: "integer", example: 1 },
          isActive: { type: "boolean", example: true },
          showShopAll: { type: "boolean", example: true },
          products: {
            type: "array",
            items: { $ref: "#/components/schemas/ProductCard" },
          },
        },
      },
      Homepage: {
        type: "object",
        required: ["hero", "sections"],
        properties: {
          hero: { $ref: "#/components/schemas/Hero" },
          sections: {
            type: "array",
            items: { $ref: "#/components/schemas/HomeSection" },
          },
        },
      },
      AdminHomepage: {
        type: "object",
        properties: {
          _id: { type: "string" },
          key: { type: "string", example: "homepage" },
          hero: { $ref: "#/components/schemas/Hero" },
          sections: {
            type: "array",
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                collection: {
                  type: "string",
                  description: "Collection ObjectId",
                },
                limit: { type: "integer" },
                displayOrder: { type: "integer" },
                isActive: { type: "boolean" },
                showShopAll: { type: "boolean" },
              },
            },
          },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      SiteSettings: {
        type: "object",
        required: [
          "logoLight",
          "logoDark",
          "favicon",
          "email",
          "phones",
          "whatsapp",
          "messenger",
          "instagram",
          "facebook",
          "address",
          "footerBlurb",
          "seoTitle",
          "seoDescription",
          "copyright",
        ],
        properties: {
          logoLight: { type: "string", format: "uri" },
          logoDark: { type: "string", format: "uri" },
          favicon: { type: "string", format: "uri" },
          email: {
            type: "string",
            format: "email",
            example: "bdriwaaz@gmail.com",
          },
          phones: {
            type: "array",
            items: { type: "string" },
            example: ["+880 1632-631133"],
          },
          whatsapp: { type: "string", example: "+8801632631133" },
          messenger: {
            type: "string",
            format: "uri",
            example: "https://m.me/61585639251682",
          },
          instagram: {
            type: "string",
            format: "uri",
            example: "https://www.instagram.com/riwaaz_bd/",
          },
          facebook: { type: "string", format: "uri" },
          address: { type: "string", example: "Dhaka, Bangladesh" },
          footerBlurb: { type: "string" },
          seoTitle: { type: "string" },
          seoDescription: { type: "string" },
          copyright: { type: "string" },
        },
      },
      AdminSettings: {
        allOf: [
          { $ref: "#/components/schemas/SiteSettings" },
          {
            type: "object",
            properties: {
              _id: { type: "string" },
              key: { type: "string", example: "settings" },
              createdAt: { type: "string", format: "date-time" },
              updatedAt: { type: "string", format: "date-time" },
            },
          },
        ],
      },
      PublicReview: {
        type: "object",
        required: ["_id", "name", "rating", "comment", "createdAt"],
        properties: {
          _id: { type: "string" },
          name: { type: "string", example: "Tanvir" },
          rating: { type: "integer", minimum: 1, maximum: 5, example: 5 },
          comment: { type: "string" },
          createdAt: { type: "string", format: "date-time" },
        },
      },
      PublicReviewSummary: {
        type: "object",
        required: ["reviews", "ratingAverage", "reviewCount"],
        properties: {
          reviews: {
            type: "array",
            items: { $ref: "#/components/schemas/PublicReview" },
          },
          ratingAverage: { type: "number", example: 4.8 },
          reviewCount: { type: "integer", example: 8 },
        },
      },
      ReviewProductRef: reviewProductRef,
      AdminReview: adminReview,
      CreatedReview: {
        type: "object",
        required: [
          "_id",
          "product",
          "name",
          "rating",
          "comment",
          "isVisible",
          "createdAt",
        ],
        properties: {
          _id: { type: "string" },
          product: { type: "string" },
          name: { type: "string" },
          email: { type: "string", format: "email" },
          rating: { type: "integer", minimum: 1, maximum: 5 },
          comment: { type: "string" },
          isVisible: { type: "boolean", example: true },
          createdAt: { type: "string", format: "date-time" },
        },
      },
      CreateReviewInput: {
        type: "object",
        required: ["productId", "name", "rating", "comment"],
        properties: {
          productId: { type: "string", example: "665f1f77bcf86cd799439021" },
          name: { type: "string", minLength: 2, maxLength: 80 },
          email: {
            type: "string",
            format: "email",
            maxLength: 254,
            nullable: true,
          },
          rating: { type: "integer", minimum: 1, maximum: 5 },
          comment: { type: "string", minLength: 5, maxLength: 1000 },
        },
      },
      ReviewVisibilityInput: {
        type: "object",
        required: ["isVisible"],
        properties: {
          isVisible: { type: "boolean", example: false },
        },
      },
      RecentProduct: recentProduct,
      DashboardStats: {
        type: "object",
        required: [
          "products",
          "inStock",
          "outOfStock",
          "collections",
          "reviews",
          "recentProducts",
        ],
        properties: {
          products: { type: "integer", example: 24 },
          inStock: { type: "integer", example: 20 },
          outOfStock: { type: "integer", example: 4 },
          collections: { type: "integer", example: 3 },
          reviews: { type: "integer", example: 8 },
          recentProducts: {
            type: "array",
            items: { $ref: "#/components/schemas/RecentProduct" },
          },
        },
      },
      Health: {
        type: "object",
        required: ["success", "message", "data"],
        properties: {
          success: { type: "boolean" },
          message: { type: "string" },
          data: {
            type: "object",
            properties: {
              status: { type: "string", enum: ["ok", "degraded"] },
              database: {
                type: "string",
                enum: ["connected", "disconnected"],
              },
              uptime: { type: "number", example: 123.4 },
            },
          },
        },
      },
    },
  },
};
