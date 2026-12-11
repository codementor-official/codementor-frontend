import { AnchorHTMLAttributes, ButtonHTMLAttributes } from "react";
import Link from "next/link";

type Variant = "primary" | "outline" | "ghost";
type Size = "sm" | "md";

const variantClasses: Record<Variant, string> = {
  primary: "bg-primary-fixed text-on-ink-fixed hover:opacity-90 active:opacity-80",
  outline: "border border-border bg-surface text-navy hover:bg-bg active:bg-border-soft",
  ghost: "text-navy hover:bg-bg active:bg-border-soft",
};

const sizeClasses: Record<Size, string> = {
  // Icons follow the button, not the call site; an explicit `size-*` on the icon still wins.
  sm: "px-3 py-1.5 text-xs [&_svg:not([class*='size-'])]:size-3.5",
  md: "px-4 py-2.5 text-sm [&_svg:not([class*='size-'])]:size-4",
};

function buttonClasses(variant: Variant, size: Size, className: string) {
  // Press is a 2% scale-in that releases on the same curve: feedback, not a hover lift.
  return `inline-flex items-center justify-center gap-2 rounded-md font-semibold [&_svg]:shrink-0 transition-[color,background-color,border-color,opacity,transform] duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 ${variantClasses[variant]} ${sizeClasses[size]} ${className}`;
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  href?: undefined;
}

export interface ButtonLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  variant?: Variant;
  size?: Size;
  href: string;
}

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  href,
  ...props
}: ButtonProps | ButtonLinkProps) {
  if (href) {
    return (
      <Link
        href={href}
        className={buttonClasses(variant, size, className)}
        {...(props as AnchorHTMLAttributes<HTMLAnchorElement>)}
      />
    );
  }
  const buttonProps = props as ButtonHTMLAttributes<HTMLButtonElement>;
  return (
    <button
      className={buttonClasses(variant, size, className)}
      aria-disabled={buttonProps.disabled || undefined}
      {...buttonProps}
    />
  );
}
