"use client";

import { useState } from "react";
import { Button } from "@/components/marketing/button";
import { Card } from "@/components/marketing/card";

export function DemoRequestForm() {
  const [submitted, setSubmitted] = useState(false);

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
  }

  if (submitted) {
    return (
      <Card>
        <div role="status">
          <h2 className="font-display text-headline-md text-on-surface">
            Request received
          </h2>
          <p className="mt-2 font-sans text-body-sm text-on-surface-variant">
            Thanks — we will follow up shortly. Meanwhile, you can explore the
            sample analysis.
          </p>
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <form onSubmit={onSubmit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="name" className="mb-1 block font-sans text-body-sm">
              Name
            </label>
            <input id="name" name="name" required className="input-field" />
          </div>
          <div>
            <label htmlFor="email" className="mb-1 block font-sans text-body-sm">
              Work email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              className="input-field"
            />
          </div>
          <div>
            <label
              htmlFor="company"
              className="mb-1 block font-sans text-body-sm"
            >
              Company
            </label>
            <input
              id="company"
              name="company"
              required
              className="input-field"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="role" className="mb-1 block font-sans text-body-sm">
              Role
            </label>
            <select
              id="role"
              name="role"
              className="input-field"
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
            <label htmlFor="notes" className="mb-1 block font-sans text-body-sm">
              What do you want to evaluate?
            </label>
            <textarea
              id="notes"
              name="notes"
              rows={4}
              className="input-field"
              placeholder="Example: compare AI, engineer, and hybrid routes for recurring platform tasks."
            />
          </div>
        </div>
        <Button type="submit" className="mt-4">
          Request demo
        </Button>
      </form>
    </Card>
  );
}
