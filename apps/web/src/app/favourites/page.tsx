"use client";

import { SignInButton, useAuth } from "@clerk/nextjs";
import { Heart, Lock } from "lucide-react";
import Link from "next/link";
import { useStudioStore } from "@/components/studio-store";

export default function FavouritesPage() {
  const { isLoaded, isSignedIn } = useAuth();
  const { photos, favouriteIds, toggleFavourite } = useStudioStore();
  const favs = photos.filter((p) => favouriteIds.includes(p.id) && p.moderationStatus === "approved");

  if (!isLoaded) {
    return <div className="h-64 animate-pulse rounded-2xl border" style={{ backgroundColor: "var(--ps-surface-low)", borderColor: "var(--ps-border)" }} />;
  }

  if (!isSignedIn) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 rounded-3xl border p-10 text-center" style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}>
        <Lock className="h-7 w-7" style={{ color: "var(--ps-primary)" }} />
        <h1 className="font-display text-2xl">Sign in to view Favourites</h1>
        <p className="text-sm" style={{ color: "var(--ps-ink-secondary)" }}>
          Saved photos and album shortlists are private to your account.
        </p>
        <SignInButton mode="redirect">
          <button type="button" className="rounded-full px-6 py-2.5 text-sm font-semibold text-white" style={{ backgroundColor: "var(--ps-primary)" }}>
            Sign In
          </button>
        </SignInButton>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: "var(--ps-primary)" }}>
            Saved Selection
          </p>
          <h1 className="font-display text-4xl tracking-tight">Favourites</h1>
        </div>
        <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: "var(--ps-ink-secondary)" }}>
          {favs.length} {favs.length === 1 ? "Photo" : "Photos"}
        </span>
      </div>

      {favs.length === 0 ? (
        <div className="rounded-2xl border p-12 text-center" style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}>
          <p className="font-display text-2xl">No saved moments yet</p>
          <p className="mt-1 text-sm" style={{ color: "var(--ps-ink-secondary)" }}>
            Heart photos inside any gallery to shortlist them here.
          </p>
          <Link href="/" className="mt-4 inline-block rounded-full px-5 py-2.5 text-sm font-semibold text-white" style={{ backgroundColor: "var(--ps-primary)" }}>
            Browse Galleries
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {favs.map((photo) => (
            <div key={photo.id} className="relative aspect-square overflow-hidden rounded-2xl border" style={{ borderColor: "var(--ps-border)" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.url} alt={photo.caption} className="h-full w-full object-cover" />
              <button
                type="button"
                aria-label="Remove favourite"
                onClick={() => toggleFavourite(photo.id)}
                className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full text-white"
                style={{ backgroundColor: "#8C5851" }}
              >
                <Heart className="h-4 w-4" fill="currentColor" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
