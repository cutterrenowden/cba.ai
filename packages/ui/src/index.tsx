import type { CSSProperties, ReactNode } from "react";

const bannerStyle: CSSProperties = {
  border: "1px solid #f59e0b",
  background: "#fffbeb",
  color: "#92400e",
  padding: "0.75rem 1rem",
  borderRadius: "0.5rem",
  marginBottom: "1rem",
  fontWeight: 600,
};

export function DecisionSupportBanner({
  children,
}: {
  children?: ReactNode;
}) {
  return (
    <div role="note" style={bannerStyle}>
      {children ??
        "Decision support only. This system does not make final hiring, compensation, or employment decisions. Human review is required for employment-affecting uses."}
    </div>
  );
}

export function ConfidenceBadge({ value }: { value: number }) {
  const label =
    value >= 0.85
      ? "Strong"
      : value >= 0.7
        ? "Moderate"
        : value >= 0.5
          ? "Low"
          : "Insufficient";
  return (
    <span
      style={{
        display: "inline-flex",
        gap: "0.35rem",
        alignItems: "center",
        padding: "0.2rem 0.55rem",
        borderRadius: "999px",
        background: value >= 0.7 ? "#ecfdf5" : "#fef2f2",
        color: value >= 0.7 ? "#065f46" : "#991b1b",
        fontSize: "0.875rem",
      }}
    >
      Confidence {value.toFixed(2)} ({label})
    </span>
  );
}

export function ReviewStatusChip({ status }: { status: string }) {
  return (
    <span
      style={{
        display: "inline-block",
        padding: "0.2rem 0.55rem",
        borderRadius: "999px",
        background: "#eff6ff",
        color: "#1e3a8a",
        fontSize: "0.875rem",
        textTransform: "capitalize",
      }}
    >
      Review: {status.replaceAll("_", " ")}
    </span>
  );
}

export function WarningList({ warnings }: { warnings: string[] }) {
  if (!warnings.length) return null;
  return (
    <ul
      style={{
        margin: "0.5rem 0",
        padding: "0.75rem 1rem 0.75rem 1.5rem",
        background: "#fef2f2",
        border: "1px solid #fecaca",
        borderRadius: "0.5rem",
        color: "#7f1d1d",
      }}
    >
      {warnings.map((w) => (
        <li key={w}>{w}</li>
      ))}
    </ul>
  );
}

export function Panel({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      style={{
        border: "1px solid #e5e7eb",
        borderRadius: "0.75rem",
        padding: "1rem",
        background: "white",
        marginBottom: "1rem",
      }}
    >
      <h2 style={{ marginTop: 0, fontSize: "1.1rem" }}>{title}</h2>
      {children}
    </section>
  );
}
