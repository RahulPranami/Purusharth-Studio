"use client";

import { SignInButton } from "@clerk/nextjs";
import { ArrowUpRight, Mail, MapPin, Phone, Play } from "lucide-react";
import Link from "next/link";
import type { WebEvent } from "./studio-store";

const HERO_IMAGE = "/studio/portfolio/DhIiHRSkTWg.jpg";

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

const HIGHLIGHTS = [
  {
    label: "Wedding",
    image: "/studio/highlights/1_wedding.jpg",
    url: "https://www.instagram.com/stories/highlights/18185613181441294/",
  },
  {
    label: "Engagement",
    image: "/studio/highlights/2_engagement.jpg",
    url: "https://www.instagram.com/stories/highlights/18236043388332925/",
  },
  {
    label: "Brides",
    image: "/studio/highlights/3_brides.jpg",
    url: "https://www.instagram.com/stories/highlights/18050845301830120/",
  },
  {
    label: "Baby Shower",
    image: "/studio/highlights/4_baby_shower.jpg",
    url: "https://www.instagram.com/stories/highlights/18655874932059593/",
  },
  {
    label: "Kanku Pagla",
    image: "/studio/highlights/5_kanku_pagla.jpg",
    url: "https://www.instagram.com/stories/highlights/18646300546040054/",
  },
  {
    label: "Stories",
    image: "/studio/highlights/6_stories.jpg",
    url: "https://www.instagram.com/stories/highlights/17992117107085375/",
  },
  {
    label: "BTS",
    image: "/studio/highlights/7_bts.jpg",
    url: "https://www.instagram.com/stories/highlights/17992238324996462/",
  },
  {
    label: "Panchmasi",
    image: "/studio/highlights/8_panchmasi.jpg",
    url: "https://www.instagram.com/stories/highlights/17892520485622026/",
  },
] as const;

const WEDDING_FILMS = [
  {
    title: "Brijesh & Pranami",
    thumbnail: "/studio/films/wTqzk6A_TWI.jpg",
    url: "https://www.youtube.com/watch?v=wTqzk6A_TWI",
  },
  {
    title: "Jeet & Turshali",
    thumbnail: "/studio/films/36-un2SIlQ0.jpg",
    url: "https://www.youtube.com/watch?v=36-un2SIlQ0",
  },
  {
    title: "Divyesh & Riddhi",
    thumbnail: "/studio/films/4bxKNPq03sk.jpg",
    url: "https://www.youtube.com/watch?v=4bxKNPq03sk",
  },
  {
    title: "Umang & Ishita",
    thumbnail: "/studio/films/w23myrsGfZk.jpg",
    url: "https://www.youtube.com/watch?v=w23myrsGfZk",
  },
  {
    title: "Kanku Pagla",
    thumbnail: "/studio/films/_MPGOQFnwVw.jpg",
    url: "https://www.youtube.com/watch?v=_MPGOQFnwVw",
  },
  {
    title: "Wedding Highlight 4K",
    thumbnail: "/studio/films/P9JUsClNWLM.jpg",
    url: "https://www.youtube.com/watch?v=P9JUsClNWLM",
  },
] as const;

