"use client";

import { ArrowRightFromSquare, Calendar, Person, Shield, Xmark } from "@gravity-ui/icons";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { ContentPreferencesCard } from "@/components/auth/ContentPreferencesCard";
import { ReaderStatsCard } from "@/components/auth/ReaderStatsCard";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { FadeIn } from "@/components/Motion";
import { Spinner } from "@/components/ui";
import { isApiError } from "@/lib/api/client";
import { formatDate } from "@/lib/format";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const AVATAR_SIZE = 256;
const CROP_BOX_SIZE = 240;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(file);
  });
}

function renderCroppedAvatar(
  src: string,
  zoom: number,
  offset: { x: number; y: number },
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = () => reject(new Error("Invalid image file."));
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = AVATAR_SIZE;
      canvas.height = AVATAR_SIZE;
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("Canvas not supported."));

      const baseScale = Math.max(CROP_BOX_SIZE / img.width, CROP_BOX_SIZE / img.height);
      const scale = (baseScale * zoom * AVATAR_SIZE) / CROP_BOX_SIZE;
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const ratio = AVATAR_SIZE / CROP_BOX_SIZE;
      const dx = (AVATAR_SIZE - drawW) / 2 + offset.x * ratio;
      const dy = (AVATAR_SIZE - drawH) / 2 + offset.y * ratio;

      ctx.drawImage(img, dx, dy, drawW, drawH);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.src = src;
  });
}

