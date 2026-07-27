import Link from "next/link";

import {
  StatusScreen,
  statusPrimaryAction,
  statusSecondaryAction,
} from "@/components/status-screen";

export default function NotFound() {
  return (
    <StatusScreen
      eyebrow="Page not found"
      title="We couldn't find that page"
      description="The link may be out of date, or the analysis it pointed to may have been removed."
    >
      <Link className={statusPrimaryAction} href="/dashboard">
        Go to dashboard
      </Link>
      <Link className={statusSecondaryAction} href="/planning/analyses">
        View analyses
      </Link>
    </StatusScreen>
  );
}
