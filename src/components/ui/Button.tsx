import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "./cn";
import { Spinner } from "./Spinner";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "approve" | "reject" | "escalate";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-navy-800 text-white hover:bg-navy-700 disabled:bg-navy-300 dark:bg-navy-600 dark:hover:bg-navy-500 dark:disabled:bg-navy-800 dark:disabled:text-slate-500",
  secondary: "bg-white text-navy-800 border border-slate-300 hover:bg-slate-50 disabled:text-slate-400 dark:border-navy-600 dark:bg-navy-900 dark:text-slate-100 dark:hover:bg-navy-800 dark:disabled:text-slate-500",
  ghost: "text-navy-700 hover:bg-navy-50 disabled:text-slate-400 dark:text-navy-100 dark:hover:bg-navy-800",
  approve: "bg-teal-600 text-white hover:bg-teal-700 disabled:bg-teal-300 dark:bg-teal-500 dark:text-navy-950 dark:hover:bg-teal-400 dark:disabled:bg-teal-900 dark:disabled:text-teal-300",
  reject: "bg-red-700 text-white hover:bg-red-800 disabled:bg-red-300 dark:bg-red-600 dark:hover:bg-red-500 dark:disabled:bg-red-950 dark:disabled:text-red-300",
  escalate: "bg-amber-500 text-navy-950 hover:bg-amber-400 disabled:bg-amber-200 dark:disabled:bg-amber-900 dark:disabled:text-amber-300",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: "sm" | "md";
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", loading, disabled, className, children, type = "button", ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors disabled:cursor-not-allowed",
        size === "sm" ? "h-8 px-3 text-sm" : "h-10 px-4 text-sm",
        VARIANTS[variant],
        className,
      )}
      {...rest}
    >
      {loading && <Spinner className="h-4 w-4" />}
      {children}
    </button>
  );
});
