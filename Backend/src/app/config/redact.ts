/**
 * Log-safe redaction for startup/error output. Database URIs can carry
 * credentials; strips the userinfo segment before anything reaches the console.
 *
 * This is intentionally tiny and dependency-free. It is not a general-purpose
 * secret scanner — it only covers the values this service actually logs.
 */
const MONGO_USERINFO = /(mongodb(?:\+srv)?:\/\/)[^@\s]+@/gi;

export const redactSecrets = (value: unknown): unknown => {
  if (typeof value === "string") {
    return value.replace(MONGO_USERINFO, "$1[redacted]@");
  }

  if (value instanceof Error) {
    const message = value.message.replace(MONGO_USERINFO, "$1[redacted]@");
    const redacted = new Error(message);
    redacted.name = value.name;
    if (value.stack) {
      redacted.stack = value.stack.replace(MONGO_USERINFO, "$1[redacted]@");
    }
    return redacted;
  }

  return value;
};
