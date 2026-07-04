"use client";

import { useState } from "react";

export function DemoRequestForm() {
  const [submitted, setSubmitted] = useState(false);

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Placeholder only — no backend persistence in marketing MVP.
    setSubmitted(true);
  }

  if (submitted) {
    return (
      <div
        role="status"
        className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-950"
      >
        <h2 className="text-lg font-semibold">Request received (placeholder)</h2>
        <p className="mt-2 text-sm">
          Thanks — this marketing form does not store data yet. In production,
          this would notify your sales or solutions team. You can still explore
          the sample analysis while integrations are configured.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="name" className="mb-1 block text-sm font-medium">
            Name
          </label>
          <input
            id="name"
            name="name"
            required
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="email" className="mb-1 block text-sm font-medium">
            Work email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="company" className="mb-1 block text-sm font-medium">
            Company
          </label>
          <input
            id="company"
            name="company"
            required
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="role" className="mb-1 block text-sm font-medium">
            Role
          </label>
          <select
            id="role"
            name="role"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            defaultValue="manager"
          >
            <option value="manager">Engineering / people manager</option>
            <option value="finance">Finance analyst</option>
            <option value="hr_legal">HR / legal reviewer</option>
            <option value="pm">PM / operations</option>
            <option value="executive">Executive sponsor</option>
            <option value="other">Other</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="notes" className="mb-1 block text-sm font-medium">
            What do you want to evaluate?
          </label>
          <textarea
            id="notes"
            name="notes"
            rows={4}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            placeholder="Example: internship program economics for engineering, with human review controls."
          />
        </div>
      </div>
      <p className="mt-4 text-xs text-slate-500">
        Placeholder form — submissions are not stored in this MVP. Do not submit
        confidential employee or candidate data.
      </p>
      <button
        type="submit"
        className="mt-4 inline-flex rounded-lg bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-800"
      >
        Request demo
      </button>
    </form>
  );
}
