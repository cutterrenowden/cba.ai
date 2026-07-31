import type {
  InputHTMLAttributes,
  LabelHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import Link from "next/link";
import { AlertIcon } from "./icons";
import { Spinner } from "./spinner";

/**
 * Form primitives for /planning + /account. None of these use hooks or
 * browser APIs, so they stay Server Components by default; when imported
 * from a "use client" form they are simply bundled into the client graph.
 */

type ButtonVariant = "primary" | "secondary" | "danger";

const buttonBase =
  "inline-flex items-center justify-center gap-2 rounded-plan px-6 py-2 font-plan-sans text-label-caps uppercase tracking-widest transition-colors active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const buttonVariants: Record<ButtonVariant, string> = {
  primary: `${buttonBase} bg-gold font-bold text-black hover:bg-white active:bg-gold/90`,
  secondary: `${buttonBase} border border-outline-variant bg-transparent text-on-surface hover:border-gold hover:text-gold active:bg-surface-container-low`,
  danger: `${buttonBase} border border-rose/60 bg-transparent text-rose hover:bg-rose/10 active:bg-rose/20`,
};

function buttonClassName(variant: ButtonVariant, className = "") {
  return `${buttonVariants[variant]} ${className}`;
}

/**
 * Primary=gold bg/black text, secondary=outlined, danger=rose-outlined.
 * `pending` shows an inline spinner and disables the button - intended for
 * use with React 19 `useActionState`/`useFormStatus` (pass `pending` down
 * from the parent client component that owns the action state).
 */
export function Button({
  children,
  variant = "primary",
  type = "button",
  disabled = false,
  pending = false,
  onClick,
  className = "",
}: {
  children: ReactNode;
  variant?: ButtonVariant;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  pending?: boolean;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button
      type={type}
      disabled={disabled || pending}
      onClick={onClick}
      aria-busy={pending || undefined}
      className={buttonClassName(variant, className)}
    >
      {pending ? (
        <Spinner className={`h-3.5 w-3.5 ${variant === "primary" ? "text-black" : "text-current"}`} />
      ) : null}
      {children}
    </button>
  );
}

export function ButtonLink({
  children,
  href,
  variant = "primary",
  className = "",
}: {
  children: ReactNode;
  href: string;
  variant?: Exclude<ButtonVariant, "danger">;
  className?: string;
}) {
  return (
    <Link href={href} className={buttonClassName(variant, className)}>
      {children}
    </Link>
  );
}

const fieldClassName =
  "w-full rounded-plan border border-outline-variant bg-background px-3 py-2 font-plan-sans text-body-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold disabled:cursor-not-allowed disabled:opacity-50";

export function Input({
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${fieldClassName} ${className}`} />;
}

export function Textarea({
  className = "",
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`${fieldClassName} ${className}`} />;
}

export function Select({
  className = "",
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...props} className={`${fieldClassName} ${className}`}>
      {children}
    </select>
  );
}

export function Checkbox({
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      type="checkbox"
      {...props}
      className={`h-4 w-4 rounded-plan border border-outline-variant bg-background text-gold focus:outline-none focus:ring-1 focus:ring-gold ${className}`}
    />
  );
}

export function RadioGroup({
  name,
  legend,
  options,
  value,
  defaultValue,
  onChange,
  disabled = false,
  className = "",
}: {
  name: string;
  /**
   * Programmatic group name (WCAG 1.3.1 — audit 07-accessibility-17):
   * renders as a fieldset legend styled like `Label`, so assistive tech
   * announces which question the radios answer. Prefer this over a
   * detached visual label that is associated with nothing.
   */
  legend?: string;
  options: { value: string; label: string }[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <fieldset className={`flex flex-col gap-2 border-0 p-0 ${className}`}>
      {legend ? (
        <legend className="mb-1 block font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
          {legend}
        </legend>
      ) : null}
      {options.map((option) => (
        <label
          key={option.value}
          className="flex items-center gap-2 font-plan-sans text-body-sm text-on-surface"
        >
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={value !== undefined ? value === option.value : undefined}
            defaultChecked={
              value === undefined && defaultValue !== undefined
                ? defaultValue === option.value
                : undefined
            }
            disabled={disabled}
            onChange={() => onChange?.(option.value)}
            className="h-4 w-4 border border-outline-variant bg-background text-gold focus:outline-none focus:ring-1 focus:ring-gold"
          />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}

export function Label({
  className = "",
  children,
  ...props
}: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      {...props}
      className={`mb-1 block font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant ${className}`}
    >
      {children}
    </label>
  );
}

/**
 * Renders a single field's validation error text, rose, with icon. Renders
 * nothing when there is no error. Pass `id` so the invalid control can
 * reference the message via `aria-describedby` (WCAG 3.3.1 — audit BL-33).
 */
export function FieldError({ children, id }: { children?: ReactNode; id?: string }) {
  if (!children) return null;
  return (
    <p id={id} className="mt-1 flex items-center gap-1.5 font-plan-sans text-body-sm text-rose">
      <AlertIcon className="h-3.5 w-3.5 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

/**
 * The DOM id `FormField` gives its error message for a given control id.
 * Controls set `aria-describedby={fieldErrorId(id)}` (plus
 * `aria-invalid`) when their error is present, so assistive tech reads the
 * message with the field (audit BL-33).
 */
export function fieldErrorId(htmlFor: string): string {
  return `${htmlFor}-error`;
}

/**
 * Wraps Label + an input slot + optional FieldError/hint text. When
 * `htmlFor` is set, the error paragraph gets the stable id
 * `fieldErrorId(htmlFor)` for `aria-describedby` wiring.
 */
export function FormField({
  label,
  htmlFor,
  hint,
  error,
  children,
  className = "",
}: {
  label?: string;
  htmlFor?: string;
  hint?: string;
  error?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`mb-stack-md ${className}`}>
      {label ? <Label htmlFor={htmlFor}>{label}</Label> : null}
      {children}
      {hint && !error ? (
        <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
          {hint}
        </p>
      ) : null}
      <FieldError id={htmlFor ? fieldErrorId(htmlFor) : undefined}>{error}</FieldError>
    </div>
  );
}
