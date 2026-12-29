/// <reference types="jest" />
import { MockRepository, type StorageAdapter } from "@purusharth/shared";

class AsyncMemoryStorage implements StorageAdapter {
  private readonly map = new Map<string, string>();
  async getItem(key: string): Promise<string | null> {
    return this.map.get(key) ?? null;
  }
  async setItem(key: string, value: string): Promise<void> {
    this.map.set(key, value);
  }
}

describe("Mobile Slice 2 MockRepository", () => {
  it("persists joined events and markAllNotificationsRead via async storage", async () => {
    const storage = new AsyncMemoryStorage();
    const repo1 = new MockRepository(storage);

    const joined = await repo1.joinEventByCode("kanku9");
    expect(joined?.code).toBe("KANKU9");

    await repo1.markAllNotificationsRead();

    const repo2 = new MockRepository(storage);
    const events = await repo2.listEvents();
    const notifs = await repo2.listNotifications();

    expect(events.some((e) => e.code === "KANKU9")).toBe(true);
    expect(notifs.every((n) => !n.unread)).toBe(true);
  });
});
