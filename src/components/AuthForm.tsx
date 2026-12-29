"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { FaGithub, FaGoogle } from "react-icons/fa";

type Mode = "login" | "register";

const OAUTH_PROVIDERS = [
  { id: "github", label: "GitHub", Icon: FaGithub },
  { id: "google", label: "Google", Icon: FaGoogle },
];

const OAUTH_ERRORS: Record<string, string> = {
  github_denied: "GitHub sign-in was cancelled.",
  github_state: "The sign-in request could not be verified. Please try again.",
  github_unconfigured: "GitHub sign-in is not configured on this server.",
  github_email_missing:
    "Your GitHub account has no verified email address. Add one on GitHub, or use email and password instead.",
  github_failed: "Could not sign in with GitHub. Please try again.",
  google_denied: "Google sign-in was cancelled.",
  google_state: "The sign-in request could not be verified. Please try again.",
  google_unconfigured: "Google sign-in is not configured on this server.",
  google_email_missing:
    "Your Google account has no verified email address, so it cannot be used to sign in.",
  google_failed: "Could not sign in with Google. Please try again.",
};

function getSafeRedirectPath(nextPath: string | null): string {
  const fallback = "/";

  if (
    !nextPath ||
    !nextPath.startsWith("/") ||
    nextPath.startsWith("//") ||
    nextPath.includes("\\")
  ) {
    return fallback;
  }

  try {
    const base = new URL("https://redirect-validation.invalid");
    const target = new URL(nextPath, base);

    if (target.origin !== base.origin) {
      return fallback;
    }

    return target.pathname + target.search + target.hash;
  } catch {
    return fallback;
  }
}

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = getSafeRedirectPath(searchParams.get("next"));
  const oauthError = OAUTH_ERRORS[searchParams.get("error") ?? ""] ?? null;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const isRegister = mode === "register";
  const [showPassword, setShowPassword] = useState(false);
  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isRegister ? { name, email, password } : { email, password }
        ),
      });

      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Something went wrong");
        return;
      }

      router.push(nextPath);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <div className="card">
        <h1 className="text-2xl font-bold tracking-tight">
          {isRegister ? "Create your account" : "Welcome back"}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {isRegister
            ? "Join quizzes and track your rank on the leaderboard."
            : "Log in to take part in live quizzes."}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {isRegister && (
            <div>
              <label className="label" htmlFor="name">
                Name
              </label>
              <input
                id="name"
                className="input"
                value={name}
                onChange={(event) => setName(event.target.value)}
                autoComplete="name"
                required
              />
            </div>
          )}

          <div>
            <label className="label" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              type="email"
              className="input"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <div>
            <label className="label" htmlFor="password">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                className="input pr-10"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={isRegister ? "new-password" : "current-password"}
                minLength={isRegister ? 8 : undefined}
                required
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-500 hover:text-slate-700 focus:outline-none"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}
              </button>
            </div>

            {isRegister && (
              <p className="mt-1 text-xs text-slate-500">
                At least 8 characters.
              </p>
            )}
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200 ring-inset">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="btn-primary w-full"
            disabled={loading}
          >
            {loading
              ? "Please wait…"
              : isRegister
                ? "Create account"
                : "Log in"}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <span className="bg-border h-px flex-1" aria-hidden="true" />
          <span className="text-xs tracking-wide text-slate-500 uppercase">
            or
          </span>
          <span className="bg-border h-px flex-1" aria-hidden="true" />
        </div>

        {oauthError && !error && (
          <p
            role="alert"
            className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200 ring-inset"
          >
            {oauthError}
          </p>
        )}

        {OAUTH_PROVIDERS.map(({ id, label, Icon }) => (
          <a
            key={id}
            href={`/api/auth/${id}?from=${isRegister ? "/register" : "/login"}${
              nextPath !== "/" ? `&next=${encodeURIComponent(nextPath)}` : ""
            }`}
            className="btn-secondary mt-2 w-full"
          >
            <Icon aria-hidden="true" />
            Sign in with {label}
          </a>
        ))}

        <p className="mt-4 text-center text-sm text-slate-500">
          {isRegister ? (
            <>
              Already have an account?{" "}
              <Link
                href="/login"
                className="text-brand-600 font-semibold hover:underline"
              >
                Log in
              </Link>
            </>
          ) : (
            <>
              New here?{" "}
              <Link
                href="/register"
                className="text-brand-600 font-semibold hover:underline"
              >
                Create an account
              </Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
