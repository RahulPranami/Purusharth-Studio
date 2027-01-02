"use client";

import { SignInTrigger, SignOutTrigger, useSupabaseAuth } from "@/components/auth-provider";
import {
  Camera,
  Check,
  ExternalLink,
  Heart,
  LogOut,
  Plus,
  Shield,
  SlidersHorizontal,
  Trash2,
  User,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRef, useState, useSyncExternalStore } from "react";
import {
  FontThemeId,
  useStudioStore,
  WEB_FONT_THEMES,
} from "@/components/studio-store";

type ProfileSection = "profile" | "family" | "friends" | "preferences" | "support";

const RELATIONS = ["PARENT", "SPOUSE", "FAMILY", "PRIMARY"] as const;

export default function ProfilePage() {
  const { isLoaded, isSignedIn, user, supabase, refreshUser } = useSupabaseAuth();
  const {
    fontTheme,
    colorTheme,
    demoRole,
    pendingCount,
    downloadOriginal,
    familyFaces,
    closeFriends,
    events,
    setFontTheme,
    setColorTheme,
    setDemoRole,
    setDownloadOriginal,
    addFamilyFace,
    toggleFamilyAutoMatch,
    removeFamilyFace,
  } = useStudioStore();

  const [section, setSection] = useState<ProfileSection>("profile");
  const [firstName, setFirstName] = useState<string | null>(null);
  const [lastName, setLastName] = useState<string | null>(null);
  const [phoneDraft, setPhone] = useState<string | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");

  const [addFaceOpen, setAddFaceOpen] = useState(false);
  const [faceName, setFaceName] = useState("");
  const [faceRelation, setFaceRelation] = useState<(typeof RELATIONS)[number]>("PARENT");
  const [faceAvatarUrl, setFaceAvatarUrl] = useState<string | undefined>(undefined);
  const [faceSignature, setFaceSignature] = useState<string | undefined>(undefined);
  const [faceError, setFaceError] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);

  const savedPhone = useSyncExternalStore(
    () => () => {},
    () => window.localStorage.getItem("ps_phone") ?? "+91 ",
    () => "+91 "
  );
  const meta = (user?.user_metadata ?? {}) as Record<string, string | undefined>;
  const fullName = meta.full_name || meta.name || "";
  const [derivedFirst = "", ...derivedRest] = fullName.split(" ").filter(Boolean);
  const firstNameValue = firstName ?? meta.first_name ?? derivedFirst;
  const lastNameValue = lastName ?? meta.last_name ?? derivedRest.join(" ");
  const phoneValue = phoneDraft ?? savedPhone;

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  if (!isLoaded) {
    return (
      <div
        className="mx-auto h-72 max-w-5xl animate-pulse rounded-3xl border"
        style={{ backgroundColor: "var(--ps-surface-low)", borderColor: "var(--ps-border)" }}
      />
    );
  }

  if (!isSignedIn) {
    return (
      <div
        className="mx-auto flex max-w-md flex-col items-center gap-4 rounded-3xl border p-10 text-center"
        style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}
      >
        <h1 className="font-display text-2xl">Sign in to view Profile</h1>
        <p className="text-sm" style={{ color: "var(--ps-ink-secondary)" }}>
          Account settings, Family Faces, Close Friends, and preferences live behind sign-in.
        </p>
        <SignInTrigger>
          <button
            type="button"
            className="rounded-full px-6 py-2.5 text-sm font-semibold text-white"
            style={{ backgroundColor: "var(--ps-primary)" }}
          >
            Sign In
          </button>
        </SignInTrigger>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (user && supabase) {
        const nextFullName = [firstNameValue.trim(), lastNameValue.trim()].filter(Boolean).join(" ");
        await supabase.auth.updateUser({
          data: {
            first_name: firstNameValue.trim() || undefined,
            last_name: lastNameValue.trim() || undefined,
            full_name: nextFullName || undefined,
          },
        });
        await supabase
          .from("profiles")
          .update({ full_name: nextFullName, phone: phoneValue.trim() || null })
          .eq("id", user.id);
        await refreshUser();
      }
      window.localStorage.setItem("ps_phone", phoneValue.trim());
      showToast("Profile updated.");
    } catch {
      window.localStorage.setItem("ps_phone", phoneValue.trim());
      showToast("Saved locally.");
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarPreview(URL.createObjectURL(file));
    showToast("Selfie preview updated (AI matching runs in a later release).");
  };

  const handleAddFace = (e: React.FormEvent) => {
    e.preventDefault();
    if (!faceName.trim()) {
      setFaceError("Enter a family member name.");
      return;
    }
    const res = addFamilyFace(faceName.trim(), faceRelation, {
      avatarUrl: faceAvatarUrl,
      selfieSignature: faceSignature,
    });
    if (!res.ok) {
      setFaceError(res.error ?? "Could not add family face.");
      return;
    }
    setFaceName("");
    setFaceRelation("PARENT");
    setFaceAvatarUrl(undefined);
    setFaceSignature(undefined);
    setFaceError("");
    setAddFaceOpen(false);
    showToast("Family face added.");
  };

  const sidebarItems: Array<{ id: ProfileSection; label: string; icon: typeof User }> = [
    { id: "profile", label: "Your Profile", icon: User },
    { id: "family", label: "Family Faces", icon: Heart },
    { id: "friends", label: "Close Friends", icon: Users },
    { id: "preferences", label: "Preferences & Theme", icon: SlidersHorizontal },
    { id: "support", label: "Privacy & Support", icon: Shield },
  ];

  const activeAvatar = avatarPreview || meta.avatar_url || "/logo.jpg";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl tracking-tight">Your Profile</h1>
          <p className="mt-1 text-sm" style={{ color: "var(--ps-ink-secondary)" }}>
            Manage your account, Family Faces, viewing theme, and support options.
          </p>
        </div>
        {toast && (
          <div
            className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold"
            style={{ backgroundColor: "var(--ps-success-bg, #EDF3F0)", color: "var(--ps-success, #2E5240)" }}
          >
            <Check className="h-3.5 w-3.5" />
            {toast}
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        {/* Sidebar matching Stitch d7-client-profile */}
        <aside
          className="h-fit space-y-1 rounded-2xl border p-2.5"
          style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}
        >
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition"
                style={{
                  backgroundColor: active ? "var(--ps-primary-soft)" : "transparent",
                  color: active ? "var(--ps-primary)" : "var(--ps-ink-secondary)",
                }}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}

          <div className="my-2 border-t" style={{ borderColor: "var(--ps-border)" }} />

          <SignOutTrigger>
            <button
              type="button"
              className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition hover:opacity-80"
              style={{ color: "var(--ps-danger, #7A1F28)" }}
            >
              <LogOut className="h-4 w-4 shrink-0" />
              Sign Out
            </button>
          </SignOutTrigger>
        </aside>

        {/* Main Panel */}
        <div className="space-y-6">
          {/* 1. Your Profile (d7) */}
          {section === "profile" && (
            <form
              onSubmit={handleSaveProfile}
              className="space-y-6 rounded-2xl border p-6 sm:p-8"
              style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={activeAvatar}
                      alt={fullName || "Account"}
                      className="h-18 w-18 rounded-full border object-cover"
                      style={{ borderColor: "var(--ps-border-strong)" }}
                    />
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      aria-label="Update Selfie"
                      className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border border-white text-white"
                      style={{ backgroundColor: "var(--ps-primary)" }}
                    >
                      <Camera className="h-3.5 w-3.5" />
                    </button>
                    <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
                  </div>
                  <div>
                    <p className="font-display text-2xl">{fullName || firstNameValue || "Guest"}</p>
                    <p className="text-xs" style={{ color: "var(--ps-ink-secondary)" }}>
                      Update Selfie · used for future AI photo matching
                    </p>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#73453E] disabled:opacity-60"
                  style={{ backgroundColor: "var(--ps-primary)" }}
                >
                  <Check className="h-4 w-4" />
                  {saving ? "Saving…" : "Save Changes"}
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="pf-first" className="text-xs font-medium" style={{ color: "var(--ps-ink-secondary)" }}>
                    First Name
                  </label>
                  <input
                    id="pf-first"
                    value={firstNameValue}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="h-11 w-full rounded-xl border px-3.5 text-sm outline-none focus:border-[#8C5851]"
                    style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)" }}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="pf-last" className="text-xs font-medium" style={{ color: "var(--ps-ink-secondary)" }}>
                    Last Name
                  </label>
                  <input
                    id="pf-last"
                    value={lastNameValue}
                    onChange={(e) => setLastName(e.target.value)}
                    className="h-11 w-full rounded-xl border px-3.5 text-sm outline-none focus:border-[#8C5851]"
                    style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)" }}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="pf-phone" className="text-xs font-medium" style={{ color: "var(--ps-ink-secondary)" }}>
                    Mobile Number
                  </label>
                  <input
                    id="pf-phone"
                    value={phoneValue}
                    onChange={(e) => setPhone(e.target.value)}
                    className="h-11 w-full rounded-xl border px-3.5 text-sm outline-none focus:border-[#8C5851]"
                    style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)" }}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="pf-email" className="text-xs font-medium" style={{ color: "var(--ps-ink-secondary)" }}>
                    Email Address
                  </label>
                  <input
                    id="pf-email"
                    disabled
                    value={user?.email || ""}
                    className="h-11 w-full rounded-xl border px-3.5 text-sm opacity-75"
                    style={{ backgroundColor: "var(--ps-surface-low)", borderColor: "var(--ps-border)" }}
                  />
                </div>
              </div>
            </form>
          )}

          {/* 2. Family Faces (d8 + d10) */}
          {section === "family" && (
            <div
              className="space-y-5 rounded-2xl border p-6 sm:p-8"
              style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl">Family Faces</h2>
                  <p className="text-xs" style={{ color: "var(--ps-ink-secondary)" }}>
                    Save family members here so AI matching finds their photos automatically when enabled.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAddFaceOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white"
                  style={{ backgroundColor: "var(--ps-primary)" }}
                >
                  <Plus className="h-4 w-4" />
                  Add Family Face
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {familyFaces.map((face) => (
                  <div
                    key={face.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border p-4"
                    style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border)" }}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={face.avatarUrl} alt={face.name} className="h-12 w-12 rounded-full object-cover" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{face.name}</p>
                        <p className="text-xs" style={{ color: "var(--ps-ink-secondary)" }}>
                          {face.relation} · {face.matchedPhotos} matched
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleFamilyAutoMatch(face.id)}
                        className="rounded-full px-2.5 py-1 text-[10px] font-semibold"
                        style={{
                          backgroundColor: face.autoMatch ? "var(--ps-primary-soft)" : "var(--ps-surface-low)",
                          color: face.autoMatch ? "var(--ps-primary)" : "var(--ps-ink-muted)",
                        }}
                      >
                        {face.autoMatch ? "Auto-on" : "Paused"}
                      </button>
                      {face.relation !== "PRIMARY" && (
                        <button
                          type="button"
                          onClick={() => removeFamilyFace(face.id)}
                          aria-label={`Remove ${face.name}`}
                          className="p-1 opacity-70 hover:opacity-100"
                          style={{ color: "var(--ps-danger, #7A1F28)" }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. Close Friends (d7) */}
          {section === "friends" && (
            <div
              className="space-y-5 rounded-2xl border p-6 sm:p-8"
              style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}
            >
              <div>
                <h2 className="font-display text-2xl">Close Friends</h2>
                <p className="text-xs" style={{ color: "var(--ps-ink-secondary)" }}>
                  View friends&apos; public celebrations and shared galleries.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {closeFriends.map((friend) => (
                  <div
                    key={friend.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border p-4"
                    style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border)" }}
                  >
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={friend.avatarUrl} alt={friend.name} className="h-11 w-11 rounded-full object-cover" />
                      <div>
                        <p className="text-sm font-semibold">{friend.name}</p>
                        <p className="text-xs" style={{ color: "var(--ps-ink-secondary)" }}>
                          {friend.sharedEvents} shared {friend.sharedEvents === 1 ? "gallery" : "galleries"}
                        </p>
                      </div>
                    </div>
                    {events[0] && (
                      <Link
                        href={`/events/${events[0].id}`}
                        className="text-xs font-semibold"
                        style={{ color: "var(--ps-primary)" }}
                      >
                        View
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. Preferences & Theme */}
          {section === "preferences" && (
            <div className="space-y-5">
              <div
                className="space-y-5 rounded-2xl border p-6 sm:p-8"
                style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}
              >
                <div className="space-y-2">
                  <label htmlFor="ps-font-select" className="block text-sm font-medium">
                    App Font
                  </label>
                  <select
                    id="ps-font-select"
                    value={fontTheme}
                    onChange={(e) => setFontTheme(e.target.value as FontThemeId)}
                    className="w-full rounded-xl border px-4 py-3 text-sm font-medium outline-none"
                    style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)" }}
                  >
                    {WEB_FONT_THEMES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                  <div
                    aria-label="Typography theme preview"
                    className="rounded-xl border px-4 py-3.5"
                    style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border)" }}
                  >
                    <p className="font-display text-2xl leading-tight tracking-tight" style={{ color: "var(--ps-ink)" }}>
                      Purusharth Studio · પુરુષાર્થ સ્ટુડિયો
                    </p>
                    <p className="mt-1 text-xs leading-relaxed" style={{ color: "var(--ps-ink-secondary)" }}>
                      Wedding photography &amp; private client archives — લગ્ન અને યાદગાર પ્રસંગોની સાચવણી.
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t pt-4" style={{ borderColor: "var(--ps-border)" }}>
                  <div>
                    <p className="text-sm font-medium">Download Original Quality</p>
                    <p className="text-xs" style={{ color: "var(--ps-ink-secondary)" }}>
                      Save full-resolution archival files
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={downloadOriginal}
                    onChange={(e) => setDownloadOriginal(e.target.checked)}
                    className="h-4 w-4 accent-[#8C5851]"
                  />
                </div>

                <div className="flex items-center justify-between border-t pt-4" style={{ borderColor: "var(--ps-border)" }}>
                  <div>
                    <p className="text-sm font-medium">Gallery Theme</p>
                    <p className="text-xs" style={{ color: "var(--ps-ink-secondary)" }}>
                      Choose your preferred viewing canvas
                    </p>
                  </div>
                  <div className="flex rounded-xl border p-1" style={{ backgroundColor: "var(--ps-surface-low)", borderColor: "var(--ps-border)" }}>
                    {(["light", "dark"] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setColorTheme(mode)}
                        className="rounded-lg px-4 py-1.5 text-xs font-semibold capitalize"
                        style={{ backgroundColor: colorTheme === mode ? "var(--ps-surface)" : "transparent" }}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Demo Role Switcher */}
              <div
                className="space-y-4 rounded-2xl border p-6"
                style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}
              >
                <p className="text-xs font-semibold uppercase tracking-[0.16em]" style={{ color: "var(--ps-ink-secondary)" }}>
                  Demo Role
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(["owner", "staff", "client"] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setDemoRole(r)}
                      className="rounded-xl border py-2.5 text-sm font-semibold capitalize transition"
                      style={{
                        backgroundColor: demoRole === r ? "var(--ps-primary-soft)" : "var(--ps-canvas)",
                        borderColor: demoRole === r ? "var(--ps-primary)" : "var(--ps-border)",
                        color: demoRole === r ? "var(--ps-primary)" : "var(--ps-ink-secondary)",
                      }}
                    >
                      {r}
                    </button>
                  ))}
                </div>
                {demoRole !== "client" && (
                  <Link
                    href="/admin"
                    className="block rounded-xl py-3 text-center text-sm font-semibold text-white"
                    style={{ backgroundColor: "var(--ps-ink)" }}
                  >
                    Open Studio Console ({pendingCount} pending)
                  </Link>
                )}
              </div>
            </div>
          )}

          {/* 5. Privacy & Support (d7) */}
          {section === "support" && (
            <div
              className="space-y-5 rounded-2xl border p-6 sm:p-8"
              style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}
            >
              <div className="space-y-1">
                <h2 className="font-display text-2xl">Need help with your album?</h2>
                <p className="text-sm" style={{ color: "var(--ps-ink-secondary)" }}>
                  Reach the Purusharth Studio team for prints, private sharing, or gallery access.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <a
                  href="https://www.instagram.com/purusharth_studio_/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium text-white"
                  style={{ backgroundColor: "var(--ps-primary)" }}
                >
                  Message Purusharth Studio
                  <ExternalLink className="h-4 w-4" />
                </a>
                <a
                  href="https://www.youtube.com/@purusharth_studio"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-medium"
                  style={{ borderColor: "var(--ps-border-strong)" }}
                >
                  YouTube Films
                  <ExternalLink className="h-4 w-4" />
                </a>
                <a
                  href="mailto:purusarthstudio@gmail.com"
                  className="inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-medium"
                  style={{ borderColor: "var(--ps-border-strong)" }}
                >
                  Email Studio
                </a>
              </div>
              <div className="space-y-3 border-t pt-5 text-xs leading-relaxed" style={{ borderColor: "var(--ps-border)", color: "var(--ps-ink-secondary)" }}>
                <p><strong style={{ color: "var(--ps-ink)" }}>Privacy:</strong> Private galleries are accessible only to invited, signed-in guests. Guest uploads are held for moderation until approved.</p>
                <p><strong style={{ color: "var(--ps-ink)" }}>Terms:</strong> All photographs and films remain the work of Purusharth Studio.</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add Family Face Modal (d10) */}
      {addFaceOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleAddFace}
            className="w-full max-w-md space-y-4 rounded-3xl border p-6 shadow-xl"
            style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl">Add Family Face</h2>
              <button type="button" onClick={() => setAddFaceOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={faceAvatarUrl || "/logo.jpg"}
                alt="Family face preview"
                className="h-12 w-12 rounded-full border object-cover"
                style={{ borderColor: "var(--ps-border)" }}
              />
              <label className="cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold" style={{ borderColor: "var(--ps-border-strong)", backgroundColor: "var(--ps-canvas)" }}>
                Select Selfie
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setFaceAvatarUrl(URL.createObjectURL(file));
                    setFaceSignature(`${file.name}:${file.size}`);
                    setFaceError("");
                  }}
                />
              </label>
            </div>
            <input
              required
              value={faceName}
              onChange={(e) => {
                setFaceName(e.target.value);
                if (faceError) setFaceError("");
              }}
              placeholder="Full name (e.g. Kiran Patel)"
              className="h-11 w-full rounded-xl border px-4 text-sm outline-none focus:border-[#8C5851]"
              style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)" }}
            />
            {faceError && <p role="alert" className="text-xs font-medium" style={{ color: "var(--ps-danger)" }}>{faceError}</p>}
            <div className="grid grid-cols-2 gap-2">
              {RELATIONS.map((rel) => (
                <button
                  key={rel}
                  type="button"
                  onClick={() => setFaceRelation(rel)}
                  className="rounded-xl border py-2 text-xs font-semibold"
                  style={{
                    backgroundColor: faceRelation === rel ? "var(--ps-primary-soft)" : "var(--ps-canvas)",
                    borderColor: faceRelation === rel ? "var(--ps-primary)" : "var(--ps-border)",
                    color: faceRelation === rel ? "var(--ps-primary)" : "var(--ps-ink-secondary)",
                  }}
                >
                  {rel}
                </button>
              ))}
            </div>
            <button
              type="submit"
              className="w-full rounded-xl py-3 text-sm font-semibold text-white"
              style={{ backgroundColor: "var(--ps-primary)" }}
            >
              Add Member
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
