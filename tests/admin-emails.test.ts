import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import type { AppUser } from "@/server/auth";

const { getUserMock } = vi.hoisted(() => ({
  getUserMock: vi.fn<() => Promise<AppUser | null>>(),
}));

vi.mock("next/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/server")>();
  return { ...actual, connection: vi.fn(async () => {}) };
});

vi.mock("@/server/auth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/server/auth")>();
  return { ...actual, getUser: getUserMock };
});

import { GET } from "@/app/admin/emails/route";
import { getRepo } from "@/server/repo";

describe("GET /admin/emails", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    getUserMock.mockReset();
  });

  it("returns 404 for unauthenticated users", async () => {
    getUserMock.mockResolvedValue(null);
    const res = await GET(new NextRequest("http://localhost/admin/emails"));
    expect(res.status).toBe(404);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(await res.text()).toBe("");
  });

  it("returns 404 for signed-in non-admin users", async () => {
    vi.stubEnv("ADMIN_EMAILS", "admin@example.com");
    getUserMock.mockResolvedValue({ id: "u-1", demo: false, label: "regular@example.com" });
    const res = await GET(new NextRequest("http://localhost/admin/emails"));
    expect(res.status).toBe(404);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(await res.text()).toBe("");
  });

  it("exports CSV by default for admins with strict no-store headers", async () => {
    vi.stubEnv("ADMIN_EMAILS", "admin@example.com");
    getUserMock.mockResolvedValue({ id: "u-admin", demo: false, label: "admin@example.com" });
    const spy = vi.spyOn(getRepo(), "listUserEmails").mockResolvedValue([
      { email: "b@example.com", createdAt: "2026-12-02T00:00:00.000Z" },
      { email: "a@example.com", createdAt: "2026-12-01T00:00:00.000Z" },
    ]);
    try {
      const res = await GET(new NextRequest("http://localhost/admin/emails"));
      expect(res.status).toBe(200);
      expect(res.headers.get("Content-Type")).toBe("text/csv; charset=utf-8");
      expect(res.headers.get("Content-Disposition")).toMatch(/^attachment; filename="user-emails-\d{4}-\d{2}-\d{2}\.csv"$/);
      expect(res.headers.get("Cache-Control")).toBe("no-store");
      expect(res.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
      expect(res.headers.get("X-Export-Count")).toBe("2");
      expect(await res.text()).toBe(
        "email,created_at\r\na@example.com,2026-12-01T00:00:00.000Z\r\nb@example.com,2026-12-02T00:00:00.000Z\r\n",
      );
    } finally {
      spy.mockRestore();
    }
  });

  it("exports plain text when ?format=txt is requested by an admin", async () => {
    vi.stubEnv("ADMIN_EMAILS", "admin@example.com");
    getUserMock.mockResolvedValue({ id: "u-admin", demo: false, label: "admin@example.com" });
    const spy = vi.spyOn(getRepo(), "listUserEmails").mockResolvedValue([
      { email: "a@example.com", createdAt: "2026-12-01T00:00:00.000Z" },
      { email: "b@example.com", createdAt: "2026-12-02T00:00:00.000Z" },
    ]);
    try {
      const res = await GET(new NextRequest("http://localhost/admin/emails?format=txt"));
      expect(res.status).toBe(200);
      expect(res.headers.get("Content-Type")).toBe("text/plain; charset=utf-8");
      expect(res.headers.get("Content-Disposition")).toMatch(/^attachment; filename="user-emails-\d{4}-\d{2}-\d{2}\.txt"$/);
      expect(res.headers.get("X-Export-Count")).toBe("2");
      expect(await res.text()).toBe("a@example.com\nb@example.com\n");
    } finally {
      spy.mockRestore();
    }
  });
});
