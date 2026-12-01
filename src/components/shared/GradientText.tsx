"use client";

import React, { ElementType } from "react";

export interface GradientTextProps {
  as?: ElementType;
  children?: React.ReactNode;
  className?: string;
  variant?: "brand" | "blue" | "dark" | "white";
  dangerouslySetInnerHTML?: { __html: string };
  [key: string]: any;
}

const VARIANTS: Record<string, string> = {
  brand: "bg-gradient-to-r from-[#1E5A78] via-[#45a4cc] to-[#1E5A78] bg-[length:200%_auto] animate-shimmer bg-clip-text text-transparent",
  blue: "bg-gradient-to-r from-[#205e78] via-[#45a4cc] to-[#205e78] bg-[length:200%_auto] animate-shimmer bg-clip-text text-transparent",
  dark: "bg-gradient-to-r from-[#080808] via-[#205e78] via-[#267298] via-[#205e78] to-[#080808] bg-[length:200%_auto] animate-shimmer bg-clip-text text-transparent",
  white: "bg-gradient-to-r from-white via-[#3e7286] to-white bg-[length:200%_auto] animate-shimmer bg-clip-text text-transparent",
};

export default function GradientText({
  as: Component = "span",
  children,
  className = "",
  variant = "brand",
  dangerouslySetInnerHTML,
  ...rest
}: GradientTextProps) {
  const gradientClass = VARIANTS[variant] || VARIANTS.brand;
  const combinedClassName = `${gradientClass} inline-block ${className}`.trim();

  if (dangerouslySetInnerHTML) {
    return (
      <Component
        className={combinedClassName}
        dangerouslySetInnerHTML={dangerouslySetInnerHTML}
        {...rest}
      />
    );
  }

  return (
    <Component className={combinedClassName} {...rest}>
      {children}
    </Component>
  );
}

export { GradientText as GradientTitle };
