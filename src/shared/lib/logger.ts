type LogContext = Record<string, string | number | boolean | null | undefined>;

function safeMessage(error: unknown) {
  if (!(error instanceof Error)) return undefined;

  return error.message
    .replace(/https?:\/\/[^\s]+/gi, "[redacted-url]")
    .replace(/(api[_-]?key|token|password|authorization)=?[^\s,;]+/gi, "$1=[redacted]")
    .slice(0, 500);
}

/** Emit machine-readable server logs without serializing secrets or provider payloads. */
export function logError(event: string, error: unknown, context: LogContext = {}) {
  console.error(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      level: "error",
      event,
      error: {
        name: error instanceof Error ? error.name : "UnknownError",
        message: safeMessage(error),
      },
      ...context,
    }),
  );
}
