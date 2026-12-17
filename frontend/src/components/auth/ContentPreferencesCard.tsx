"use client";

import { Shield } from "@gravity-ui/icons";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { AnimatedCheckbox, ErrorShake, SuccessCheck } from "@/components/HighCraftMotion";
import { useToast } from "@/components/ToastProvider";
import { Spinner } from "@/components/ui";
import { isApiError } from "@/lib/api/client";
import { contentPreferencesApi } from "@/lib/api/endpoints";
import { sessionStore } from "@/lib/auth/session-store";
import { CONTENT_RATING_LABELS } from "@/lib/format";
import { CONTENT_RATINGS, type ContentRating, type UserContentPreferences } from "@/types/api";

export function ContentPreferencesCard() {
  const { token, user } = useAuth();
  const { showToast } = useToast();
  const [errorSeq, setErrorSeq] = useState(0);
  const [prefs, setPrefs] = useState<UserContentPreferences>({
    maxContentRating: user?.contentPreferences?.maxContentRating ?? "teen",
    showAdultContent: user?.contentPreferences?.showAdultContent ?? false,
    blurMatureCovers: user?.contentPreferences?.blurMatureCovers ?? true,
    birthYear: user?.contentPreferences?.birthYear ?? null,
    adultVerifiedAt: user?.contentPreferences?.adultVerifiedAt ?? null,
  });
  const [birthYearInput, setBirthYearInput] = useState<string>(
    user?.contentPreferences?.birthYear ? String(user.contentPreferences.birthYear) : "",
  );
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    contentPreferencesApi.get(token).then(
      (data) => {
        if (cancelled) return;
        setPrefs(data);
        setBirthYearInput(data.birthYear ? String(data.birthYear) : "");
      },
      () => {
        /* ignore if unavailable */
      },
    );
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!token || saving) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    const parsedYear = birthYearInput.trim() ? Number(birthYearInput.trim()) : undefined;
    try {
      const updated = await contentPreferencesApi.update(token, {
        maxContentRating: prefs.maxContentRating,
        showAdultContent: prefs.showAdultContent,
        blurMatureCovers: prefs.blurMatureCovers,
        birthYear: parsedYear && Number.isInteger(parsedYear) ? parsedYear : undefined,
      });
      setPrefs(updated);
      if (user) {
        sessionStore.set({ token, user: { ...user, contentPreferences: updated } });
      }
      setBirthYearInput(updated.birthYear ? String(updated.birthYear) : "");
      setMessage("Content preferences saved.");
      showToast("Content preferences saved");
    } catch (err) {
      setErrorSeq((n) => n + 1);
      setError(isApiError(err) ? err.message : "Could not save content preferences.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="card space-y-5 p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300 ring-1 ring-violet-500/30">
            <Shield className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-bold">Content Rating &amp; Safety</h2>
            <p className="text-xs text-zinc-400">
              Private account-level preferences enforced server-side across search and title pages.
            </p>
          </div>
        </div>
        {prefs.adultVerifiedAt ? (
          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-500/30">
            18+ Verified
          </span>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1.5 text-xs">
          <span className="font-semibold text-zinc-300">Maximum Content Rating</span>
          <select
            value={prefs.maxContentRating}
            onChange={(e) => setPrefs((p) => ({ ...p, maxContentRating: e.target.value as ContentRating }))}
            className="input text-sm"
          >
            {CONTENT_RATINGS.map((rating) => (
              <option key={rating} value={rating} className="bg-[#141420] text-zinc-100">
                {CONTENT_RATING_LABELS[rating]}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1.5 text-xs">
          <span className="font-semibold text-zinc-300">Birth Year (required for 18+ eligibility)</span>
          <input
            type="number"
            min={1900}
            max={2026}
            value={birthYearInput}
            onChange={(e) => setBirthYearInput(e.target.value)}
            placeholder="e.g. 2000"
            className="input text-sm"
          />
        </label>
      </div>

      <div className="space-y-2.5 text-sm">
        <div className="rounded-xl border border-line/80 bg-surface-2/60 px-4 py-3">
          <AnimatedCheckbox
            checked={prefs.blurMatureCovers}
            onChange={(checked) => setPrefs((p) => ({ ...p, blurMatureCovers: checked }))}
            label="Blur mature & adult thumbnails"
            description="Softly blurs 17+ and 18+ covers in grids until hovered."
            className="w-full"
          />
        </div>

        <div className="rounded-xl border border-line/80 bg-surface-2/60 px-4 py-3">
          <AnimatedCheckbox
            checked={prefs.showAdultContent}
            onChange={(checked) => setPrefs((p) => ({ ...p, showAdultContent: checked }))}
            label="Allow Adult (18+) content"
            description="Hidden by default. Requires server-side 18+ age verification above."
            className="w-full"
          />
        </div>
      </div>

      {error ? (
        <ErrorShake shakeKey={errorSeq}>
          <p className="text-xs text-rose-300">{error}</p>
        </ErrorShake>
      ) : null}
      {message ? (
        <p className="inline-flex items-center gap-1.5 text-xs text-emerald-300">
          <SuccessCheck className="h-3.5 w-3.5 text-emerald-400" />
          {message}
        </p>
      ) : null}

      <div className="flex justify-end">
        <button type="submit" disabled={saving} className="btn btn-primary cursor-pointer !px-5 !py-2 text-xs">
          {saving ? <Spinner className="h-3.5 w-3.5" /> : "Save preferences"}
        </button>
      </div>
    </form>
  );
}
