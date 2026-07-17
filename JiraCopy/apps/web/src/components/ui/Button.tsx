import type { ButtonHTMLAttributes } from "react";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "destructive";
  isLoading?: boolean;
}

export function Button({
  variant = "primary",
  isLoading = false,
  disabled,
  className,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      className={["btn", `btn--${variant}`, className].filter(Boolean).join(" ")}
      disabled={disabled || isLoading}
      {...rest}
    >
      {isLoading ? "…" : children}
    </button>
  );
}
