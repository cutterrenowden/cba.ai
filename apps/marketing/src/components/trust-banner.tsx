import { DecisionSupportBanner } from "@cba/ui";

export function TrustBanner({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
        Decision support only — not automated hiring, candidate ranking, or legal
        advice.
      </p>
    );
  }

  return (
    <DecisionSupportBanner>
      Decision support only. This product helps teams compare staffing and
      automation options. It does not hire, reject, or rank candidates. Human
      review is required for employment-affecting outputs. Legal review is
      required before deployment.
    </DecisionSupportBanner>
  );
}
