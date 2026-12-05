/**
 * Test environment. Must be imported before any module that reads
 * `src/app/config/env.ts`. It never touches the real `DB_URL`; tests connect
 * only to the mongodb-memory-server instance created in `auth.test.ts`.
 */
process.env.NODE_ENV = "test";
process.env.PORT = "5099";
process.env.DB_URL = "mongodb://127.0.0.1:27017/riwaaz-auth-test";

process.env.JWT_ACCESS_SECRET = "test-access-secret-at-least-32-characters";
process.env.JWT_ACCESS_EXPIRES = "15m";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret-at-least-32-characters";
process.env.JWT_REFRESH_EXPIRES = "7d";
process.env.BCRYPT_SALT_ROUND = "10";

process.env.SUPER_ADMIN_NAME = "Seed Super Admin";
process.env.SUPER_ADMIN_USERNAME = "superadmin";
process.env.SUPER_ADMIN_PASSWORD = "SeedPass123!";

process.env.FRONTEND_URL = "http://localhost:3000";
process.env.CORS_ORIGINS = "http://localhost:3000";

process.env.CLOUDINARY_CLOUD_NAME = "test-cloud";
process.env.CLOUDINARY_API_KEY = "test-key";
process.env.CLOUDINARY_API_SECRET = "test-secret";
process.env.CLOUDINARY_FOLDER = "riwaaz-test";
