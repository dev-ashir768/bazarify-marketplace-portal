import { AxiosError } from "axios";

/** One field problem from a 422 response. `field` is a dotted path ("customer.phone"). */
export type FieldError = { field: string | null; location: string | null; message: string };

/** Every backend error: {"error": {code, message, request_id, fields?}}. */
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public requestId: string | null = null,
    public fields: FieldError[] = [],
    public retryAfter: number | null = null,
  ) {
    super(message);
    this.name = "ApiError";
  }

  /** Message for a toast, with the reference to quote when reporting a problem. */
  get display(): string {
    return this.status >= 500 && this.requestId ? `${this.message} (Ref: ${this.requestId.slice(0, 8)})` : this.message;
  }
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (error instanceof AxiosError) {
    const status = error.response?.status ?? 0;
    const body = error.response?.data as { error?: Partial<ApiError> & { request_id?: string; fields?: FieldError[] } } | undefined;
    const e = body?.error;
    const retry = Number(error.response?.headers?.["retry-after"]);
    if (e?.code) {
      return new ApiError(status, e.code, e.message ?? "Something went wrong", e.request_id ?? null, e.fields ?? [], Number.isFinite(retry) ? retry : null);
    }
    if (!error.response) return new ApiError(0, "network_error", "Can't reach the server. Check your connection.");
    return new ApiError(status, "error", "Something went wrong. Please try again.");
  }
  return new ApiError(0, "error", error instanceof Error ? error.message : "Something went wrong");
}
