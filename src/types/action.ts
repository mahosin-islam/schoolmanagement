export type ActionErrorCode =
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "VALIDATION_ERROR"
  | "CONFLICT"
  | "NOT_FOUND"
  | "INTERNAL_ERROR";

export type ActionResult<T = void> =
  | { success: true; data: T; message?: string }
  | {
      success: false;
      error: string;
      code?: ActionErrorCode;
      fieldErrors?: Record<string, string>;
    };
