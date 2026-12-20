import { describe, expect, it } from "bun:test";

import type { PrismaClient } from "@prisma/client";

import { isUniqueConstraintError, resolveOAuthUser } from "@/lib/oauth-signin";

type FakeUser = {
  id: string;
  email: string;
  name: string;
  passwordHash: string | null;
  image: string | null;
  emailVerified?: Date | null;
  role: "USER" | "ADMIN";
};

type FakeAccount = {
  provider: string;
  providerAccountId: string;
  userId: string;
};

function uniqueError() {
  return Object.assign(new Error("Unique constraint failed"), {
    code: "P2002",
  });
}

function createFakeDb(
  options: { emailRace?: boolean; accountRace?: boolean } = {}
) {
  const users = new Map<string, FakeUser>();
  const accounts = new Map<string, FakeAccount>();
  let counter = 0;
  const accountKey = (provider: string, providerAccountId: string) =>
    `${provider}:${providerAccountId}`;

  const db = {
    oAuthAccount: {
      findUnique: async ({
        where,
      }: {
        where: {
          provider_providerAccountId: {
            provider: string;
            providerAccountId: string;
          };
        };
      }) =>
        accounts.get(
          accountKey(
            where.provider_providerAccountId.provider,
            where.provider_providerAccountId.providerAccountId
          )
        ) ?? null,
      create: async ({ data }: { data: FakeAccount }) => {
        if (accounts.has(accountKey(data.provider, data.providerAccountId))) {
          throw uniqueError();
        }
        if (options.accountRace) {
          options.accountRace = false;
          accounts.set(accountKey(data.provider, data.providerAccountId), data);
          throw uniqueError();
        }
        accounts.set(accountKey(data.provider, data.providerAccountId), data);
        return data;
      },
    },
    user: {
      findUnique: async ({
        where,
      }: {
        where: { id?: string; email?: string };
      }) => {
        if (where.id) return users.get(where.id) ?? null;
        return (
          [...users.values()].find((user) => user.email === where.email) ?? null
        );
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: Partial<FakeUser>;
      }) => {
        const user = users.get(where.id);
        if (!user) throw new Error("not found");
        Object.assign(user, data);
        return user;
      },
      create: async ({ data }: { data: Omit<FakeUser, "id"> }) => {
        if ([...users.values()].some((user) => user.email === data.email)) {
          throw uniqueError();
        }
        if (options.emailRace) {
          options.emailRace = false;
          const raced: FakeUser = { id: "raced-user", ...data };
          users.set(raced.id, raced);
          throw uniqueError();
        }
        const user: FakeUser = { id: `user-${++counter}`, ...data };
        users.set(user.id, user);
        return user;
      },
    },
    emailVerification: {
      deleteMany: async () => ({ count: 0 }),
    },
    $transaction: async (fn: (tx: unknown) => Promise<unknown>) => fn(db),
  };

  return {
    db: db as unknown as PrismaClient,
    users,
    accounts,
    addUser(user: FakeUser) {
      users.set(user.id, user);
    },
    addAccount(account: FakeAccount) {
      accounts.set(
        accountKey(account.provider, account.providerAccountId),
        account
      );
    },
  };
}

const localUser = {
  id: "u1",
  email: "octocat@example.com",
  name: "Local Name",
  passwordHash: "hash",
  image: null,
  emailVerified: new Date("2026-11-17"),
  role: "USER" as const,
};

const profile = {
  id: 42,
  login: "octocat",
  name: "The Octocat",
  avatarUrl: "https://avatars.example.com/octocat.png",
  verifiedEmail: "octocat@example.com",
};

describe("isUniqueConstraintError", () => {
  it("matches prisma P2002 errors only", () => {
    expect(isUniqueConstraintError(uniqueError())).toBe(true);
    expect(isUniqueConstraintError(new Error("P2002 as text"))).toBe(false);
    expect(isUniqueConstraintError(undefined)).toBe(false);
  });
});

