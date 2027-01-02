import { createErrorMonitor } from "@purusharth/shared";

/**
 * Mobile error monitor compatible with any Sentry DSN (e.g. Better Stack or GlitchTip).
 * No-ops cleanly when EXPO_PUBLIC_SENTRY_DSN is unset.
 * When installing @sentry/react-native, plug `Sentry.captureException` into the transport.
 */
export const mobileErrorMonitor = createErrorMonitor({
  dsn: process.env.EXPO_PUBLIC_SENTRY_DSN,
  platform: "mobile",
  environment: __DEV__ ? "development" : "production",
});
