/**
 * Application error taxonomy shared by internal tools. Business logic throws
 * these; adapters (HTTP, UI) translate them into status codes and messages.
 */
export type AppErrorCode =
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "VALIDATION"
  | "INVALID_TRANSITION"
  | "CONFLICT"
  | "UNAVAILABLE";

export class AppError extends Error {
  constructor(
    readonly code: AppErrorCode,
    message: string,
    readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const unauthenticated = (message = "Sign in to continue.") =>
  new AppError("UNAUTHENTICATED", message);
export const forbidden = (message: string) => new AppError("FORBIDDEN", message);
export const notFound = (message: string) => new AppError("NOT_FOUND", message);
export const validation = (message: string, details?: Record<string, unknown>) =>
  new AppError("VALIDATION", message, details);
export const invalidTransition = (message: string) =>
  new AppError("INVALID_TRANSITION", message);
export const conflict = (message: string) => new AppError("CONFLICT", message);
export const unavailable = (message: string) => new AppError("UNAVAILABLE", message);

export const isAppError = (e: unknown): e is AppError => e instanceof AppError;
