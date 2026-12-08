// The shared vocabulary. Chips are facts; badges are signals — the two are
// deliberately different shapes so a glance tells you which you're reading.

import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ChevronDown } from "lucide-react";

/** A page section's title: sentence case, its count beside it, anything else at the right. */
export function SectionTitle({ children, count, right }: { children: ReactNode; count?: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-3 flex min-h-7 items-center justify-between gap-3">
      <h2 className="flex items-baseline gap-2 text-[0.9375rem] font-semibold">
        {children}
        {count !== undefined ? <span className="data text-[0.8125rem] font-normal text-muted">{count}</span> : null}
      </h2>
      {right ? <div className="flex shrink-0 items-center gap-2 text-[0.8125rem] text-muted">{right}</div> : null}
    </div>
  );
}

/** A label inside a card or dialog: 13px, muted, sentence case. */
export function Label({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-[0.8125rem] font-medium text-muted">{children}</span>
      {right ? <span className="data text-xs text-muted">{right}</span> : null}
    </div>
  );
}

/** A card is anatomy, not a padded box: stacked zones split by hairlines. Its edge is an inset ring. */
export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-md bg-surface shadow-edge ${className}`}>{children}</div>;
}

export function Zone({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`border-b border-border p-5 last:border-b-0 ${className}`}>{children}</div>;
}

/** Enumerable fact — file type, column type, page number. Quiet by design. */
export function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex h-5 shrink-0 items-center gap-1 rounded-xs bg-sunken px-2 text-[0.8125rem] whitespace-nowrap text-muted">
      {children}
    </span>
  );
}

export type Tone = "success" | "warning" | "danger" | "neutral";

const TONES: Record<Tone, string> = {
  success: "bg-success-tint text-success",
  warning: "bg-warning-tint text-warning",
  danger: "bg-danger-tint text-danger",
  neutral: "bg-sunken text-muted",
};

/** Status that wants attention: tint fill, text role, no border. */
export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex h-5 shrink-0 items-center gap-1 rounded-full px-2 text-[0.8125rem] font-medium whitespace-nowrap ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}

/** A line the page needs you to read: a tint fill in the status hue. */
export function Notice({ tone = "neutral", icon, children }: { tone?: Tone; icon?: ReactNode; children: ReactNode }) {
  return (
    <div className={`flex items-start gap-2 rounded-sm px-3 py-2 text-sm ${TONES[tone]}`}>
      {icon ? <span className="mt-0.5 shrink-0">{icon}</span> : null}
      <div className="min-w-0">{children}</div>
    </div>
  );
}

type Variant = "primary" | "secondary" | "ghost" | "danger";

// shrink-0 + whitespace-nowrap: a button label must never wrap. In a fixed
// height toolbar a wrapped label doesn't just look wrong, it overflows the
// row — the label is the shortest thing on screen, so the space comes from
// somewhere else.
const BUTTON_BASE =
  "inline-flex h-7 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-sm text-sm font-medium no-underline transition-colors disabled:pointer-events-none disabled:opacity-50";

const BUTTON_VARIANTS: Record<Variant, string> = {
  // Ink. Darkens on hover, never lightens. Exactly one of these per screen.
  primary: "bg-primary text-on-primary shadow-solid hover:bg-primary-hover pl-1.5 pr-2",
  // White, and the edge is a shadow ring, not a border.
  secondary: "bg-surface text-foreground shadow-raised hover:bg-sunken pl-1.5 pr-2",
  ghost: "text-muted hover:bg-sunken hover:text-foreground px-2",
  danger: "bg-danger-tint text-danger hover:bg-danger-solid hover:text-on-primary px-2",
};

/** The button's classes, for a link that should look like one. */
export function buttonClass(variant: Variant = "secondary") {
  return `${BUTTON_BASE} ${BUTTON_VARIANTS[variant]}`;
}

export function Button({
  children,
  onClick,
  variant = "secondary",
  disabled,
  type = "button",
  title,
  className = "",
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: Variant;
  disabled?: boolean;
  type?: "button" | "submit";
  title?: string;
  className?: string;
}) {
  return (
    <button type={type} onClick={onClick} disabled={disabled} title={title} className={`${buttonClass(variant)} ${className}`}>
      {children}
    </button>
  );
}

/** An icon-only row action: a 28px square ghost button. The title names what it does. */
export function IconButton({ children, onClick, title }: { children: ReactNode; onClick: () => void; title: string }) {
  return (
    <button type="button" onClick={onClick} title={title} aria-label={title} className={`${buttonClass("ghost")} w-7 px-0`}>
      {children}
    </button>
  );
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`input h-8 px-3 ${props.className ?? ""}`} />;
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`input block px-3 py-2 ${props.className ?? ""}`} />;
}

/** A field's value picker: the input's shape with a trailing chevron. */
export function Select({ className = "", children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className={`relative ${className}`}>
      <select {...props} className="input h-8 appearance-none pr-8 pl-3">
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted"
        strokeWidth={1.5}
      />
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[0.8125rem] font-medium text-muted">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-xs text-muted">{hint}</span> : null}
    </label>
  );
}

/**
 * Never inside a card: an empty bordered box reads as a component that failed
 * to load. Says what is missing and offers the way forward.
 */
export function Empty({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="px-4 py-12 text-center">
      <p className="text-[0.9375rem] font-semibold">{title}</p>
      {hint ? <p className="mx-auto mt-1 max-w-md text-sm text-muted">{hint}</p> : null}
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}

/** Loading is the shape of the answer: a sunken bar with a slow sheen. */
export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton h-3 ${className}`} />;
}

export function Toolbar({
  title,
  subtitle,
  back,
  children,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  back?: { to: string; label: string };
  children?: ReactNode;
}) {
  return (
    // min-h-10 matches the sidebar brand row so the two bottom borders form one
    // unbroken line. py-0.5 keeps a 32px search field from pushing it past
    // 40px; on a phone the actions wrap onto a second row instead of squeezing
    // the title.
    <header className="sticky top-0 z-10 flex min-h-10 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-border bg-background px-4 py-0.5">
      {/* The floor on the title's width is what makes the actions wrap onto
          a second row on a phone, rather than squeezing the title to nothing. */}
      <div className="flex min-w-[min(100%,14rem)] flex-1 items-center gap-2">
        {back ? (
          <>
            <Link to={back.to} className={`${buttonClass("ghost")} -ml-2`}>
              <ArrowLeft className="size-4" />
              {back.label}
            </Link>
            <span className="text-sm text-muted">/</span>
          </>
        ) : null}
        <h1 className="truncate text-sm leading-5 font-semibold">{title}</h1>
        {subtitle ? <span className="hidden min-w-0 truncate text-[0.8125rem] text-muted sm:block">{subtitle}</span> : null}
      </div>
      {children ? <div className="flex shrink-0 flex-wrap items-center gap-1.5">{children}</div> : null}
    </header>
  );
}

/**
 * Modal. The overlay is the scroll container, so a tall form starts at the top
 * and scrolls to its footer instead of clipping both ends. A click on the
 * overlay closes it.
 */
export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/30" onClick={onClose}>
      <div className="flex min-h-full items-center justify-center p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className="w-full max-w-md min-w-0 rounded-lg bg-surface shadow-modal"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-5 pt-5">
            <h2 className="text-[0.9375rem] font-semibold">{title}</h2>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

/** A dialog's footer: a ghost Cancel, then the one ink action. */
export function ModalFooter({ children }: { children: ReactNode }) {
  return <div className="flex justify-end gap-2 px-5 pb-5">{children}</div>;
}
