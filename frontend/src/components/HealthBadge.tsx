import { CircleCheck, TriangleExclamation } from "@gravity-ui/icons";
import { connection } from "next/server";
import { load } from "@/lib/api/client";
import { getHealth } from "@/lib/api/endpoints";

/** Server component: live status from `GET /api/health` (API + MySQL). */
export async function HealthBadge() {
  await connection();
  const result = await load(getHealth);

  const ok = result.ok;
  const dbDown = !result.ok && result.error.status === 503;
  const label = ok ? "API & database online" : dbDown ? "Database offline" : "API offline";

  return (
    <span
      title={ok ? `Checked ${result.data.timestamp}` : result.error.message}
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium ring-1 ${
        ok
          ? "bg-emerald-500/10 text-emerald-300 ring-emerald-500/30"
          : "bg-amber-500/10 text-amber-300 ring-amber-500/30"
      }`}
    >
      {ok ? <CircleCheck className="h-3.5 w-3.5 text-emerald-400" /> : <TriangleExclamation className="h-3.5 w-3.5 text-amber-400" />}
      {label}
    </span>
  );
}
