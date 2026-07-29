import { type ComponentPropsWithoutRef, type CSSProperties } from "react";

import { cn } from "@/lib/utils";

export interface AnimatedGradientTextProps
  extends ComponentPropsWithoutRef<"span"> {
  speed?: number;
  colorFrom?: string;
  colorTo?: string;
}

export function AnimatedGradientText({
  children,
  className,
  speed = 1,
  colorFrom = "#ffaa40",
  colorTo = "#9c40ff",
  style,
  ...props
}: AnimatedGradientTextProps) {
  return (
    <span
      style={
        {
          backgroundImage: `linear-gradient(90deg, ${colorTo} 0%, ${colorFrom} 25%, ${colorFrom} 75%, ${colorTo} 100%)`,
          backgroundSize: "200% 100%",
          WebkitBackgroundClip: "text",
          backgroundClip: "text",
          animation: `gradient ${8 / speed}s linear infinite`,
          color: "transparent",
          "--color-from": colorFrom,
          "--color-to": colorTo,
          ...style,
        } as CSSProperties
      }
      className={cn("animated-gradient-text inline", className)}
      {...props}
    >
      {children}
    </span>
  );
}
