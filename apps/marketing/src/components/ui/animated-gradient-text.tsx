"use client";

import {
  useEffect,
  useRef,
  type ComponentPropsWithoutRef,
  type CSSProperties,
} from "react";

import { cn } from "@/lib/utils";

export interface AnimatedGradientTextProps
  extends ComponentPropsWithoutRef<"span"> {
  speed?: number;
  colorFrom?: string;
  colorTo?: string;
}

/**
 * Gradient text with the same motion gating as the hero canvas: the
 * animation pauses while the element is offscreen, `prefers-reduced-motion:
 * reduce` disables it entirely, and the hero pause control halts it via the
 * `[data-hero-motion="paused"]` rule (both rules live in globals.css).
 */
export function AnimatedGradientText({
  children,
  className,
  speed = 1,
  colorFrom = "#ffaa40",
  colorTo = "#9c40ff",
  style,
  ...props
}: AnimatedGradientTextProps) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      element.style.animationPlayState = entry.isIntersecting
        ? "running"
        : "paused";
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <span
      ref={ref}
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