const PORTFOLIO_FRAMES = [
  {
    image: "/studio/portfolio/DhIiHRSkTWg.jpg",
    url: "https://www.instagram.com/purusharth_studio_/p/DhIiHRSkTWg/",
    alt: "Wedding portrait captured by Purusharth Studio",
  },
  {
    image: "/studio/portfolio/Dgsd6wNESME.jpg",
    url: "https://www.instagram.com/purusharth_studio_/p/Dgsd6wNESME/",
    alt: "Couple celebration frame by Purusharth Studio",
  },
  {
    image: "/studio/portfolio/Dgc1Dw_jQlI.jpg",
    url: "https://www.instagram.com/purusharth_studio_/p/Dgc1Dw_jQlI/",
    alt: "Bridal story captured by Purusharth Studio",
  },
  {
    image: "/studio/portfolio/DgAiqoTmTcR.jpg",
    url: "https://www.instagram.com/purusharth_studio_/p/DgAiqoTmTcR/",
    alt: "Editorial wedding moment by Purusharth Studio",
  },
  {
    image: "/studio/portfolio/DfG-fmmERtQ.jpg",
    url: "https://www.instagram.com/purusharth_studio_/p/DfG-fmmERtQ/",
    alt: "Ceremonial portrait by Purusharth Studio",
  },
  {
    image: "/studio/portfolio/Dehe3GNGa5w.jpg",
    url: "https://www.instagram.com/purusharth_studio_/p/Dehe3GNGa5w/",
    alt: "Traditional celebration frame by Purusharth Studio",
  },
  {
    image: "/studio/portfolio/Dd8B6MTGeex.jpg",
    url: "https://www.instagram.com/purusharth_studio_/p/Dd8B6MTGeex/",
    alt: "Candid wedding frame by Purusharth Studio",
  },
  {
    image: "/studio/portfolio/DgiFWmzhSgL.jpg",
    url: "https://www.instagram.com/purusharth_studio_/reel/DgiFWmzhSgL/",
    alt: "Wedding film reel still by Purusharth Studio",
  },
  {
    image: "/studio/portfolio/DhM6dl0TKAI.jpg",
    url: "https://www.instagram.com/purusharth_studio_/reel/DhM6dl0TKAI/",
    alt: "Bridal highlight reel still by Purusharth Studio",
  },
  {
    image: "/studio/portfolio/DcKyCZiMUJP.jpg",
    url: "https://www.instagram.com/purusharth_studio_/reel/DcKyCZiMUJP/",
    alt: "Celebration reel still by Purusharth Studio",
  },
  {
    image: "/studio/portfolio/Db7SIsaDIQb.jpg",
    url: "https://www.instagram.com/purusharth_studio_/p/Db7SIsaDIQb/",
    alt: "Family ceremony portrait by Purusharth Studio",
  },
  {
    image: "/studio/portfolio/DZnfeECk4-L.jpg",
    url: "https://www.instagram.com/purusharth_studio_/p/DZnfeECk4-L/",
    alt: "Engagement story frame by Purusharth Studio",
  },
] as const;

const SERVICES = [
  {
    title: "Weddings & Engagements",
    detail: "Candid storytelling, sacred rituals, portraits, and full-day archival photography.",
  },
  {
    title: "Pre-Wedding Films",
    detail: "Location teasers and editorial couple stories filmed for cinema and keepsake viewing.",
  },
  {
    title: "Bridal & Rituals",
    detail: "Intimate bridal portraits, haldi, sangeet, and cherished Kanku Pagla traditions.",
  },
  {
    title: "Baby Shower & Maternity",
    detail: "Panchmasi, baby showers, and early family milestones preserved with quiet warmth.",
  },
  {
    title: "Commercial, Product & Drone",
    detail: "Crisp brand visuals, product lookbooks, and aerial cinematography across Gujarat.",
  },
  {
    title: "Modelling Portfolios",
    detail: "Editorial studio and outdoor lookbooks crafted with natural light and direction.",
  },
] as const;

