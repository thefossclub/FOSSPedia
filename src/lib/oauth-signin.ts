// Resolves an OAuth sign-in to a local user: reuses a stored provider link,
// links a verified provider email to an existing local account, or creates a user.

import type { PrismaClient } from "@prisma/client";

import type { OAuthProfile } from "@/lib/oauth";

export type OAuthSigninResult =
  { ok: true; userId: string } | { ok: false; code: "email_missing" };

export function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { code?: unknown }).code === "P2002"
  );
}

/** Create the provider link, or return the one a parallel request already made. */
async function linkAccount(
  db: PrismaClient,
  provider: string,
  providerAccountId: string,
  userId: string
): Promise<string> {
  const where = {
    provider_providerAccountId: { provider, providerAccountId },
  };
  try {
    await db.oAuthAccount.create({
      data: { provider, providerAccountId, userId },
    });
    return userId;
  } catch (error) {
    if (!isUniqueConstraintError(error)) throw error;
    const raced = await db.oAuthAccount.findUnique({
      where,
      select: { userId: true },
    });
    if (!raced) throw error;
    return raced.userId;
  }
}

async function claimUnverifiedAccount(
  db: PrismaClient,
  user: { id: string; emailVerified: Date | null }
): Promise<void> {
  if (user.emailVerified) return;
  await db.user.update({
    where: { id: user.id },
    data: { emailVerified: new Date(), passwordHash: null },
  });
  await db.emailVerification.deleteMany({ where: { userId: user.id } });
}

/**
 * Resolve the local user for an OAuth sign-in. Repeated sign-ins reuse the stored
 * provider account. An existing local account is linked only when the provider has
 * verified that the same email belongs to this account. New users get a regular USER
 * profile with the provider display name and avatar; existing fields are kept.
 */
export async function resolveOAuthUser(
  db: PrismaClient,
  provider: string,
  profile: OAuthProfile
): Promise<OAuthSigninResult> {
  const providerAccountId = String(profile.id);

  const existingAccount = await db.oAuthAccount.findUnique({
    where: { provider_providerAccountId: { provider, providerAccountId } },
    select: { userId: true },
  });
  if (existingAccount) return { ok: true, userId: existingAccount.userId };

  const email = profile.verifiedEmail;
  if (!email) return { ok: false, code: "email_missing" };

  const existingUser = await db.user.findUnique({
    where: { email },
    select: { id: true, emailVerified: true },
  });
  if (existingUser) {
    const userId = await linkAccount(
      db,
      provider,
      providerAccountId,
      existingUser.id
    );
    await claimUnverifiedAccount(db, existingUser);
    return { ok: true, userId };
  }

  try {
    const created = await db.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          name: profile.name ?? profile.login ?? email.split("@")[0],
          passwordHash: null,
          image: profile.avatarUrl,
          // it has already verified for the address.
          emailVerified: new Date(),
          role: "USER",
        },
        select: { id: true },
      });
      await tx.oAuthAccount.create({
        data: { provider, providerAccountId, userId: user.id },
      });
      return user;
    });
    return { ok: true, userId: created.id };
  } catch (error) {
    if (!isUniqueConstraintError(error)) throw error;
    // A concurrent registration claimed the email; link to that account instead.
    const racedUser = await db.user.findUnique({
      where: { email },
      select: { id: true, emailVerified: true },
    });
    if (!racedUser) throw error;
    const userId = await linkAccount(
      db,
      provider,
      providerAccountId,
      racedUser.id
    );
    await claimUnverifiedAccount(db, racedUser);
    return { ok: true, userId };
  }
}
