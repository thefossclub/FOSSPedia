import { describe, expect, it } from "bun:test";

import { getProfile, updateProfile, type ProfileStore } from "@/lib/profile";
import { updateProfileSchema } from "@/lib/validation";

type FakeUserRow = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: "USER" | "ADMIN";
  passwordHash: string | null;
  emailVerified: Date | null;
  createdAt: Date;
};

function createFakeDb(initialUsers: FakeUserRow[] = []) {
  const users = new Map(initialUsers.map((user) => [user.id, { ...user }]));

  const db: ProfileStore = {
    user: {
      findUnique: async ({ where }) => {
        const user = users.get(where.id);
        return user ? { ...user } : null;
      },
      update: async ({ where, data }) => {
        const existing = users.get(where.id);
        if (!existing) {
          throw Object.assign(new Error("Record not found"), { code: "P2025" });
        }
        const updated = { ...existing, name: data.name };
        users.set(where.id, updated);
        return { ...updated };
      },
    },
  };

  return { db, users };
}

const passwordUser: FakeUserRow = {
  id: "u1",
  name: "Michael Scott",
  email: "michael@example.com",
  image: null,
  role: "USER",
  passwordHash: "$2a$10$hashedpassword",
  emailVerified: null,
  createdAt: new Date("2026-01-01T00:00:00Z"),
};

const oauthUser: FakeUserRow = {
  id: "u2",
  name: "Dwight Schrute",
  email: "dwight@example.com",
  image: "https://avatars.example.com/u2.png",
  role: "USER",
  passwordHash: null,
  emailVerified: new Date("2026-01-02T00:00:00Z"),
  createdAt: new Date("2026-01-02T00:00:00Z"),
};

describe("getProfile", () => {
  it("returns profile fields with hasPassword true and omits passwordHash", async () => {
    const { db } = createFakeDb([passwordUser]);

    const profile = await getProfile(db, "u1");
    expect(profile).toEqual({
      id: "u1",
      name: "Michael Scott",
      email: "michael@example.com",
      image: null,
      role: "USER",
      hasPassword: true,
      emailVerified: null,
      createdAt: passwordUser.createdAt,
    });
    expect("passwordHash" in (profile ?? {})).toBe(false);
  });

  it("sets hasPassword to false for passwordless OAuth accounts", async () => {
    const { db } = createFakeDb([oauthUser]);

    const profile = await getProfile(db, "u2");
    expect(profile?.hasPassword).toBe(false);
    expect(profile?.image).toBe("https://avatars.example.com/u2.png");
    expect("passwordHash" in (profile ?? {})).toBe(false);
  });

  it("returns null when the user does not exist", async () => {
    const { db } = createFakeDb([passwordUser]);
    expect(await getProfile(db, "missing")).toBeNull();
  });
});

describe("updateProfile", () => {
  it("updates name and preserves other user fields without exposing passwordHash", async () => {
    const { db, users } = createFakeDb([passwordUser]);

    const updated = await updateProfile(db, "u1", {
      name: "Michael Gary Scott",
    });
    expect(updated).toEqual({
      id: "u1",
      name: "Michael Gary Scott",
      email: "michael@example.com",
      image: null,
      role: "USER",
      hasPassword: true,
      emailVerified: null,
      createdAt: passwordUser.createdAt,
    });
    expect("passwordHash" in (updated ?? {})).toBe(false);
    expect(users.get("u1")?.name).toBe("Michael Gary Scott");
    expect(users.get("u1")?.passwordHash).toBe("$2a$10$hashedpassword");
  });

  it("returns null on Prisma P2025 record-not-found errors", async () => {
    const { db } = createFakeDb();
    expect(
      await updateProfile(db, "missing", { name: "Creed Bratton" })
    ).toBeNull();
  });

  it("rethrows unexpected database errors", async () => {
    const failingDb: ProfileStore = {
      user: {
        findUnique: async () => null,
        update: async () => {
          throw new Error("Connection lost");
        },
      },
    };

    await expect(
      updateProfile(failingDb, "u1", { name: "Michael Scott" })
    ).rejects.toThrow("Connection lost");
  });
});

describe("updateProfileSchema", () => {
  it("trims whitespace around valid names", () => {
    const parsed = updateProfileSchema.safeParse({ name: "  Jim Halpert  " });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data).toEqual({ name: "Jim Halpert" });
    }
  });

  it("rejects names shorter than 2 characters after trimming", () => {
    expect(updateProfileSchema.safeParse({ name: " J " }).success).toBe(false);
    expect(updateProfileSchema.safeParse({ name: "   " }).success).toBe(false);
  });

  it("rejects names longer than 80 characters", () => {
    expect(
      updateProfileSchema.safeParse({ name: "a".repeat(81) }).success
    ).toBe(false);
  });

  it("rejects unexpected fields such as role or email", () => {
    expect(
      updateProfileSchema.safeParse({ name: "Pam Beesly", role: "ADMIN" })
        .success
    ).toBe(false);
    expect(
      updateProfileSchema.safeParse({
        name: "Pam Beesly",
        email: "toby@example.com",
      }).success
    ).toBe(false);
  });
});
