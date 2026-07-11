export function TrustBanner({ compact = false }: { compact?: boolean }) {
  const text =
    "Decision support only. This product helps teams compare staffing and automation options. It does not hire, reject, or rank candidates. Human review is required for employment-affecting outputs. Legal review is required before deployment.";

  if (compact) {
    return (
      <p
        role="note"
        className="border border-gold/40 bg-black px-3 py-2 font-sans text-body-sm text-on-surface-variant"
      >
        Decision support only — not automated hiring, candidate ranking, or legal
        advice.
      </p>
    );
  }

  return (
    <div
      role="note"
      className="border border-gold/40 bg-black px-4 py-3 font-sans text-body-sm text-on-surface-variant"
    >
      {text}
    </div>
  );
}
