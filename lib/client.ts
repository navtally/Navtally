export interface ApiErrorShape {
  error: string;
  fieldErrors?: Record<string, string>;
  details?: string[];
  preview?: number[];
}

export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors?: Record<string, string>;
  readonly details?: string[];
  readonly preview?: number[];

  constructor(status: number, payload: ApiErrorShape) {
    super(payload.error);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = payload.fieldErrors;
    this.details = payload.details;
    this.preview = payload.preview;
  }
}

export async function apiRequest<T>(
  url: string,
  init?: RequestInit,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch {
    throw new ApiError(0, {
      error: "Cannot reach the local journal server. Is the app still running?",
    });
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const record =
      payload && typeof payload === "object"
        ? (payload as Record<string, unknown>)
        : {};
    throw new ApiError(response.status, {
      error:
        typeof record.error === "string"
          ? record.error
          : "The request could not be completed.",
      fieldErrors:
        record.fieldErrors && typeof record.fieldErrors === "object"
          ? (record.fieldErrors as Record<string, string>)
          : undefined,
      preview: Array.isArray(record.preview) &&
        record.preview.every((index) => Number.isSafeInteger(index) && index >= 0)
        ? record.preview : undefined,
      details: Array.isArray(record.details)
        ? record.details.filter((item): item is string => typeof item === "string")
        : undefined,
    });
  }

  return payload as T;
}
