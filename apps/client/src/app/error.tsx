"use client";

import Link from "next/link";

import {
  StatusScreen,
  statusPrimaryAction,
  statusSecondaryAction,
} from "@/components/status-screen";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <StatusScreen
      eyebrow="Something went wrong"
      title="This page couldn't be loaded"
      description="The problem was on our side. Trying again often resolves it. Your data has not been changed."
    >
      <button className={statusPrimaryAction} onClick={reset} type="button">
        Try again
      </button>
      <Link className={statusSecondaryAction} href="/dashboard">
        Go to dashboard
      </Link>
      {error.digest ? (
        <p className="mt-stack-sm w-full font-plan-sans text-xs text-on-surface-variant/70 sm:mt-0 sm:self-center">
          Reference <span className="font-mono">{error.digest}</span>
        </p>
      ) : null}
    </StatusScreen>
  );
}
