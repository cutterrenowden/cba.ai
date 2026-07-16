import type { ComponentPropsWithoutRef } from "react";

type IconProps = ComponentPropsWithoutRef<"svg">;

function IconBase({ children, ...props }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={24}
      height={24}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="square"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export function ArrowOutwardIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M7 17 17 7" />
      <path d="M9 7h8v8" />
    </IconBase>
  );
}

export function ChartThresholdIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M5 20v-8" />
      <path d="M12 20V6" />
      <path d="M19 20v-5" />
      <path d="M3 9h18" strokeDasharray="2 3" />
    </IconBase>
  );
}

export function ApiIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="m8 8-4 4 4 4" />
      <path d="m16 8 4 4-4 4" />
      <path d="M13.5 5.5 10.5 18.5" />
    </IconBase>
  );
}
