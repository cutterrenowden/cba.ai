/**
 * Shared black/gold UI primitives for /planning/** + /account. Deliberately
 * does not re-export or depend on @cba/ui - see apps/client/STYLE.md.
 */

export { Banner, WarningList, ErrorBanner } from "./banner";
export type { PlanningApiError } from "./banner";

export {
  AnalysisLifecycleChip,
  ConfidenceBadge,
  ReviewStatusChip,
  ProvenanceChip,
  PricingFreshnessBadge,
} from "./badges";

export {
  Button,
  ButtonLink,
  Input,
  Textarea,
  Select,
  Checkbox,
  RadioGroup,
  Label,
  FieldError,
  fieldErrorId,
  FormField,
} from "./form";

export { PlanningPageHeader } from "./layout";

export { Panel, StatCard, EmptyState, PermissionDenied } from "./panel";

export { ProgressBar, TripletBar } from "./progress";

export { Spinner } from "./spinner";

export { DataTable } from "./table";
export type { DataTableColumn } from "./table";