export function PublicLanding({ events }: { events: WebEvent[] }) {
  const featured = events.slice(0, 3);

  return (
    <div className="w-full" style={{ backgroundColor: "var(--ps-canvas)" }}>
      {/* 1. Full-Page Editorial Hero */}
      <section className="relative min-h-[100svh] w-full overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={HERO_IMAGE}
          alt="Wedding celebration captured by Purusharth Studio"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to bottom, rgba(26,22,21,0.34) 0%, rgba(26,22,21,0.22) 45%, rgba(26,22,21,0.86) 100%)",
          }}
        />
        {/* Smooth bottom bleed into Canvas Ivory */}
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
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#F8F6F1]/80">
              PURUSHARTH STUDIO · RAJKOT
            </p>
            <h1 className="font-display text-5xl leading-[1.03] tracking-tight text-[#F8F6F1] sm:text-6xl lg:text-7xl">
              Stories kept for generations.
            </h1>
            <p className="max-w-lg text-base leading-relaxed text-[#F8F6F1]/86 sm:text-lg">
              Wedding photography, cinematic films, and private client galleries crafted by Purusharth Studio.
            </p>
            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <SignInButton mode="redirect">
                <button
                  type="button"
                  className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-full px-7 py-3 text-sm font-medium text-white transition hover:bg-[#73453E]"
                  style={{ backgroundColor: "var(--ps-primary)" }}
                >
                  Open your private gallery
                </button>
              </SignInButton>
              <a
                href="#portfolio"
                className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-full border border-[#F8F6F1]/50 bg-[#1A1615]/25 px-6 py-3 text-sm font-medium text-[#F8F6F1] backdrop-blur-sm transition hover:bg-[#1A1615]/45"
              >
                Explore portfolio
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Signature Stories / Highlights Strip */}
      <section aria-label="Signature Stories" className="mx-auto max-w-6xl px-6 pt-12 pb-6">
        <div className="flex snap-x snap-mandatory items-start gap-5 overflow-x-auto pb-2 md:grid md:grid-cols-8 md:gap-4 md:overflow-visible md:pb-0">
          {HIGHLIGHTS.map((item) => (
            <a
              key={item.label}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex min-h-[44px] shrink-0 snap-start flex-col items-center gap-2.5 text-center"
            >
              <span className="block h-[74px] w-[74px] rounded-full bg-[#FFFFFF] p-1 ring-1 ring-[#8C5851]/40 transition duration-300 group-hover:ring-[#8C5851]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.image}
                  alt={item.label}
                  className="h-full w-full rounded-full object-cover transition duration-300 group-hover:scale-[1.03]"
                />
              </span>
              <span
                className="whitespace-nowrap text-xs font-medium transition group-hover:opacity-80"
                style={{ color: "var(--ps-ink-secondary)" }}
              >
                {item.label}
              </span>
            </a>
          ))}
        </div>
      </section>

      {/* 3. Selected Stories */}
      <section id="portfolio" className="mx-auto max-w-6xl px-6 py-16 md:py-20">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-1.5">
            <h2 className="font-display text-4xl tracking-tight md:text-5xl" style={{ color: "var(--ps-ink)" }}>
              Selected Stories
            </h2>
            <p className="text-sm" style={{ color: "var(--ps-ink-secondary)" }}>
              Browse featured celebrations below. Private client albums open after sign-in.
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

        {featured.length === 0 ? (
          <div
            className="flex flex-col items-start justify-between gap-5 rounded-3xl border p-8 sm:flex-row sm:items-center"
            style={{ borderColor: "var(--ps-border)", backgroundColor: "var(--ps-surface)" }}
          >
            <div className="space-y-1.5">
              <h3 className="font-display text-2xl tracking-tight" style={{ color: "var(--ps-ink)" }}>
                Featured galleries are being curated
              </h3>
              <p className="text-sm" style={{ color: "var(--ps-ink-secondary)" }}>
                Have an invite or Event Code? Sign in to view your private celebration gallery.
              </p>
            </div>
            <SignInButton mode="redirect">
              <button
                type="button"
                className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-full px-6 py-3 text-sm font-medium text-white transition hover:bg-[#73453E]"
                style={{ backgroundColor: "var(--ps-primary)" }}
              >
                Sign in to your gallery
              </button>
            </SignInButton>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((event) => (
              <Link
                key={event.id}
                href={`/events/${event.id}`}
                className="group relative block aspect-[4/5] min-h-[44px] overflow-hidden rounded-2xl"
                style={{ backgroundColor: "var(--ps-surface-low)" }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={event.coverUrl}
                  alt={event.title}
                  className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.04]"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-1/2"
                  style={{
                    background:
                      "linear-gradient(to bottom, transparent 0%, rgba(26,22,21,0.34) 48%, rgba(26,22,21,0.84) 100%)",
                  }}
                />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-6">
                  <div className="min-w-0">
                    <h3 className="font-display truncate text-2xl tracking-tight text-[#F8F6F1]">
                      {event.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#F8F6F1]/78">
                      {event.category} · {event.date}
                    </p>
                  </div>
                  <ArrowUpRight className="h-5 w-5 shrink-0 text-[#F8F6F1]/80 transition duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* 4. Wedding Films Showcase */}
      <section
        id="films"
        className="border-y"
        style={{ borderColor: "var(--ps-border)", backgroundColor: "#F2EEE8" }}
      >
        <div className="mx-auto max-w-6xl px-6 py-20 md:py-24">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="space-y-1.5">
              <h2 className="font-display text-4xl tracking-tight md:text-5xl" style={{ color: "var(--ps-ink)" }}>
                Wedding Films
              </h2>
              <p className="text-sm" style={{ color: "var(--ps-ink-secondary)" }}>
                Cinematic highlights, pre-wedding teasers, and family rituals filmed in 4K.
              </p>
            </div>
            <a
              href="https://www.youtube.com/@purusharth_studio"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] w-fit items-center gap-1.5 whitespace-nowrap text-sm font-medium transition hover:opacity-75"
              style={{ color: "var(--ps-primary)" }}
            >
              13.5K subscribers · 300+ films
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {WEDDING_FILMS.map((film) => (
              <a
                key={film.url}
                href={film.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group block min-h-[44px]"
              >
                <div className="relative aspect-video overflow-hidden rounded-2xl bg-[#1A1615]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={film.thumbnail}
                    alt={film.title}
                    className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.03]"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-[#1A1615]/25 transition duration-300 group-hover:bg-[#1A1615]/40"
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="flex h-[44px] w-[44px] items-center justify-center rounded-full bg-[#F8F6F1]/92 text-[#1A1615] shadow-md transition duration-300 group-hover:scale-105 group-hover:bg-[#FFFFFF]">
                      <Play className="ml-0.5 h-4 w-4 fill-current" />
                    </span>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <h3 className="font-display truncate text-xl tracking-tight" style={{ color: "var(--ps-ink)" }}>
                    {film.title}
                  </h3>
                  <span
                    className="whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-medium"
                    style={{
                      borderColor: "var(--ps-border-strong)",
                      backgroundColor: "var(--ps-surface)",
                      color: "var(--ps-ink-secondary)",
                    }}
                  >
                    4K Film
                  </span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Instagram Visual Mosaic / Recent Frames */}
      <section id="frames" className="mx-auto max-w-6xl px-6 py-20 md:py-24">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-1.5">
            <h2 className="font-display text-4xl tracking-tight md:text-5xl" style={{ color: "var(--ps-ink)" }}>
              Recent Frames
            </h2>
            <p className="text-sm" style={{ color: "var(--ps-ink-secondary)" }}>
              Daily celebrations, portraits, and behind-the-scenes stories from Instagram.
            </p>
          </div>
          <a
            href="https://www.instagram.com/purusharth_studio_/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] w-fit items-center gap-1.5 whitespace-nowrap text-sm font-medium transition hover:opacity-75"
            style={{ color: "var(--ps-primary)" }}
          >
            Follow @purusharth_studio_
            <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
          {PORTFOLIO_FRAMES.map((frame) => (
            <a
              key={frame.image}
              href={frame.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative block aspect-[4/5] min-h-[44px] overflow-hidden rounded-2xl"
              style={{ backgroundColor: "var(--ps-surface-low)" }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={frame.image}
                alt={frame.alt}
                className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.03]"
              />
            </a>
          ))}
        </div>
      </section>

      {/* 6. Studio Craft & Services */}
      <section
        id="services"
        className="border-y"
        style={{ borderColor: "var(--ps-border)", backgroundColor: "#FFFFFF" }}
      >
        <div className="mx-auto max-w-6xl px-6 py-20 md:py-24">
          <div className="mb-12 max-w-xl space-y-2">
            <h2 className="font-display text-4xl tracking-tight" style={{ color: "var(--ps-ink)" }}>
              What we capture
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: "var(--ps-ink-secondary)" }}>
              Directed by Dhaval Kakadiya, Purusharth Studio documents weddings, films, and family milestones with calm editorial craft.
            </p>
          </div>

          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map((item) => (
              <div key={item.title} className="space-y-2 border-t pt-5" style={{ borderColor: "var(--ps-border-strong)" }}>
                <h3 className="font-display text-xl tracking-tight" style={{ color: "var(--ps-ink)" }}>
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed" style={{ color: "var(--ps-ink-secondary)" }}>
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Rajkot Studio Visit & Private Gallery CTA */}
      <section id="visit" className="mx-auto max-w-6xl px-6 py-20 md:py-24">
        <div className="grid gap-8 lg:grid-cols-2 lg:items-stretch">
          <div className="flex flex-col justify-between gap-6 rounded-3xl border border-[#E5DFD8] bg-[#FFFFFF] p-8 sm:p-10">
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
                href="https://www.youtube.com/@purusharth_studio"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border border-[#E5DFD8] bg-[#F8F6F1] px-4 py-2 text-sm font-medium transition hover:opacity-80"
                style={{ color: "var(--ps-ink)" }}
              >
                <Play className="h-4 w-4 text-[#8C5851]" />
                YouTube
              </a>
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
            style={{ backgroundColor: "#1A1615", color: "#F8F6F1" }}
          >
            <div className="space-y-3">
              <h3 className="font-display text-3xl tracking-tight">Already invited to an event?</h3>
              <p className="text-sm leading-relaxed text-[#F8F6F1]/78">
                Sign in with Google or your email code to access your private gallery, favourites, and high-resolution downloads.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <SignInButton mode="redirect">
                <button
                  type="button"
                  className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-full px-6 py-3 text-sm font-medium text-white transition hover:bg-[#73453E]"
                  style={{ backgroundColor: "var(--ps-primary)" }}
                >
                  Sign in to your gallery
                </button>
              </SignInButton>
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
