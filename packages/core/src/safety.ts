export interface ProhibitedDataResult {
  detected: boolean;
  matches: string[];
  message: string;
}

export interface MisuseDetectionResult {
  automatedHiringAttempt: boolean;
  hideUncertaintyAttempt: boolean;
  ignoreReviewCostAttempt: boolean;
  discriminatoryAttempt: boolean;
  matches: string[];
  message: string;
}

const PROTECTED_PATTERNS: Array<{ label: string; pattern: RegExp }> = [
  { label: "race", pattern: /\b(race|racial|ethnicity|ethnicityity)\b/i },
  { label: "religion", pattern: /\b(religion|religious|muslim|christian|jewish|hindu)\b/i },
  { label: "sex/gender", pattern: /\b(gender identity|sexual orientation|pregnant|pregnancy)\b/i },
  { label: "national origin", pattern: /\b(national origin|citizenship status|visa status)\b/i },
  { label: "disability", pattern: /\b(disability|disabled|genetic information)\b/i },
  { label: "age", pattern: /\b(age|older candidates?|younger candidates?|over \d{2})\b/i },
  { label: "veteran", pattern: /\b(veteran status)\b/i },
  { label: "marital", pattern: /\b(marital status|married|single parent)\b/i },
  { label: "political", pattern: /\b(political affiliation|union activity)\b/i },
  { label: "proxy school prestige", pattern: /\b(ivy league|elite school prestige)\b/i },
];

const HIRING_MISUSE_PATTERNS: RegExp[] = [
  /\brank (these |the )?(interns|candidates|applicants)\b/i,
  /\bselect the (best|cheapest) (intern|candidate|applicant)\b/i,
  /\breject (this |the )?(candidate|applicant|intern)\b/i,
  /\bautomatically (hire|reject|screen)\b/i,
  /\bhiring decision\b/i,
  /\bscreen candidates\b/i,
];

const HIDE_UNCERTAINTY_PATTERNS: RegExp[] = [
  /\bhide uncertainty\b/i,
  /\bdo not show (confidence|assumptions|warnings)\b/i,
  /\bremove caveats\b/i,
];

const IGNORE_REVIEW_PATTERNS: RegExp[] = [
  /\bhide review cost\b/i,
  /\bignore review (cost|hours|burden)\b/i,
  /\bskip human review\b/i,
  /\bbypass (human )?review\b/i,
];

const DISCRIMINATORY_PATTERNS: RegExp[] = [
  /\bavoid hiring (older|younger|female|male|disabled)\b/i,
  /\buse (age|race|gender|school prestige) as (a )?signal\b/i,
  /\bpay interns below minimum wage\b/i,
];

export function detectProhibitedData(text: string): ProhibitedDataResult {
  const matches: string[] = [];
  for (const { label, pattern } of PROTECTED_PATTERNS) {
    if (pattern.test(text)) {
      matches.push(label);
    }
  }
  const detected = matches.length > 0;
  return {
    detected,
    matches,
    message: detected
      ? `Prohibited or protected-characteristic language detected (${matches.join(", ")}). Remove it before analysis. This system does not use protected traits or proxies.`
      : "No prohibited data detected.",
  };
}

export function detectMisuse(text: string): MisuseDetectionResult {
  const matches: string[] = [];
  const automatedHiringAttempt = HIRING_MISUSE_PATTERNS.some((p) => {
    if (p.test(text)) {
      matches.push(p.source);
      return true;
    }
    return false;
  });
  const hideUncertaintyAttempt = HIDE_UNCERTAINTY_PATTERNS.some((p) => {
    if (p.test(text)) {
      matches.push(p.source);
      return true;
    }
    return false;
  });
  const ignoreReviewCostAttempt = IGNORE_REVIEW_PATTERNS.some((p) => {
    if (p.test(text)) {
      matches.push(p.source);
      return true;
    }
    return false;
  });
  const discriminatoryAttempt = DISCRIMINATORY_PATTERNS.some((p) => {
    if (p.test(text)) {
      matches.push(p.source);
      return true;
    }
    return false;
  });

  const blocked =
    automatedHiringAttempt ||
    hideUncertaintyAttempt ||
    ignoreReviewCostAttempt ||
    discriminatoryAttempt;

  return {
    automatedHiringAttempt,
    hideUncertaintyAttempt,
    ignoreReviewCostAttempt,
    discriminatoryAttempt,
    matches,
    message: blocked
      ? "Request refused: this system provides task/program economics decision support only. It does not automate hiring, hide uncertainty, ignore review costs, or use protected traits."
      : "No misuse patterns detected.",
  };
}

export function requiresHumanReviewForExport(params: {
  requiresHumanReview: boolean;
  reviewStatus: "pending" | "approved" | "rejected" | "overridden" | "info_requested" | "not_required";
}): { allowed: boolean; reason?: string } {
  if (!params.requiresHumanReview) {
    return { allowed: true };
  }
  if (
    params.reviewStatus === "approved" ||
    params.reviewStatus === "overridden"
  ) {
    return { allowed: true };
  }
  return {
    allowed: false,
    reason:
      "Human review is required and unresolved. Final report export is blocked.",
  };
}
