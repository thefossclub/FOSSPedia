import type { Prisma } from "@prisma/client";

import type { UpdateProfileInput } from "@/lib/validation";

const PROFILE_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  image: true,
  role: true,
  passwordHash: true,
  emailVerified: true,
  createdAt: true,
} as const satisfies Prisma.UserSelect;

type ProfileUserRow = Prisma.UserGetPayload<{
  select: typeof PROFILE_USER_SELECT;
}>;

export type ProfileUser = Omit<ProfileUserRow, "passwordHash"> & {
  hasPassword: boolean;
};

export type ProfileStore = {
  user: {
    findUnique(args: {
      where: { id: string };
      select: typeof PROFILE_USER_SELECT;
    }): Promise<ProfileUserRow | null>;
    update(args: {
      where: { id: string };
      data: { name: string };
      select: typeof PROFILE_USER_SELECT;
    }): Promise<ProfileUserRow>;
  };
};

function toProfileUser(row: ProfileUserRow): ProfileUser {
  const { passwordHash, ...rest } = row;
  return {
    ...rest,
    hasPassword: Boolean(passwordHash),
  };
}

function isNotFoundError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2025"
  );
}

/** Read a user's public profile fields without exposing passwordHash. */
export async function getProfile(
  db: ProfileStore,
  userId: string
): Promise<ProfileUser | null> {
  const row = await db.user.findUnique({
    where: { id: userId },
    select: PROFILE_USER_SELECT,
  });
  return row ? toProfileUser(row) : null;
}

/** Update mutable profile fields and return the updated profile, or null if missing. */
export async function updateProfile(
  db: ProfileStore,
  userId: string,
  data: UpdateProfileInput
): Promise<ProfileUser | null> {
  try {
    const row = await db.user.update({
      where: { id: userId },
      data: { name: data.name },
      select: PROFILE_USER_SELECT,
    });
    return toProfileUser(row);
  } catch (error) {
    if (isNotFoundError(error)) return null;
    throw error;
  }
}
