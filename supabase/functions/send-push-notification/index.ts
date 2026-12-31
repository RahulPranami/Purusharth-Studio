import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

interface NotificationRecord {
  id?: string;
  user_id?: string;
  event_id?: string | null;
  type?: string;
  title?: string;
  body?: string;
}

interface WebhookPayload {
  type?: string;
  table?: string;
  record?: NotificationRecord;
}

const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";

function isExpoPushToken(token: unknown): token is string {
  return (
    typeof token === "string" &&
    (token.startsWith("ExponentPushToken[") || token.startsWith("ExpoPushToken["))
  );
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  const expectedSecret = Deno.env.get("PUSH_WEBHOOK_SECRET");
  if (expectedSecret) {
    const providedSecret = req.headers.get("x-webhook-secret");
    if (providedSecret !== expectedSecret) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }
  }

  let payload: WebhookPayload & NotificationRecord;
  try {
    payload = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON payload" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const record: NotificationRecord = payload.record ?? payload;
  const userId = record.user_id;
  if (!userId) {
    return new Response(JSON.stringify({ skipped: true, reason: "Missing user_id" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    return new Response(JSON.stringify({ error: "Missing Supabase env vars" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey);
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("push_token, notification_prefs")
    .eq("id", userId)
    .maybeSingle();

  if (profileError) {
    return new Response(JSON.stringify({ error: profileError.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  const prefs = (profile?.notification_prefs ?? {}) as Record<string, unknown>;
  const notifType = record.type ?? "upload";
  if (prefs[notifType] === false) {
    return new Response(
      JSON.stringify({ skipped: true, reason: `User disabled ${notifType} notifications` }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  }

  const pushToken = profile?.push_token;
  if (!isExpoPushToken(pushToken)) {
    return new Response(
      JSON.stringify({ skipped: true, reason: "No valid Expo push_token for user" }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  }

  const expoResponse = await fetch(EXPO_PUSH_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      to: pushToken,
      title: record.title || "Purusharth Studio",
      body: record.body || "You have a new studio update.",
      sound: "default",
      channelId: "purusharth-alerts",
      priority: "high",
      data: {
        notificationId: record.id ?? null,
        eventId: record.event_id ?? null,
        type: record.type ?? "update",
      },
    }),
  });

  const expoResult = await expoResponse.json().catch(() => ({}));
  return new Response(
    JSON.stringify({ sent: expoResponse.ok, status: expoResponse.status, expoResult }),
    {
      status: expoResponse.ok ? 200 : 502,
      headers: { "Content-Type": "application/json" },
    }
  );
});
