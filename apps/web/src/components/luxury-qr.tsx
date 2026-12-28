"use client";

import QRCode from "qrcode";
import { useMemo } from "react";

export function LuxuryQR({
  value,
  title,
  code,
  accessLabel,
  size = 200,
}: {
  value: string;
  title: string;
  code: string;
  accessLabel: string;
  size?: number;
}) {
  const { cells, count } = useMemo(() => {
    const qr = QRCode.create(value, { errorCorrectionLevel: "H" });
    const n = qr.modules.size;
    const out: Array<{ r: number; c: number; isFinder: boolean; isInner: boolean }> = [];
    const mid = (n - 1) / 2;
    const radius = n * 0.145;

    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (!qr.modules.get(r, c)) continue;
        if (Math.abs(r - mid) < radius && Math.abs(c - mid) < radius) continue;

        const inTL = r < 7 && c < 7;
        const inTR = r < 7 && c >= n - 7;
        const inBL = r >= n - 7 && c < 7;
        const lr = r >= n - 7 ? r - (n - 7) : r;
        const lc = c >= n - 7 ? c - (n - 7) : c;
        const isFinder = inTL || inTR || inBL;
        const isInner = isFinder && lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4;
        out.push({ r, c, isFinder, isInner });
      }
    }
    return { cells: out, count: n };
  }, [value]);

  const mod = size / count;
  const logoSize = Math.round(size * 0.22);

  return (
    <div
      className="relative flex flex-col items-center gap-3 rounded-3xl border p-6 text-center shadow-sm"
      style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border-strong)" }}
    >
      <div className="flex items-center gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: "var(--ps-primary)" }}>
          Purusharth Studio
        </span>
        <span
          className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
          style={{ backgroundColor: "var(--ps-primary-soft)", color: "var(--ps-primary)" }}
        >
          {accessLabel}
        </span>
      </div>
      <h3 className="font-display text-2xl tracking-tight">{title}</h3>

      <div className="relative rounded-2xl border bg-white p-4 shadow-inner" style={{ borderColor: "var(--ps-border)" }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`QR code for ${title}`}>
          {cells.map(({ r, c, isFinder, isInner }) => (
            <rect
              key={`${r}-${c}`}
              x={c * mod}
              y={r * mod}
              width={mod * (isFinder ? 0.96 : 0.86)}
              height={mod * (isFinder ? 0.96 : 0.86)}
              rx={mod * (isInner ? 0.4 : 0.26)}
              fill={isFinder ? "#8C5851" : "#1A1615"}
            />
          ))}
        </svg>
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full border bg-white p-1 shadow-sm"
          style={{ width: logoSize + 8, height: logoSize + 8, borderColor: "rgba(140,88,81,0.28)" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.jpg" alt="Purusharth Studio" className="h-full w-full rounded-full object-cover" />
        </div>
      </div>

      <div className="w-full border-t pt-3" style={{ borderColor: "var(--ps-border)" }}>
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: "var(--ps-ink-muted)" }}>
          Event Code
        </p>
        <p className="mt-0.5 text-xl font-bold tracking-[0.28em]">{code}</p>
        <p className="mt-1 text-xs" style={{ color: "var(--ps-ink-secondary)" }}>
          Scan with any phone camera · Purusharth Studio · Rajkot
        </p>
      </div>
    </div>
  );
}