describe("resolveOAuthUser", () => {
  it("reuses an existing provider account without writing anything", async () => {
    const fake = createFakeDb();
    fake.addUser(localUser);
    fake.addAccount({
      provider: "github",
      providerAccountId: "42",
      userId: "u1",
    });

    expect(await resolveOAuthUser(fake.db, "github", profile)).toEqual({
      ok: true,
      userId: "u1",
    });
    expect(fake.users.size).toBe(1);
    expect(fake.accounts.size).toBe(1);
  });

  it("links an existing local account and keeps its profile fields", async () => {
    const fake = createFakeDb();
    fake.addUser(localUser);

    expect(await resolveOAuthUser(fake.db, "github", profile)).toEqual({
      ok: true,
      userId: "u1",
    });
    expect([...fake.accounts.values()]).toEqual([
      { provider: "github", providerAccountId: "42", userId: "u1" },
    ]);
    const user = fake.users.get("u1");
    expect(user?.name).toBe("Local Name");
    expect(user?.passwordHash).toBe("hash");
    expect(user?.image).toBeNull();
  });

  it("claims an unverified local account: drops its password and verifies it", async () => {
    const fake = createFakeDb();
    fake.addUser({ ...localUser, emailVerified: null });
    expect(await resolveOAuthUser(fake.db, "github", profile)).toEqual({
      ok: true,
      userId: "u1",
    });
    const user = fake.users.get("u1");
    expect(user?.passwordHash).toBeNull();
    expect(user?.emailVerified).toBeInstanceOf(Date);
    expect(user?.name).toBe("Local Name");
  });

  it("creates a new user with provider profile data and no password", async () => {
    const fake = createFakeDb();

    expect(await resolveOAuthUser(fake.db, "github", profile)).toEqual({
      ok: true,
      userId: "user-1",
    });
    expect(fake.users.get("user-1")).toEqual({
      id: "user-1",
      email: "octocat@example.com",
      name: "The Octocat",
      passwordHash: null,
      image: "https://avatars.example.com/octocat.png",
      emailVerified: expect.any(Date),
      role: "USER",
    });
    expect([...fake.accounts.values()]).toEqual([
      { provider: "github", providerAccountId: "42", userId: "user-1" },
    ]);
  });

  it("falls back to the provider username, then to the email local part", async () => {
    const fake = createFakeDb();

    await resolveOAuthUser(fake.db, "github", { ...profile, name: null });
    expect(fake.users.get("user-1")?.name).toBe("octocat");

    const other = createFakeDb();
    await resolveOAuthUser(other.db, "google", {
      id: "google-sub-2",
      name: null,
      avatarUrl: null,
      verifiedEmail: "noname@example.com",
    });
    expect(other.users.get("user-1")?.name).toBe("noname");
  });

  it("keeps google and github identities for the same email apart", async () => {
    const fake = createFakeDb();

    const google = await resolveOAuthUser(fake.db, "google", {
      id: "same-email",
      name: "Google User",
      avatarUrl: null,
      verifiedEmail: "shared@example.com",
    });
    const github = await resolveOAuthUser(fake.db, "github", {
      id: "same-email",
      name: "GitHub User",
      avatarUrl: null,
      verifiedEmail: "shared@example.com",
    });

    // Same email, so both land on one local user, but each provider keeps its own row.
    expect(google.ok && github.ok && google.userId === github.userId).toBe(
      true
    );
    expect(fake.users.size).toBe(1);
    expect(fake.accounts.size).toBe(2);
  });

  it("fails safely and writes nothing without a verified email", async () => {
    const fake = createFakeDb();
    fake.addUser(localUser);

    expect(
      await resolveOAuthUser(fake.db, "github", {
        ...profile,
        verifiedEmail: null,
      })
    ).toEqual({ ok: false, code: "email_missing" });
    expect(fake.users.size).toBe(1);
    expect(fake.accounts.size).toBe(0);
  });

  it("links to the account of a concurrent registration that claimed the email", async () => {
    const fake = createFakeDb({ emailRace: true });

    expect(await resolveOAuthUser(fake.db, "github", profile)).toEqual({
      ok: true,
      userId: "raced-user",
    });
    expect([...fake.accounts.values()]).toEqual([
      { provider: "github", providerAccountId: "42", userId: "raced-user" },
    ]);
  });

  it("recovers when a concurrent sign-in already created the provider account", async () => {
    // accountRace: create() throws P2002 while inserting, like a parallel request winning
    const fake = createFakeDb({ accountRace: true });
    fake.addUser(localUser);

    expect(await resolveOAuthUser(fake.db, "github", profile)).toEqual({
      ok: true,
      userId: "u1",
    });
    expect(fake.accounts.size).toBe(1);
  });
});
