"use client";

import { Bell, Heart, Images, LogOut, ShieldCheck, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { SignInTrigger, SignOutTrigger, useSupabaseAuth } from "./auth-provider";
import { useStudioStore } from "./studio-store";

function subscribeScroll(callback: () => void) {
  window.addEventListener("scroll", callback, { passive: true });
  return () => window.removeEventListener("scroll", callback);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { isSignedIn } = useSupabaseAuth();
  const { notifications, unreadCount, pendingCount, demoRole, markNotificationRead, markAllRead } = useStudioStore();
  const [notifOpen, setNotifOpen] = useState(false);

  const isAuthRoute =
    pathname.startsWith("/sign-in") ||
    pathname.startsWith("/sign-up") ||
    pathname.startsWith("/sso-callback");

  const isPublicHero = !isSignedIn && pathname === "/";

  const scrolled = useSyncExternalStore(
    subscribeScroll,
    () => (isPublicHero ? window.scrollY > 72 : false),
    () => false
  );

  if (isAuthRoute) {
    return <>{children}</>;
  }

  const navItems = [
    { href: "/", label: "Events", icon: Images },
    { href: "/favourites", label: "Favourites", icon: Heart },
    { href: "/profile", label: "Profile", icon: User },
    ...(demoRole !== "client" ? [{ href: "/admin", label: "Studio Console", icon: ShieldCheck, badge: pendingCount }] : []),
  ];

  const floatingTransparent = isPublicHero && !scrolled;

  return (
    <div className="min-h-screen flex flex-col">
      <header
        className={`${
          isPublicHero ? "fixed inset-x-0 top-0" : "sticky top-0 border-b backdrop-blur-md"
        } z-40 transition-colors duration-300 ${
          isPublicHero && scrolled ? "border-b backdrop-blur-md" : ""
        }`}
        style={{
          background: floatingTransparent
            ? "linear-gradient(to bottom, rgba(26,22,21,0.52) 0%, rgba(26,22,21,0) 100%)"
            : "color-mix(in srgb, var(--ps-canvas) 88%, transparent)",
          borderColor: floatingTransparent ? "transparent" : "var(--ps-border)",
        }}
      >
        <div className="mx-auto flex h-18 max-w-6xl items-center justify-between gap-4 px-6">
          <Link href="/" className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.jpg"
              alt="Purusharth Studio"
              className={`h-9 w-9 rounded-full border object-cover transition ${
                floatingTransparent ? "border-white/40" : ""
              }`}
              style={floatingTransparent ? undefined : { borderColor: "var(--ps-border)" }}
            />
            <span
              className="font-display block text-xl tracking-tight transition-colors"
              style={{ color: floatingTransparent ? "#F8F6F1" : "var(--ps-ink)" }}
            >
              Purusharth Studio
            </span>
          </Link>

          {isSignedIn && (
            <nav className="hidden items-center gap-1 md:flex">
              {navItems.map((item) => {
                const active = item.href === "/" ? pathname === "/" || pathname.startsWith("/events") : pathname.startsWith(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition"
                    style={{
                      backgroundColor: active ? "var(--ps-primary-soft)" : "transparent",
                      color: active ? "var(--ps-primary)" : "var(--ps-ink-secondary)",
                    }}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="whitespace-nowrap">{item.label}</span>
                    {"badge" in item && typeof item.badge === "number" && item.badge > 0 && (
                      <span
                        className="rounded-full px-1.5 py-0.5 text-[10px] font-semibold text-white"
                        style={{ backgroundColor: "var(--ps-primary)" }}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          )}

          <div className="relative flex items-center gap-2">
            {!isSignedIn ? (
              <SignInTrigger>
                <button
                  type="button"
                  className={`rounded-full px-5 py-2 text-xs font-semibold transition ${
                    floatingTransparent
                      ? "border border-[#F8F6F1]/55 bg-[#1A1615]/30 text-[#F8F6F1] backdrop-blur-sm hover:bg-[#1A1615]/55"
                      : "text-white hover:bg-[#73453E]"
                  }`}
                  style={floatingTransparent ? undefined : { backgroundColor: "var(--ps-primary)" }}
                >
                  Sign In
                </button>
              </SignInTrigger>
            ) : (
              <>
                <SignOutTrigger>
                  <button
                    type="button"
                    aria-label="Sign out"
                    className="flex h-10 w-10 items-center justify-center rounded-full border transition hover:opacity-80"
                    style={{ borderColor: "var(--ps-border)", backgroundColor: "var(--ps-surface)" }}
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </SignOutTrigger>
                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  aria-label="Notifications"
                  className="relative flex h-10 w-10 items-center justify-center rounded-full border transition hover:opacity-80"
                  style={{ borderColor: "var(--ps-border)", backgroundColor: "var(--ps-surface)" }}
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span
                      className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold text-white"
                      style={{ backgroundColor: "var(--ps-primary)" }}
                    >
                      {unreadCount}
                    </span>
                  )}
                </button>
              </>
            )}

            {isSignedIn && notifOpen && (
              <div
                className="absolute right-0 top-12 w-80 rounded-2xl border p-4 shadow-xl"
                style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-sm font-semibold">Notifications</span>
                  <button
                    type="button"
                    onClick={markAllRead}
                    disabled={unreadCount === 0}
                    className="text-xs font-medium disabled:opacity-50"
                    style={{ color: "var(--ps-primary)" }}
                  >
                    {unreadCount === 0 ? "All caught up" : "Mark all read"}
                  </button>
                </div>
                <div className="space-y-2">
                  {notifications.length === 0 ? (
                    <p className="py-4 text-center text-xs" style={{ color: "var(--ps-ink-secondary)" }}>
                      No notifications yet.
                    </p>
                  ) : (
                    notifications.map((n) => (
                      <Link
                        key={n.id}
                        href={`/events/${n.eventId}`}
                        onClick={() => {
                          markNotificationRead(n.id);
                          setNotifOpen(false);
                        }}
                        className="flex items-start justify-between gap-2 rounded-xl p-2.5 transition"
                        style={{ backgroundColor: n.unread ? "var(--ps-surface-low)" : "transparent" }}
                      >
                        <div>
                          <p className="text-xs font-semibold">{n.title}</p>
                          <p className="text-[11px]" style={{ color: "var(--ps-ink-secondary)" }}>
                            {n.eventTitle} · {n.timeAgo}
                          </p>
                        </div>
                        {n.unread && <span className="mt-1 h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: "var(--ps-primary)" }} />}
                      </Link>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className={isPublicHero ? "w-full flex-1" : "mx-auto w-full max-w-6xl flex-1 px-5 py-8"}>
        {children}
      </main>

      <footer className="border-t py-6 text-center text-[11px] font-medium uppercase tracking-[0.16em]" style={{ borderColor: "var(--ps-border)", color: "var(--ps-ink-muted)" }}>
        Purusharth Studio
      </footer>
    </div>
  );
}
