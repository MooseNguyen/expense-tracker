import { z } from "zod";

export type FieldErrors = Record<string, string[] | undefined>;

export type ActionState =
  | { status: "idle" }
  | { status: "success"; message: string }
  | { status: "error"; message: string; fieldErrors?: FieldErrors };

export const idleState: ActionState = { status: "idle" };

export const GENERIC_ERROR = "Đã có lỗi xảy ra. Vui lòng thử lại.";

export function validationError(error: z.ZodError): ActionState {
  return {
    status: "error",
    message: "Vui lòng kiểm tra lại thông tin.",
    fieldErrors: z.flattenError(error).fieldErrors,
  };
}

/** Logs the real cause server-side and returns a safe, generic message. */
export function serverError(
  operation: string,
  error: { code?: string; message: string },
  message = GENERIC_ERROR,
): ActionState {
  console.error(`action: ${operation} failed`, error.code ?? "", error.message);
  return { status: "error", message };
}
