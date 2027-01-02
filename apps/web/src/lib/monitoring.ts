import { createErrorMonitor } from "@purusharth/shared";

/**
 * Web error monitor compatible with any Sentry DSN (e.g. Better Stack or GlitchTip).
 * No-ops cleanly when NEXT_PUBLIC_SENTRY_DSN is unset.
 * When installing @sentry/nextjs, plug `Sentry.captureException` into the transport.
 */
export const webErrorMonitor = createErrorMonitor({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  platform: "web",
  environment: process.env.NODE_ENV,
});