export function ProfileView() {
  const { user, logout, updateProfile } = useAuth();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [cropZoom, setCropZoom] = useState(1);
  const [cropOffset, setCropOffset] = useState({ x: 0, y: 0 });
  const dragStartRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function onFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file (PNG, JPG, WebP, etc.).");
      setSuccess(null);
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError("Image must be smaller than 5 MB.");
      setSuccess(null);
      return;
    }

    setError(null);
    setSuccess(null);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setCropSrc(dataUrl);
      setCropZoom(1);
      setCropOffset({ x: 0, y: 0 });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read image file.");
    }
  }

  async function onSaveCropped() {
    if (!cropSrc) return;
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const dataUrl = await renderCroppedAvatar(cropSrc, cropZoom, cropOffset);
      await updateProfile({ avatarUrl: dataUrl });
      setCropSrc(null);
      setSuccess("Profile photo updated.");
    } catch (err) {
      setError(isApiError(err) ? err.message : err instanceof Error ? err.message : "Failed to update profile photo.");
    } finally {
      setSaving(false);
    }
  }

  async function onRemoveAvatar() {
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await updateProfile({ avatarUrl: null });
      setSuccess("Profile photo removed.");
    } catch (err) {
      setError(isApiError(err) ? err.message : "Failed to remove profile photo.");
    } finally {
      setSaving(false);
    }
  }

  async function onLogout() {
    setSigningOut(true);
    await logout();
    router.push("/");
  }

  return (
    <RequireAuth feature="your profile">
      {user ? (
        <FadeIn className="mx-auto max-w-2xl space-y-6">
          <div className="card flex flex-col items-center gap-4 p-8 text-center sm:flex-row sm:text-left">
            <button
              type="button"
              onClick={() => {
                setError(null);
                setSuccess(null);
                setAvatarModalOpen(true);
              }}
              aria-label="View or change profile photo"
              className="group relative h-20 w-20 shrink-0 cursor-pointer overflow-hidden rounded-2xl shadow-lg shadow-violet-900/40 ring-1 ring-white/10 transition hover:ring-violet-400/60"
            >
              {user.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.avatarUrl}
                  alt={`${user.username} avatar`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="inline-flex h-full w-full items-center justify-center bg-gradient-to-br from-violet-500 to-pink-500 text-3xl font-black uppercase text-white">
                  {user.username.slice(0, 1)}
                </span>
              )}
              <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-[11px] font-semibold text-white opacity-0 transition group-hover:opacity-100">
                View / Edit
              </span>
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-2xl font-black">{user.username}</h1>
              <p className="truncate text-sm text-zinc-400">{user.email}</p>
              <span
                className={`mt-2 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold uppercase ring-1 ${
                  user.role === "admin"
                    ? "bg-amber-500/15 text-amber-300 ring-amber-500/30"
                    : "bg-violet-500/15 text-violet-300 ring-violet-500/30"
                }`}
              >
                <Shield className="h-3 w-3" />
                {user.role}
              </span>
            </div>
          </div>

          <ReaderStatsCard />

          <ContentPreferencesCard />

          <dl className="card divide-y divide-line text-sm">
            <Row icon={<Person className="h-4 w-4" />} label="User ID" value={`#${user.id}`} />
            <Row icon={<Calendar className="h-4 w-4" />} label="Member since" value={formatDate(user.createdAt)} />
            <Row icon={<Calendar className="h-4 w-4" />} label="Last updated" value={formatDate(user.updatedAt)} />
          </dl>

          <div className="card space-y-3 p-5">
            <h2 className="font-semibold">Sign out everywhere</h2>
            <p className="text-sm text-zinc-400">
              Signing out revokes <strong>every</strong> active session for your account — on all devices — by rotating
              your token version on the server.
            </p>
            <button
              type="button"
              onClick={onLogout}
              disabled={signingOut}
              className="btn cursor-pointer border border-rose-500/40 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20"
            >
              {signingOut ? <Spinner className="h-4 w-4" /> : <ArrowRightFromSquare className="h-4 w-4" />}
              Sign out
            </button>
          </div>
          {avatarModalOpen ? (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
              onClick={() => !saving && setAvatarModalOpen(false)}
            >
              <div
                className="card relative w-full max-w-md space-y-4 p-6 text-center"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => setAvatarModalOpen(false)}
                  disabled={saving}
                  aria-label="Close"
                  className="absolute right-3 top-3 rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
                >
                  <Xmark className="h-4 w-4" />
                </button>

                {cropSrc ? (
                  <>
                    <p className="text-sm font-semibold">Crop profile photo (1:1)</p>
                    <div
                      className="relative mx-auto flex h-80 w-80 cursor-grab touch-none items-center justify-center overflow-hidden rounded-2xl bg-black/80 active:cursor-grabbing"
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                        dragStartRef.current = { x: e.clientX, y: e.clientY, ox: cropOffset.x, oy: cropOffset.y };
                      }}
                      onPointerMove={(e) => {
                        if (!dragStartRef.current) return;
                        const maxPan = ((cropZoom - 1) * CROP_BOX_SIZE) / 2 + 48;
                        const nextX = dragStartRef.current.ox + (e.clientX - dragStartRef.current.x);
                        const nextY = dragStartRef.current.oy + (e.clientY - dragStartRef.current.y);
                        setCropOffset({
                          x: Math.max(-maxPan, Math.min(maxPan, nextX)),
                          y: Math.max(-maxPan, Math.min(maxPan, nextY)),
                        });
                      }}
                      onPointerUp={() => {
                        dragStartRef.current = null;
                      }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={cropSrc}
                        alt="Crop preview"
                        draggable={false}
                        style={{
                          transform: `translate(${cropOffset.x}px, ${cropOffset.y}px) scale(${cropZoom})`,
                        }}
                        className="h-60 w-60 select-none object-cover"
                      />
                      <div className="pointer-events-none absolute h-60 w-60 rounded-xl border-2 border-violet-400 shadow-[0_0_0_9999px_rgba(0,0,0,0.6)]" />
                    </div>
                    <label className="flex items-center gap-3 text-xs text-zinc-400">
                      <span>Zoom</span>
                      <input
                        type="range"
                        min={1}
                        max={3}
                        step={0.05}
                        value={cropZoom}
                        onChange={(e) => setCropZoom(Number(e.target.value))}
                        className="flex-1 accent-violet-500"
                      />
                    </label>
                    <div className="flex justify-center gap-2">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={onSaveCropped}
                        className="btn btn-primary cursor-pointer"
                      >
                        {saving ? <Spinner className="h-4 w-4" /> : null}
                        Save photo
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => setCropSrc(null)}
                        className="btn cursor-pointer border border-white/10 bg-white/5 hover:bg-white/10"
                      >
                        Cancel
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="mx-auto h-56 w-56 overflow-hidden rounded-2xl shadow-xl ring-1 ring-white/10">
                      {user.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={user.avatarUrl}
                          alt={`${user.username} avatar`}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="inline-flex h-full w-full items-center justify-center bg-gradient-to-br from-violet-500 to-pink-500 text-7xl font-black uppercase text-white">
                          {user.username.slice(0, 1)}
                        </span>
                      )}
                    </div>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={onFileSelected}
                      className="hidden"
                    />

                    <div className="flex justify-center gap-2">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => fileInputRef.current?.click()}
                        className="btn btn-primary cursor-pointer"
                      >
                        {saving ? <Spinner className="h-4 w-4" /> : null}
                        Change photo
                      </button>
                      {user.avatarUrl ? (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={onRemoveAvatar}
                          className="btn cursor-pointer border border-rose-500/40 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20"
                        >
                          Remove
                        </button>
                      ) : null}
                    </div>
                  </>
                )}

                {error ? <p className="text-xs text-rose-400">{error}</p> : null}
                {success ? <p className="text-xs text-emerald-400">{success}</p> : null}
              </div>
            </div>
          ) : null}
        </FadeIn>
      ) : null}
    </RequireAuth>
  );
}

function Row({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between px-5 py-3.5">
      <dt className="flex items-center gap-2 text-zinc-400">
        <span className="text-zinc-500">{icon}</span>
        {label}
      </dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
