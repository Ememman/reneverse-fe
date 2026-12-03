import {
  BookOpen,
  Lock,
  Magnifier,
  PlugConnection,
  Shield,
  TriangleExclamation,
  Wrench,
} from "@gravity-ui/icons";
import Link from "next/link";
import type { ApiErrorKind } from "@/lib/api/client";
import { API_BASE_URL } from "@/lib/api/client";

export function Spinner({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={`inline-block animate-spin rounded-full border-2 border-white/20 border-t-violet-400 ${className}`}
    />
  );
}

export function SectionHeading({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-xl font-bold tracking-tight sm:text-2xl">{title}</h2>
        {subtitle ? <p className="mt-1 text-sm text-zinc-400">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-surface-2 text-violet-300 shadow-inner">
        {icon ?? <BookOpen className="h-6 w-6" />}
      </div>
      <h3 className="text-base font-semibold">{title}</h3>
      {description ? <p className="max-w-md text-sm text-zinc-400">{description}</p> : null}
      {action}
    </div>
  );
}

/** Friendly rendering of an API failure, tailored to its kind. */
export function ApiNotice({
  kind,
  message,
  feature = "This section",
  compact = false,
}: {
  kind: ApiErrorKind;
  message?: string;
  feature?: string;
  compact?: boolean;
}) {
  const content: Record<ApiErrorKind, { icon: React.ReactNode; title: string; body: React.ReactNode }> = {
    network: {
      icon: <PlugConnection className="h-5 w-5" />,
      title: "Backend offline",
      body: (
        <>
          Can&apos;t reach <code className="font-mono text-violet-300">{API_BASE_URL}</code>. Start{" "}
          <code className="font-mono">reneverse-be</code> with <code className="font-mono">npm run start:dev</code>.
        </>
      ),
    },
    "not-implemented": {
      icon: <Wrench className="h-5 w-5" />,
      title: "Coming soon",
      body: `${feature} needs an endpoint the backend doesn't expose yet.`,
    },
    unauthorized: {
      icon: <Lock className="h-5 w-5" />,
      title: "Sign in required",
      body: "Your session expired. Please sign in again.",
    },
    forbidden: {
      icon: <Shield className="h-5 w-5" />,
      title: "Not allowed",
      body: message ?? "You don't have access to this.",
    },
    "not-found": {
      icon: <Magnifier className="h-5 w-5" />,
      title: "Not found",
      body: message ?? "We couldn't find that.",
    },
    conflict: { icon: <TriangleExclamation className="h-5 w-5" />, title: "Conflict", body: message },
    validation: { icon: <TriangleExclamation className="h-5 w-5" />, title: "Invalid request", body: message },
    server: {
      icon: <TriangleExclamation className="h-5 w-5" />,
      title: "Something went wrong",
      body: message ?? "The server returned an error.",
    },
  };
  const c = content[kind];

  if (compact) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-line bg-surface-2 px-4 py-3 text-sm text-zinc-400">
        <span className="shrink-0 text-violet-300">{c.icon}</span>
        <p>
          <span className="font-medium text-zinc-200">{c.title}.</span> {c.body}
        </p>
      </div>
    );
  }

  return (
    <EmptyState
      icon={c.icon}
      title={c.title}
      description={c.body}
      action={
        kind === "unauthorized" ? (
          <Link href="/login" className="btn btn-primary mt-2">
            Sign in
          </Link>
        ) : null
      }
    />
  );
}
