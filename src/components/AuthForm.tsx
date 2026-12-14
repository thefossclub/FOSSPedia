"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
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

  //email verification step (shown after registering, or when an unverified account tries to log in).
  const [verifying, setVerifying] = useState(false);
  const [code, setCode] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const isRegister = mode === "register";
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function signIn() {
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) {
      setError(data.error ?? "Something went wrong");
      return;
    }
    router.push(nextPath);
    router.refresh();
  }

  async function requestCode() {
    const response = await fetch("/api/auth/resend-verification", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = (await response.json()) as {
      error?: string;
      retryAfterSeconds?: number;
    };
    if (response.ok) {
      setNotice(`We sent a 6-digit code to ${email}.`);
      setCooldown(60);
    } else {
      setNotice(null);
      setError(data.error ?? "Could not send the code");
      if (data.retryAfterSeconds) setCooldown(data.retryAfterSeconds);
    }
  }

  async function handleVerify(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const response = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Verification failed");
        return;
      }
      await signIn();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    setError(null);
    setNotice(null);
    try {
      await requestCode();
    } catch {
      setError("Network error. Please try again.");
    }
  }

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

      const data = (await response.json()) as {
        error?: string;
        code?: string;
        verificationRequired?: boolean;
        emailSent?: boolean;
      };

      if (response.status === 403 && data.code === "EMAIL_NOT_VERIFIED") {
        setVerifying(true);
        await requestCode();
        return;
      }
      if (!response.ok) {
        setError(data.error ?? "Something went wrong");
        return;
      }
      if (data.verificationRequired) {
        setVerifying(true);
        if (data.emailSent) {
          setNotice(`We sent a 6-digit code to ${email}.`);
          setCooldown(60);
        } else {
          setError("We couldn't send the email. Tap “Resend code” to retry.");
        }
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

  if (verifying) {
    return (
      <div className="mx-auto w-full max-w-md">
        <div className="card">
          <h1 className="text-2xl font-bold tracking-tight">
            Verify your email
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Enter the 6-digit code we emailed to {email}. It expires in 10
            minutes.
          </p>

          <form onSubmit={handleVerify} className="mt-6 space-y-4">
            <div>
              <label className="label" htmlFor="code">
                Verification code
              </label>
              <input
                id="code"
                className="input text-center text-xl tracking-[0.5em]"
                value={code}
                onChange={(event) =>
                  setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
                }
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
              />
            </div>

            {notice && !error && (
              <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700 ring-1 ring-inset ring-emerald-200">
                {notice}
              </p>
            )}
            {error && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-inset ring-red-200"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              className="btn-primary w-full"
              disabled={loading || code.length !== 6}
            >
              {loading ? "Please wait…" : "Verify and continue"}
            </button>
          </form>

          <button
            type="button"
            onClick={handleResend}
            disabled={cooldown > 0}
            className="btn-secondary mt-3 w-full"
          >
            {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
          </button>
        </div>
      </div>
    );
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
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-inset ring-red-200">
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
          <span className="h-px flex-1 bg-border" aria-hidden="true" />
          <span className="text-xs uppercase tracking-wide text-slate-500">
            or
          </span>
          <span className="h-px flex-1 bg-border" aria-hidden="true" />
        </div>

        {oauthError && !error && (
          <p
            role="alert"
            className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-inset ring-red-200"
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
                className="font-semibold text-brand-600 hover:underline"
              >
                Log in
              </Link>
            </>
          ) : (
            <>
              New here?{" "}
              <Link
                href="/register"
                className="font-semibold text-brand-600 hover:underline"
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
