import type { Server } from "node:http";
import mongoose from "mongoose";
import app from "./app";
import { env } from "./app/config/env";
import { redactSecrets } from "./app/config/redact";
import { ensureSuperAdminUser } from "./app/modules/user/user.service";

let server: Server | undefined;

const start = async () => {
  await mongoose.connect(env.DB_URL);
  console.log(`MongoDB connected: ${mongoose.connection.name}`);

  await ensureSuperAdminUser();

  server = app.listen(env.PORT, () => {
    console.log(`Riwaaz API listening on http://localhost:${env.PORT}`);
  });
};

const shutdown = async (reason: string, code = 0) => {
  console.log(`${reason}. Shutting down...`);
  if (!server) {
    await mongoose.disconnect().catch(() => undefined);
    process.exit(code);
  }

  server.close(async () => {
    await mongoose.disconnect().catch(() => undefined);
    process.exit(code);
  });
};

start().catch((error) => {
  console.error("Failed to start Riwaaz API", redactSecrets(error));
  process.exit(1);
});

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));

process.on("unhandledRejection", (error) => {
  console.error("Unhandled rejection", redactSecrets(error));
  void shutdown("Unhandled rejection", 1);
});

process.on("uncaughtException", (error) => {
  console.error("Uncaught exception", redactSecrets(error));
  void shutdown("Uncaught exception", 1);
});
