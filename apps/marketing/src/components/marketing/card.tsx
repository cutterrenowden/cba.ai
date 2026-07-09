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
      className={`border border-outline-variant bg-black p-stack-md ${className}`}
    >
      {children}
    </div>
  );
}
