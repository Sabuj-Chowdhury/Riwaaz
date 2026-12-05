import type { Request, Response } from "express";
import mongoose from "mongoose";
import app from "../app";
import { env } from "./config/env";
import { ensureSuperAdminUser } from "./modules/user/user.service";

/**
 * Vercel serverless entry. `src/server.ts` owns the long-running Render
 * process; this module reuses the Express app without calling `listen`.
 *
 * Mongo connects once per cold start. The promise is cached so concurrent
 * requests on the same instance share one connection, and it is reset when the
 * driver reports a disconnect.
 */
let ready: Promise<void> | null = null;

mongoose.connection.on("disconnected", () => {
  ready = null;
});

async function bootstrap(): Promise<void> {
  if (mongoose.connection.readyState === 1) return;

  await mongoose.connect(env.DB_URL, { maxPoolSize: 5 });

  try {
    await ensureSuperAdminUser();
  } catch (error) {
    // Two cold starts can race to create the first admin; the unique username
    // index makes one of them fail with E11000, which is safe to ignore.
    if ((error as { code?: number }).code !== 11000) throw error;
  }
}

export default async function handler(req: Request, res: Response) {
  // A frozen serverless instance can wake up with a closed Mongoose
  // connection while the cached promise is still resolved. Reconnect before
  // serving so `/health` and data requests do not see a stale state.
  if (mongoose.connection.readyState === 0) {
    ready = bootstrap().catch((error) => {
      ready = null;
      throw error;
    });
  }

  if (!ready) {
    ready = bootstrap().catch((error) => {
      ready = null;
      throw error;
    });
  }

  await ready;
  return app(req, res);
}
