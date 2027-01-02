/**
 * Lightweight, Sentry-DSN-compatible monitoring contract shared across Web and Mobile.
 * Safe no-op whenever no DSN is configured; scrubs PII before forwarding any event.
 */

export type MonitoringLevel = "fatal" | "error" | "warning" | "info";

export interface MonitoringEvent {
  message: string;
  level: MonitoringLevel;
  timestamp: string;
  platform: "web" | "mobile";
  environment?: string;
  tags?: Record<string, string>;
  extra?: Record<string, unknown>;
  errorName?: string;
  stack?: string;
}

export interface MonitoringAdapter {
  captureException(
    error: unknown,
    context?: { tags?: Record<string, string>; extra?: Record<string, unknown> }
  ): void;
  captureMessage(
    message: string,
    level?: MonitoringLevel,
    context?: { tags?: Record<string, string>; extra?: Record<string, unknown> }
  ): void;
  readonly enabled: boolean;
}

export interface ErrorMonitorTransport {
  send(event: MonitoringEvent): void | Promise<void>;
}

const REDACTED = "[REDACTED]";

const SENSITIVE_KEY_PATTERN =
  /^(authorization|cookie|set-cookie|token|access[_-]?token|refresh[_-]?token|id[_-]?token|api[_-]?key|secret|password|email|phone|mobile|selfie|selfie[_-]?url|selfie[_-]?storage[_-]?key|signed[_-]?url|x-api-key|x-supabase-key)$/i;

const EMAIL_PATTERN = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const PHONE_PATTERN = /\+?[1-9]\d{1,3}[\s.-]?\(?\d{2,4}\)?[\s.-]?\d{3,4}[\s.-]?\d{3,4}/g;
const BEARER_PATTERN = /\bBearer\s+[A-Za-z0-9\-._~+/]+=*/gi;
const SELFIE_URL_PATTERN =
  /https?:\/\/[^\s"'<>]*(?:selfies|selfie|face[_-]?profile)[^\s"'<>]*/gi;
const SIGNED_URL_QUERY_PATTERN =
  /(https?:\/\/[^\s"'<>?]+)\?[^\s"'<>]*(?:token|sig|signature|X-Amz-Signature|Expires)=[^\s"'<>]*/gi;

export function scrubPiiString(input: string): string {
  return input
    .replace(BEARER_PATTERN, `Bearer ${REDACTED}`)
    .replace(SELFIE_URL_PATTERN, REDACTED)
    .replace(SIGNED_URL_QUERY_PATTERN, `$1?${REDACTED}`)
    .replace(EMAIL_PATTERN, REDACTED)
    .replace(PHONE_PATTERN, REDACTED);
}

export function scrubPiiValue(value: unknown, depth = 0): unknown {
  if (depth > 6) return "[DEPTH_LIMIT]";
  if (typeof value === "string") return scrubPiiString(value);
  if (value === null || value === undefined || typeof value !== "object") return value;
  if (Array.isArray(value)) {
    return value.map((item) => scrubPiiValue(item, depth + 1));
  }
  const output: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      output[key] = REDACTED;
    } else {
      output[key] = scrubPiiValue(entry, depth + 1);
    }
  }
  return output;
}

export function scrubMonitoringEvent(event: MonitoringEvent): MonitoringEvent {
  const tags = event.tags
    ? Object.fromEntries(
        Object.entries(event.tags).map(([k, v]) => [
          k,
          SENSITIVE_KEY_PATTERN.test(k) ? REDACTED : scrubPiiString(v),
        ])
      )
    : undefined;

  return {
    ...event,
    message: scrubPiiString(event.message),
    stack: event.stack ? scrubPiiString(event.stack) : undefined,
    tags,
    extra: event.extra ? (scrubPiiValue(event.extra) as Record<string, unknown>) : undefined,
  };
}

export function isValidSentryDsn(dsn: string | undefined | null): dsn is string {
  if (!dsn) return false;
  const trimmed = dsn.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return (
      (parsed.protocol === "https:" || parsed.protocol === "http:") &&
      Boolean(parsed.username) &&
      /^\/\d+$/.test(parsed.pathname)
    );
  } catch {
    return false;
  }
}

export function createErrorMonitor(options: {
  dsn: string | undefined;
  platform: "web" | "mobile";
  environment?: string;
  transport?: ErrorMonitorTransport;
}): MonitoringAdapter {
  const enabled = isValidSentryDsn(options.dsn);

  const emit = (event: MonitoringEvent): void => {
    if (!enabled) return;
    try {
      const scrubbed = scrubMonitoringEvent(event);
      if (options.transport) {
        void options.transport.send(scrubbed);
      }
    } catch {
      // Monitoring must never crash the host application.
    }
  };

  return {
    enabled,
    captureException(error, context) {
      if (!enabled) return;
      const err = error instanceof Error ? error : new Error(String(error));
      emit({
        message: err.message || "Unhandled error",
        errorName: err.name,
        stack: err.stack,
        level: "error",
        timestamp: new Date().toISOString(),
        platform: options.platform,
        environment: options.environment,
        tags: context?.tags,
        extra: context?.extra,
      });
    },
    captureMessage(message, level = "info", context) {
      if (!enabled) return;
      emit({
        message,
        level,
        timestamp: new Date().toISOString(),
        platform: options.platform,
        environment: options.environment,
        tags: context?.tags,
        extra: context?.extra,
      });
    },
  };
}
