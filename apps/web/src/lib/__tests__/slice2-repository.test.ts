import { describe, expect, it } from "vitest";
import { InMemoryStorageAdapter, MockRepository } from "@purusharth/shared";

describe("Slice 2 MockRepository (Events, Join, Notifications)", () => {
  it("lists public portfolio events separately from private events", async () => {
    const repo = new MockRepository();
    const all = await repo.listEvents();
    const pub = await repo.listPublicEvents();

    expect(all.some((e) => e.code === "OXSUB0")).toBe(true);
    expect(pub.every((e) => e.isPublic)).toBe(true);
    expect(pub.some((e) => e.code === "OXSUB0")).toBe(false);
  });

  it("joins an event by Event Code and persists across repository reload", async () => {
    const storage = new InMemoryStorageAdapter();
    const repo1 = new MockRepository(storage);

    expect(await repo1.joinEventByCode("ab")).toBeNull();
    const joined = await repo1.joinEventByCode("kanku9");
    expect(joined?.code).toBe("KANKU9");
    expect(joined?.title).toBe("Kanku Pagla — Patel Family");

    const repo2 = new MockRepository(storage);
    const eventsAfterReload = await repo2.listEvents();
    expect(eventsAfterReload.some((e) => e.code === "KANKU9")).toBe(true);
  });

  it("persists single-read and mark-all-read notification states", async () => {
    const storage = new InMemoryStorageAdapter();
    const repo1 = new MockRepository(storage);

    const initial = await repo1.listNotifications();
    expect(initial.filter((n) => n.unread).length).toBe(3);

    await repo1.markNotificationRead("n1");
    const repo2 = new MockRepository(storage);
    const afterOne = await repo2.listNotifications();
    expect(afterOne.filter((n) => n.unread).length).toBe(2);

    await repo2.markAllNotificationsRead();
    const repo3 = new MockRepository(storage);
    const afterAll = await repo3.listNotifications();
    expect(afterAll.filter((n) => n.unread).length).toBe(0);
  });
});
