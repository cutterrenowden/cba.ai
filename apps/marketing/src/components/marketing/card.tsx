import type { ReactNode } from "react";

export function Card({
  children,
  className = "",
  id,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <div
      id={id}
      className={`border border-outline-variant bg-background p-stack-md ${className}`}
    >
      {children}
    </div>
  );
}
