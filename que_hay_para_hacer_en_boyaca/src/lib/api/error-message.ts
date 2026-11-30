export function getServerErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message.trim()) {
    return parseSerializedMessage(error.message) ?? error.message;
  }

  if (typeof error === "string" && error.trim()) {
    return parseSerializedMessage(error) ?? error;
  }

  if (typeof error === "object" && error !== null) {
    const candidate = error as { message?: unknown; data?: unknown };

    if (typeof candidate.message === "string" && candidate.message.trim()) {
      return parseSerializedMessage(candidate.message) ?? candidate.message;
    }

    if (typeof candidate.data === "string" && candidate.data.trim()) {
      return parseSerializedMessage(candidate.data) ?? candidate.data;
    }
  }

  return fallback;
}

function parseSerializedMessage(value: string): string | null {
  try {
    const parsed: unknown = JSON.parse(value);

    if (typeof parsed === "string" && parsed.trim()) return parsed;

    if (typeof parsed === "object" && parsed !== null) {
      const record = parsed as {
        message?: unknown;
        issues?: unknown;
        fieldErrors?: unknown;
      };

      if (typeof record.message === "string" && record.message.trim()) {
        return record.message;
      }

      if (Array.isArray(record.issues)) {
        const messages = record.issues
          .map((issue) => {
            if (typeof issue === "string") return issue;
            if (typeof issue === "object" && issue !== null) {
              const message = (issue as { message?: unknown }).message;
              return typeof message === "string" ? message : null;
            }
            return null;
          })
          .filter((message): message is string => Boolean(message));

        if (messages.length > 0) return messages.join(". ");
      }

      if (record.fieldErrors && typeof record.fieldErrors === "object") {
        const messages = Object.values(record.fieldErrors as Record<string, unknown>)
          .flatMap((messages) => (Array.isArray(messages) ? messages : [messages]))
          .filter((message): message is string => typeof message === "string");

        if (messages.length > 0) return messages.join(". ");
      }
    }
  } catch {
    return null;
  }

  return null;
}
