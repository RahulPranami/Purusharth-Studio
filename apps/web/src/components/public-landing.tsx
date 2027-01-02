"use client";

import type { ServicePackage } from "@purusharth/shared";
import { ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import { SignInTrigger } from "./auth-provider";
import type { WebEvent } from "./studio-store";

function InstagramIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function formatInrFromPaise(paise: number): string {
  const rupees = Math.round(paise / 100);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(rupees);
}

export function PublicLanding({
  events,
  servicePackages = [],
}: {
  events: WebEvent[];
  servicePackages?: ServicePackage[];
}) {
  const heroCover = events.find((e) => Boolean(e.coverUrl))?.coverUrl ?? "";

  return (
    <div className="w-full" style={{ backgroundColor: "var(--ps-canvas)" }}>
      {/* 1. Full-Page Editorial Hero */}
      <section
        className="relative min-h-[100svh] w-full overflow-hidden"
        style={{ backgroundColor: "var(--ps-lightbox-bg)" }}
      >
        {heroCover && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={heroCover}
            alt="Public celebration gallery by Purusharth Studio"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background: heroCover
              ? "linear-gradient(to bottom, rgba(26,22,21,0.34) 0%, rgba(26,22,21,0.22) 45%, rgba(26,22,21,0.88) 100%)"
              : "radial-gradient(circle at 75% 25%, rgba(140,88,81,0.26) 0%, rgba(26,22,21,0) 58%), linear-gradient(160deg, #1A1615 0%, #26201E 65%, #1A1615 100%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28"
          style={{
            background:
              "linear-gradient(to bottom, transparent 0%, color-mix(in srgb, var(--ps-canvas) 35%, transparent) 55%, var(--ps-canvas) 100%)",
          }}
        />

        <div className="relative z-10 mx-auto flex min-h-[100svh] max-w-6xl flex-col justify-end px-6 pb-24 pt-28 md:pb-28">
          <div className="max-w-2xl space-y-5">
            <p className="ps-reveal text-xs font-medium uppercase tracking-[0.22em] text-[#F8F6F1]/82">
              PURUSHARTH STUDIO · RAJKOT
            </p>
            <h1 className="ps-reveal ps-reveal-delay-1 font-display text-5xl leading-[1.02] tracking-tight text-[#F8F6F1] sm:text-6xl lg:text-7xl">
              Stories kept for generations.
            </h1>
            <p className="ps-reveal ps-reveal-delay-2 max-w-lg text-base leading-relaxed text-[#F8F6F1]/86 sm:text-lg">
              Wedding photography, films, and private client galleries crafted by Purusharth Studio.
            </p>
            <div className="ps-reveal ps-reveal-delay-3 flex flex-wrap items-center gap-3.5 pt-2">
              <SignInTrigger>
                <button
                  type="button"
                  className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-full px-7 py-3 text-sm font-medium text-white transition duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-[#73453E] active:scale-[0.98]"
                  style={{ backgroundColor: "var(--ps-primary)" }}
                >
                  Open your private gallery
                </button>
              </SignInTrigger>
              <a
                href="#portfolio"
                className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-full border border-[#F8F6F1]/50 bg-[#1A1615]/25 px-6 py-3 text-sm font-medium text-[#F8F6F1] backdrop-blur-sm transition duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-[#1A1615]/45 active:scale-[0.98]"
              >
                Explore portfolio
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Public Events Showcase (strictly DB rows where is_public = true) */}
      <section id="portfolio" className="mx-auto max-w-6xl px-6 py-20 md:py-24">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-1.5">
            <h2 className="font-display text-4xl tracking-tight md:text-5xl" style={{ color: "var(--ps-ink)" }}>
              Public Galleries
            </h2>
            <p className="text-sm" style={{ color: "var(--ps-ink-secondary)" }}>
              Events published by Purusharth Studio admins. Private client albums open after sign-in.
            </p>
          </div>
          <a
            href="https://www.instagram.com/purusharth_studio_/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] w-fit items-center gap-1.5 whitespace-nowrap text-sm font-medium transition hover:opacity-75"
            style={{ color: "var(--ps-primary)" }}
          >
            @purusharth_studio_
            <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>

        {events.length === 0 ? (
          <div
            className="flex flex-col items-start justify-between gap-5 rounded-3xl border p-8 sm:flex-row sm:items-center"
            style={{ borderColor: "var(--ps-border)", backgroundColor: "var(--ps-surface)" }}
          >
            <div className="space-y-1.5">
              <h3 className="font-display text-2xl tracking-tight" style={{ color: "var(--ps-ink)" }}>
                No public galleries published yet
              </h3>
              <p className="text-sm" style={{ color: "var(--ps-ink-secondary)" }}>
                Have an invite or Event Code? Sign in to view your private celebration gallery.
              </p>
            </div>
            <SignInTrigger>
              <button
                type="button"
                className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-full px-6 py-3 text-sm font-medium text-white transition hover:bg-[#73453E]"
                style={{ backgroundColor: "var(--ps-primary)" }}
              >
                Sign in to your gallery
              </button>
            </SignInTrigger>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <Link
                key={event.id}
                href={`/events/${event.id}`}
                className="group relative block aspect-[4/5] min-h-[44px] overflow-hidden rounded-2xl"
                style={{ backgroundColor: "var(--ps-lightbox-bg)" }}
              >
                {event.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={event.coverUrl}
                    alt={event.title}
                    className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.04]"
                  />
                ) : null}
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-1/2"
                  style={{
                    background:
                      "linear-gradient(to bottom, transparent 0%, rgba(26,22,21,0.34) 48%, rgba(26,22,21,0.86) 100%)",
                  }}
                />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-6">
                  <div className="min-w-0">
                    <h3 className="font-display truncate text-2xl tracking-tight text-[#F8F6F1]">
                      {event.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#F8F6F1]/78">
                      {event.category}
                      {event.date ? ` · ${event.date}` : ""}
                    </p>
                  </div>
                  <ArrowUpRight className="h-5 w-5 shrink-0 text-[#F8F6F1]/80 transition duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* 3. Studio Packages & Services (strictly DB rows from service_packages) */}
      <section
        id="services"
        className="border-y"
        style={{ borderColor: "var(--ps-border)", backgroundColor: "var(--ps-surface)" }}
      >
        <div className="mx-auto max-w-6xl px-6 py-20 md:py-24">
          <div className="mb-12 max-w-xl space-y-2">
            <h2 className="font-display text-4xl tracking-tight" style={{ color: "var(--ps-ink)" }}>
              Packages & Coverage
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: "var(--ps-ink-secondary)" }}>
              Active studio packages served directly from the database. Reach out for custom multi-day quotes.
            </p>
          </div>

          {servicePackages.length === 0 ? (
            <div
              className="rounded-2xl border p-8 text-sm"
              style={{ borderColor: "var(--ps-border)", backgroundColor: "var(--ps-canvas)", color: "var(--ps-ink-secondary)" }}
            >
              Studio packages will appear here once connected to the database.
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {servicePackages.map((pkg) => (
                <div
                  key={pkg.id}
                  className="flex flex-col justify-between gap-5 rounded-2xl border p-6"
                  style={{ borderColor: "var(--ps-border)", backgroundColor: "var(--ps-canvas)" }}
                >
                  <div className="space-y-2">
                    <p className="text-xs font-medium uppercase tracking-wider" style={{ color: "var(--ps-primary)" }}>
                      {pkg.category}
                    </p>
                    <h3 className="font-display text-2xl tracking-tight" style={{ color: "var(--ps-ink)" }}>
                      {pkg.name}
                    </h3>
                    <p className="text-sm leading-relaxed" style={{ color: "var(--ps-ink-secondary)" }}>
                      {pkg.description}
                    </p>
                    {pkg.deliverables.length > 0 && (
                      <ul className="space-y-1.5 pt-2 text-xs" style={{ color: "var(--ps-ink-secondary)" }}>
                        {pkg.deliverables.map((item) => (
                          <li key={item}>• {item}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <p className="ps-tabular border-t pt-4 text-lg font-semibold" style={{ borderColor: "var(--ps-border)", color: "var(--ps-ink)" }}>
                    {formatInrFromPaise(pkg.basePricePaise)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4. Rajkot Studio Visit & Private Gallery CTA */}
      <section id="visit" className="mx-auto max-w-6xl px-6 py-20 md:py-24">
        <div className="grid gap-8 lg:grid-cols-2 lg:items-stretch">
          <div
            className="flex flex-col justify-between gap-6 rounded-3xl border p-8 sm:p-10"
            style={{ borderColor: "var(--ps-border)", backgroundColor: "var(--ps-surface)" }}
          >
            <div className="space-y-5">
              <div className="flex items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/studio/logo.jpg"
                  alt="Purusharth Studio"
                  className="h-14 w-14 rounded-full border border-[#E5DFD8] object-cover"
                />
                <div>
                  <h2 className="font-display text-3xl tracking-tight" style={{ color: "var(--ps-ink)" }}>
                    Visit the Rajkot Studio
                  </h2>
                  <p className="text-sm" style={{ color: "var(--ps-ink-secondary)" }}>
                    Purusharth Studio · Rajkot
                  </p>
                </div>
              </div>

              <div className="space-y-3 text-sm" style={{ color: "var(--ps-ink-secondary)" }}>
                <p className="flex items-start gap-2.5 leading-relaxed">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#8C5851]" />
                  <span>Purusharth Complex, Opp. Masum School, Cross Pedak Road, Rajkot 360003</span>
                </p>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                  <a
                    href="tel:+919824871741"
                    className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap font-medium transition hover:opacity-75"
                    style={{ color: "var(--ps-ink)" }}
                  >
                    <Phone className="h-4 w-4 text-[#8C5851]" />
                    +91 98248 71741
                  </a>
                  <a
                    href="mailto:Purusarthstudio@gmail.com"
                    className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap font-medium transition hover:opacity-75"
                    style={{ color: "var(--ps-ink)" }}
                  >
                    <Mail className="h-4 w-4 text-[#8C5851]" />
                    Purusarthstudio@gmail.com
                  </a>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <a
                href="https://www.instagram.com/purusharth_studio_/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border border-[#E5DFD8] bg-[#F8F6F1] px-4 py-2 text-sm font-medium transition hover:opacity-80"
                style={{ color: "var(--ps-ink)" }}
              >
                <InstagramIcon className="h-4 w-4 text-[#8C5851]" />
                Instagram
              </a>
              <a
                href="https://www.facebook.com/208357979317354"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border border-[#E5DFD8] bg-[#F8F6F1] px-4 py-2 text-sm font-medium transition hover:opacity-80"
                style={{ color: "var(--ps-ink)" }}
              >
                Facebook
                <ArrowUpRight className="h-4 w-4 text-[#8C5851]" />
              </a>
            </div>
          </div>

          <div
            className="flex flex-col justify-between gap-6 rounded-3xl p-8 sm:p-10"
            style={{ backgroundColor: "var(--ps-lightbox-bg)", color: "var(--ps-lightbox-ink)" }}
          >
            <div className="space-y-3">
              <h3 className="font-display text-3xl tracking-tight">Already invited to an event?</h3>
              <p className="text-sm leading-relaxed text-[#F8F6F1]/78">
                Sign in with Google or your email code to access your private gallery, favourites, and high-resolution downloads.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <SignInTrigger>
                <button
                  type="button"
                  className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-full px-6 py-3 text-sm font-medium text-white transition hover:bg-[#73453E]"
                  style={{ backgroundColor: "var(--ps-primary)" }}
                >
                  Sign in to your gallery
                </button>
              </SignInTrigger>
              <Link
                href="/sign-up"
                className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-full px-4 py-2 text-sm text-[#F8F6F1]/82 transition hover:text-white"
              >
                Create guest account
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
