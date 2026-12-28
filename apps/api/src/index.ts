export interface Env {
  DB: D1Database;
  MEDIA_BUCKET: R2Bucket;
}

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,PATCH,PUT,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, x-actor-role",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...CORS_HEADERS },
  });
}

async function writeLog(env: Env, actor: string, action: string, targetType: string, targetId: string, summary: string) {
  await env.DB.prepare(
    "INSERT INTO audit_logs (id, actor, action, target_type, target_id, summary) VALUES (?, ?, ?, ?, ?, ?)"
  )
    .bind(`log-${Date.now()}-${Math.floor(Math.random() * 1000)}`, actor, action, targetType, targetId, summary)
    .run();
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const path = url.pathname;
    const origin = url.origin;
    const actorRole = request.headers.get("x-actor-role") || "owner";
    const actorName = actorRole === "owner" ? "Dhaval Kakadiya" : actorRole === "staff" ? "Studio Staff" : "Guest";

    try {
      // Health check
      if (path === "/" || path === "/api/health") {
        const listed = await env.MEDIA_BUCKET.list({ limit: 50 });
        return json({
          ok: true,
          service: "purusharth-studio-api",
          r2Bucket: "purusharth-studio",
          r2ObjectsCount: listed.objects.length,
          d1Database: "purusharth-studio-db",
        });
      }

      // Stream real media objects directly from R2
      if (path.startsWith("/media/") && request.method === "GET") {
        const key = decodeURIComponent(path.slice("/media/".length));
        const object = await env.MEDIA_BUCKET.get(key);
        if (!object) return json({ error: "Object not found" }, 404);
        const headers = new Headers(CORS_HEADERS);
        object.writeHttpMetadata(headers);
        headers.set("etag", object.httpEtag);
        headers.set("Cache-Control", "public, max-age=86400");
        return new Response(object.body, { headers });
      }

      // List raw R2 objects (useful for Studio Console inspection)
      if (path === "/api/media" && request.method === "GET") {
        const prefix = url.searchParams.get("prefix") ?? undefined;
        const list = await env.MEDIA_BUCKET.list({ prefix, limit: 100 });
        return json({
          objects: list.objects.map((o) => ({
            key: o.key,
            size: o.size,
            uploaded: o.uploaded,
            url: `${origin}/media/${o.key}`,
          })),
        });
      }

      // Bootstrap full app state from D1
      if (path === "/api/bootstrap" && request.method === "GET") {
        const [events, photos, participants, favourites, notifications, auditLogs, policies] = await Promise.all([
          env.DB.prepare("SELECT * FROM events").all(),
          env.DB.prepare("SELECT * FROM photos ORDER BY created_at DESC").all(),
          env.DB.prepare("SELECT * FROM participants").all(),
          env.DB.prepare("SELECT photo_id FROM favourites WHERE user_id = ?").bind("demo-user").all(),
          env.DB.prepare("SELECT * FROM notifications").all(),
          env.DB.prepare("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 50").all(),
          env.DB.prepare("SELECT key, value FROM policies").all(),
        ]);

        const resolveUrl = (u: string) => (u.startsWith("/media/") ? `${origin}${u}` : u);

        return json({
          events: events.results,
          photos: photos.results.map((p) => ({
            ...p,
            url: resolveUrl(String(p.url)),
          })),
          participants: participants.results,
          favouriteIds: favourites.results.map((f) => f.photo_id),
          notifications: notifications.results,
          auditLogs: auditLogs.results,
          policies: Object.fromEntries(policies.results.map((p) => [p.key, p.value === "true"])),
        });
      }

      // Join event by Event Code
      if (path === "/api/events/join" && request.method === "POST") {
        const body = (await request.json()) as { code?: string };
        const code = (body.code ?? "").trim().toUpperCase();
        if (code.length < 4) return json({ error: "Invalid Event Code" }, 400);

        const existing = await env.DB.prepare("SELECT * FROM events WHERE code = ?").bind(code).first();
        if (existing) return json({ event: existing });

        const id = `event-${code.toLowerCase()}`;
        await env.DB.prepare(
          "INSERT INTO events (id, code, title, date, category, photo_count, access_label, new_photos_count, last_updated, cover_url, avatar_url, matched_count, allow_guest_uploads, destination, nas_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
        )
          .bind(
            id,
            code,
            code === "KANKU9" ? "Kanku Pagla — Patel Family" : `Event ${code}`,
            "Today",
            "Kanku Pagla",
            64,
            "Guest Access",
            12,
            "Just joined",
            `${origin}/media/events/udaipur/udaipur-01.jpg`,
            `${origin}/media/events/udaipur/udaipur-02.jpg`,
            5,
            1,
            "Both",
            "Online"
          )
          .run();

        const created = await env.DB.prepare("SELECT * FROM events WHERE id = ?").bind(id).first();
        return json({ event: created }, 201);
      }

      // Update event settings
      const eventMatch = path.match(/^\/api\/events\/([^/]+)$/);
      if (eventMatch && request.method === "PATCH") {
        const id = eventMatch[1];
        const body = (await request.json()) as {
          title?: string;
          date?: string;
          allow_guest_uploads?: boolean;
          destination?: string;
        };
        const current = await env.DB.prepare("SELECT * FROM events WHERE id = ?").bind(id).first();
        if (!current) return json({ error: "Event not found" }, 404);
        await env.DB.prepare(
          "UPDATE events SET title = ?, date = ?, allow_guest_uploads = ?, destination = ? WHERE id = ?"
        )
          .bind(
            body.title ?? current.title,
            body.date ?? current.date,
            body.allow_guest_uploads === undefined ? current.allow_guest_uploads : body.allow_guest_uploads ? 1 : 0,
            body.destination ?? current.destination,
            id
          )
          .run();
        await writeLog(env, actorName, "event_update", "event", id, `Updated settings for ${id}`);
        return json({ ok: true });
      }

      // Upload photo (supports real multipart file upload into R2 OR JSON caption stub)
      if (path === "/api/photos" && request.method === "POST") {
        const contentType = request.headers.get("content-type") || "";
        const policyRow = await env.DB.prepare("SELECT value FROM policies WHERE key = 'auto_approve_staff'").first();
        const autoApproveStaff = policyRow ? policyRow.value === "true" : true;
        const shouldAutoApprove = actorRole === "owner" || (actorRole === "staff" && autoApproveStaff);
        const moderationStatus = shouldAutoApprove ? "approved" : "pending";
        const photoId = `up-${Date.now()}`;

        let eventId = "vidhi-raj";
        let caption = "Uploaded Moment";
        let category = "Wedding";
        let r2Key: string | null = null;
        let finalUrl = `${origin}/media/events/udaipur/udaipur-03.jpg`;
        let sizeMb = 0.2;

        if (contentType.includes("multipart/form-data")) {
          const form = await request.formData();
          const file = form.get("file");
          eventId = String(form.get("eventId") || eventId);
          caption = String(form.get("caption") || caption);
          category = String(form.get("category") || category);

          if (file instanceof File) {
            const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
            const folder = moderationStatus === "pending" ? "pending" : "events";
            r2Key = `${folder}/${eventId}/${photoId}-${safeName}`;
            await env.MEDIA_BUCKET.put(r2Key, file.stream(), {
              httpMetadata: { contentType: file.type || "image/jpeg" },
            });
            finalUrl = `${origin}/media/${r2Key}`;
            sizeMb = Number((file.size / (1024 * 1024)).toFixed(2));
          }
        } else {
          const body = (await request.json()) as {
            eventId?: string;
            caption?: string;
            category?: string;
          };
          eventId = body.eventId || eventId;
          caption = body.caption || caption;
          category = body.category || category;
        }

        await env.DB.prepare(
          "INSERT INTO photos (id, event_id, r2_key, url, caption, category, date_group, matched_face, album_pick, moderation_status, uploaded_by, counts_toward_user_quota, size_mb) VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?, ?)"
        )
          .bind(
            photoId,
            eventId,
            r2Key,
            finalUrl,
            caption,
            category,
            "Today",
            moderationStatus,
            actorName,
            shouldAutoApprove ? 0 : 1,
            sizeMb
          )
          .run();

        await writeLog(
          env,
          actorName,
          "upload",
          "photo",
          photoId,
          shouldAutoApprove ? `Published "${caption}"` : `Quarantined "${caption}" for approval`
        );

        const created = await env.DB.prepare("SELECT * FROM photos WHERE id = ?").bind(photoId).first();
        return json({ photo: created }, 201);
      }

      // Batch approve
      if (path === "/api/photos/batch-approve" && request.method === "POST") {
        await env.DB.prepare("UPDATE photos SET moderation_status = 'approved', rejection_reason = NULL WHERE moderation_status = 'pending'").run();
        await writeLog(env, actorName, "approve", "photo", "batch", "Batch approved pending uploads");
        return json({ ok: true });
      }

      // Single approve / reject / delete
      const photoAction = path.match(/^\/api\/photos\/([^/]+)\/(approve|reject)$/);
      if (photoAction && request.method === "POST") {
        const [, id, action] = photoAction;
        if (action === "approve") {
          await env.DB.prepare("UPDATE photos SET moderation_status = 'approved', rejection_reason = NULL WHERE id = ?").bind(id).run();
          await writeLog(env, actorName, "approve", "photo", id, `Approved photo ${id}`);
        } else {
          const body = (await request.json().catch(() => ({}))) as { reason?: string };
          const reason = body.reason || "Blurry / duplicate";
          await env.DB.prepare("UPDATE photos SET moderation_status = 'rejected', rejection_reason = ? WHERE id = ?").bind(reason, id).run();
          await writeLog(env, actorName, "reject", "photo", id, `Rejected photo ${id} (${reason})`);
        }
        return json({ ok: true });
      }

      const photoDel = path.match(/^\/api\/photos\/([^/]+)$/);
      if (photoDel && request.method === "DELETE") {
        const id = photoDel[1];
        const row = await env.DB.prepare("SELECT r2_key FROM photos WHERE id = ?").bind(id).first();
        if (row?.r2_key) {
          await env.MEDIA_BUCKET.delete(String(row.r2_key));
        }
        await env.DB.prepare("DELETE FROM photos WHERE id = ?").bind(id).run();
        await writeLog(env, actorName, "delete", "photo", id, `Deleted photo ${id}`);
        return json({ ok: true });
      }

      // Toggle favourite
      if (path === "/api/favourites/toggle" && request.method === "POST") {
        const body = (await request.json()) as { photoId: string };
        const existing = await env.DB.prepare("SELECT photo_id FROM favourites WHERE photo_id = ? AND user_id = 'demo-user'").bind(body.photoId).first();
        if (existing) {
          await env.DB.prepare("DELETE FROM favourites WHERE photo_id = ? AND user_id = 'demo-user'").bind(body.photoId).run();
          return json({ favourited: false });
        }
        await env.DB.prepare("INSERT INTO favourites (photo_id, user_id) VALUES (?, 'demo-user')").bind(body.photoId).run();
        return json({ favourited: true });
      }

      // Notifications mark all read
      if (path === "/api/notifications/read-all" && request.method === "POST") {
        await env.DB.prepare("UPDATE notifications SET unread = 0").run();
        return json({ ok: true });
      }

      // Participants CRUD
      if (path === "/api/participants" && request.method === "POST") {
        const body = (await request.json()) as { eventId: string; name: string; email: string; role: string };
        const id = `u-${Date.now()}`;
        const quotaMb = body.role === "Full Access" ? 5120 : 2048;
        await env.DB.prepare(
          "INSERT INTO participants (id, event_id, name, email, role, avatar_url, joined_date, photos_uploaded, used_mb, quota_mb) VALUES (?, ?, ?, ?, ?, ?, 'Today', 0, 0, ?)"
        )
          .bind(id, body.eventId, body.name, body.email, body.role, `${origin}/media/events/oberoi/oberoi-01.jpg`, quotaMb)
          .run();
        await writeLog(env, actorName, "role_change", "participant", id, `Added ${body.name} as ${body.role}`);
        return json({ id }, 201);
      }

      const partPatch = path.match(/^\/api\/participants\/([^/]+)$/);
      if (partPatch && request.method === "PATCH") {
        const id = partPatch[1];
        const body = (await request.json()) as { role?: string; quota_mb?: number | null };
        if (body.role !== undefined) {
          await env.DB.prepare("UPDATE participants SET role = ? WHERE id = ?").bind(body.role, id).run();
          await writeLog(env, actorName, "role_change", "participant", id, `Changed role to ${body.role}`);
        }
        if (body.quota_mb !== undefined) {
          await env.DB.prepare("UPDATE participants SET quota_mb = ? WHERE id = ?").bind(body.quota_mb, id).run();
          await writeLog(env, actorName, "quota_change", "user", id, `Set quota to ${body.quota_mb ?? "Unlimited"}`);
        }
        return json({ ok: true });
      }

      // Policies
      if (path === "/api/policies" && request.method === "PATCH") {
        const body = (await request.json()) as Record<string, boolean>;
        for (const [k, v] of Object.entries(body)) {
          await env.DB.prepare("INSERT INTO policies (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value")
            .bind(k, v ? "true" : "false")
            .run();
        }
        return json({ ok: true });
      }

      return json({ error: "Not found" }, 404);
    } catch (err) {
      return json({ error: err instanceof Error ? err.message : "Server error" }, 500);
    }
  },
};
