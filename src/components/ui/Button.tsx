"use client";

import { formatRichText } from "@/lib/text/richText";

import React, { forwardRef } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";

export type ButtonVariant =
  | "outline-brand"  // Signature brand outline with dark/brand text
  | "outline-dark"   // Dark/black outline for light backgrounds
  | "outline-light"  // White outline for dark backgrounds
  | "solid-brand"    // Solid #1E5A78 brand fill
  | "solid-dark"     // Solid black fill
  | "solid-light"    // Solid white fill
  | "glass"          // Glassmorphism frosted pill
  | "ghost"          // Borderless hoverable
  | "custom";        // Raw/custom style overrides

export type ButtonSize = "sm" | "md" | "lg" | "pill" | "auto";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  href?: string;
  target?: string;
  rel?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  label?: string;
  html?: string;
  showArrow?: boolean;
  arrowIcon?: React.ReactNode;
  icon?: React.ReactNode;
  iconPosition?: "left" | "right";
  loading?: boolean;
  fullWidth?: boolean;
  className?: string;
  children?: React.ReactNode;
}

/**
 * Signature Arrow SVG matching the exact design system
 */
export function DefaultArrowIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 14 14"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`w-[11.5px] h-[11.5px] sm:w-[12px] sm:h-[12px] flex-shrink-0 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${className}`}
      aria-hidden="true"
    >
      <path
        d="M0.630859 12.4609L12.1992 0.892578M2.94453 0.892578L12.1992 0.892578V10.1472"
        stroke="currentColor"
        strokeWidth="1.78691"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const variantStyles: Record<ButtonVariant, string> = {
  "outline-brand":
    "border-[0.8px] sm:border-[1px] border-[#1E5A78] text-[#000000] bg-transparent hover:bg-[#1E5A78]/10 hover:border-[#267298] hover:text-[#1E5A78]",
  "outline-dark":
    "border-[0.8px] sm:border-[1px] border-black text-black bg-transparent hover:bg-black/5 hover:border-black/90",
  "outline-light":
    "border-[0.8px] sm:border-[1px] border-white/80 text-white bg-transparent hover:bg-white/10 hover:border-white backdrop-blur-[2px]",
  "solid-brand":
    "border border-transparent bg-[#1E5A78] text-white hover:bg-[#267298] shadow-md",
  "solid-dark":
    "border border-transparent bg-black text-white hover:bg-neutral-800 shadow-md",
  "solid-light":
    "border border-transparent bg-white text-black hover:bg-gray-100 shadow-md",
  glass:
    "border border-white/20 bg-white/10 text-white hover:bg-white/20 backdrop-blur-md shadow-sm",
  ghost:
    "border border-transparent text-current bg-transparent hover:bg-current/10",
  custom: "",
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "h-[38px] sm:h-[42px] px-4 sm:px-5 text-[13.5px] sm:text-[14px] rounded-[11px] gap-2",
  md: "h-[46px] sm:h-[50px] px-5 sm:px-7 text-[14.5px] sm:text-[16px] rounded-[14.42px] gap-2.5",
  lg: "h-[52px] sm:h-[56px] px-7 sm:px-9 text-[15.5px] sm:text-[17px] rounded-[16px] gap-3",
  pill: "h-[46px] sm:h-[50px] px-6 sm:px-8 text-[14.5px] sm:text-[16px] rounded-full gap-2.5",
  auto: "py-2.5 sm:py-3 px-5 sm:px-6 text-[14px] sm:text-[15px] rounded-[14px] gap-2",
};

export const Button = forwardRef<HTMLButtonElement | HTMLAnchorElement, ButtonProps>(
  (
    {
      href,
      target,
      rel,
      variant = "outline-brand",
      size = "md",
      label,
      html,
      showArrow = true,
      arrowIcon,
      icon,
      iconPosition = "right",
      loading = false,
      fullWidth = false,
      className = "",
      disabled = false,
      onClick,
      type = "button",
      children,
      ...restProps
    },
    ref
  ) => {
    const baseClasses =
      "group inline-flex items-center justify-center font-manrope font-semibold tracking-[-0.02em] leading-[1.22] cursor-pointer transition-all duration-300 active:scale-95 select-none text-center whitespace-nowrap disabled:opacity-50 disabled:pointer-events-none disabled:cursor-not-allowed";

    const computedClass = `${baseClasses} ${variantStyles[variant]} ${sizeStyles[size]} ${
      fullWidth ? "w-full" : ""
    } ${className}`.trim();

    const renderContent = () => (
      <>
        {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0 mr-1" />}

        {icon && iconPosition === "left" && !loading && (
          <span className="shrink-0 flex items-center">{icon}</span>
        )}

        {html ? (
          <span
            className="whitespace-nowrap inline-block"
            dangerouslySetInnerHTML={{ __html: formatRichText(html) }}
          />
        ) : label ? (
          <span className="whitespace-nowrap inline-block">{label}</span>
        ) : (
          children
        )}

        {icon && iconPosition === "right" && !loading && (
          <span className="shrink-0 flex items-center">{icon}</span>
        )}

        {showArrow && !icon && !loading && (
          <span className="shrink-0 flex items-center">
            {arrowIcon || <DefaultArrowIcon />}
          </span>
        )}
      </>
    );

    // Link rendering when href is provided
    if (href && !disabled) {
      const isExternal =
        href.startsWith("http://") ||
        href.startsWith("https://") ||
        href.startsWith("//") ||
        target === "_blank";

      const isAnchorOrSpecial =
        href.startsWith("#") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:");

      if (isExternal || isAnchorOrSpecial) {
        return (
          <a
            ref={ref as React.Ref<HTMLAnchorElement>}
            href={href}
            target={target || (isExternal ? "_blank" : undefined)}
            rel={rel || (isExternal ? "noopener noreferrer" : undefined)}
            className={computedClass}
            onClick={(e) => {
              if (href.startsWith("#") && href.length > 1) {
                const targetId = href.substring(1);
                const el = document.getElementById(targetId);
                if (el) {
                  e.preventDefault();
                  el.scrollIntoView({ behavior: "smooth" });
                }
              }
              if (onClick) {
                (onClick as any)(e);
              }
            }}
          >
            {renderContent()}
          </a>
        );
      }

      return (
        <Link
          ref={ref as React.Ref<HTMLAnchorElement>}
          href={href}
          className={computedClass}
          onClick={onClick as any}
        >
          {renderContent()}
        </Link>
      );
    }

    // Standard button element
    return (
      <button
        ref={ref as React.Ref<HTMLButtonElement>}
        type={type}
        disabled={disabled || loading}
        onClick={onClick}
        className={computedClass}
        {...restProps}
      >
        {renderContent()}
      </button>
    );
  }
);

Button.displayName = "Button";

export default Button;
