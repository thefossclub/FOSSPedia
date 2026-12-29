"use client";

import { useState, useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion as m, AnimatePresence } from "framer-motion";
import { Menu, X, Moon, Sun, LogIn, LogOut } from "lucide-react";
import { useTheme } from "next-themes";
import type { SessionPayload } from "@/lib/auth";

export interface NavbarProps {
  activeSection?: string;
  session?: SessionPayload | null;
}

// Lenis-compatible scroll listener using window scroll
function useLenis(callback: (lenis: { scroll: number }) => void) {
  useEffect(() => {
    const handleScroll = () => {
      callback({ scroll: window.scrollY });
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, [callback]);
}

const NAV_LINKS = [
  { name: "Home", href: "/" },
  { name: "Dashboard", href: "/dashboard" },
  { name: "Leaderboard", href: "/leaderboard" },
];

export default function Navbar({ activeSection, session }: NavbarProps) {
  const pathname = usePathname();
  const [menu, setMenu] = useState({ path: pathname, open: false });
  const [scrolled, setScrolled] = useState(false);
  const { setTheme, resolvedTheme } = useTheme();
  // False during SSR/first render, true once hydrated — avoids a theme mismatch.
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  // Deriving open state from pathname closes the mobile menu on route change.
  const isOpen = menu.path === pathname && menu.open;
  const isDark = mounted && resolvedTheme === "dark";

  useLenis((lenis) => {
    const shouldBeScrolled = lenis.scroll > 50;
    if (shouldBeScrolled !== scrolled) {
      setScrolled(shouldBeScrolled);
    }
  });

  const toggleMenu = () => {
    setMenu({ path: pathname, open: !isOpen });
  };

  const toggleTheme = () => {
    setTheme(resolvedTheme === "dark" ? "light" : "dark");
  };

  const navLinks =
    session?.role === "ADMIN"
      ? [...NAV_LINKS, { name: "Admin", href: "/admin" }]
      : NAV_LINKS;

  const isActive = (link: { name: string; href: string }) => {
    if (activeSection) {
      return activeSection.toLowerCase() === link.name.toLowerCase();
    }
    if (link.href === "/") {
      return pathname === "/";
    }
    return pathname === link.href || pathname.startsWith(`${link.href}/`);
  };

  // Get navbar background based on scroll and theme
  // Glassmorphism: translucent tint + strong backdrop blur so the content
  // scrolling behind the bar shows up as a real gaussian blur.
  const getNavbarBg = () => {
    if (scrolled) {
      return isDark
        ? "bg-black/60 border-white/15 shadow-md backdrop-blur-xl backdrop-saturate-150"
        : "bg-white/70 border-gray-200/70 shadow-md backdrop-blur-xl backdrop-saturate-150";
    }
    return isDark
      ? "bg-gray-950/40 backdrop-blur-xl backdrop-saturate-150"
      : "bg-white/60 backdrop-blur-xl backdrop-saturate-150";
  };

  // Get text color based on theme
  const getTextColor = (active: boolean) => {
    if (active) return "text-green-500 font-semibold";
    return isDark ? "text-white" : "text-gray-900";
  };

  // Get hover text color
  const getHoverClass = () => {
    return "hover:text-green-500 transition-colors";
  };

  return (
    <>
      <AnimatePresence>
        <m.header
          className={`fixed top-0 right-0 left-0 z-50 transition-all duration-300 ${scrolled ? "py-2" : "py-3"}`}
          initial={{ y: -100 }}
          animate={{ y: 0 }}
          transition={{ duration: 0.5 }}
          style={{
            willChange: "transform",
            transform: "translateZ(0)",
            backfaceVisibility: "hidden",
          }}
        >
          <m.div
            className={`container mx-auto transition-all duration-300 ${
              scrolled
                ? `mx-4 rounded-full border px-4 py-2 ${getNavbarBg()}`
                : `px-4 ${getNavbarBg()}`
            }`}
          >
            <nav className="flex items-center justify-between">
              {/* Logo and Title - left aligned */}
              <div className="flex min-w-0 flex-1 items-center justify-start">
                <Link href="/" className="flex min-w-0 items-center space-x-3">
                  <div className="glow-effect-green flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/LogoFOSS.webp"
                      alt="FOSS Club"
                      className="h-8 w-8 rounded-sm object-contain"
                    />
                  </div>
                  <span
                    className={`z-50 truncate text-lg font-bold tracking-tight ${isDark ? "text-white" : "text-gray-900"}`}
                  >
                    FossPedia
                  </span>
                </Link>
              </div>

              {/* Desktop Navigation - centered */}
              <ul className="hidden flex-1 items-center justify-center space-x-6 md:flex">
                {navLinks.map((link) => {
                  const active = isActive(link);
                  return (
                    <li key={link.name}>
                      <Link
                        href={link.href}
                        className={`relative text-sm font-medium transition-colors ${getTextColor(active)} ${getHoverClass()}`}
                      >
                        {link.name}
                        {active && (
                          <m.span
                            className="bg-gradient-green absolute right-0 -bottom-1 left-0 h-0.5"
                            layoutId="navbar-indicator"
                            transition={{ type: "spring", duration: 0.6 }}
                          />
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>

              {/* User info, Theme toggle and mobile menu button - right aligned */}
              <div className="z-50 flex flex-1 items-center justify-end space-x-3">
                {session ? (
                  <div className="hidden items-center space-x-3 md:flex">
                    <span
                      className={`rounded-full border px-2.5 py-1 text-xs font-medium ${
                        isDark
                          ? "border-white/10 bg-white/5 text-gray-300"
                          : "border-gray-200 bg-gray-100 text-gray-700"
                      }`}
                    >
                      {session.name}
                    </span>
                    <form action="/api/auth/logout" method="post">
                      <button
                        type="submit"
                        className={`flex items-center rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                          isDark
                            ? "border-white/15 text-gray-300 hover:bg-white/10 hover:text-white"
                            : "border-gray-200 text-gray-700 hover:bg-gray-100 hover:text-gray-900"
                        }`}
                      >
                        <LogOut className="mr-1 h-3.5 w-3.5" />
                        Log out
                      </button>
                    </form>
                  </div>
                ) : (
                  <div className="hidden items-center space-x-3 md:flex">
                    <Link
                      href="/login"
                      className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
                        isDark
                          ? "text-gray-300 hover:bg-white/5 hover:text-white"
                          : "text-gray-700 hover:bg-gray-100 hover:text-gray-900"
                      }`}
                    >
                      Log in
                    </Link>
                    <Link
                      href="/register"
                      className="bg-gradient-green btn-glow rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap text-white transition-opacity hover:opacity-90"
                    >
                      Get started
                    </Link>
                  </div>
                )}

                <button
                  onClick={toggleTheme}
                  className={`btn-glow rounded-full p-2 transition-colors ${
                    isDark
                      ? "text-gray-300 hover:bg-gray-800 hover:text-green-400"
                      : "text-gray-700 hover:bg-gray-100 hover:text-green-500"
                  }`}
                  aria-label="Toggle theme"
                >
                  {mounted ? (
                    isDark ? (
                      <Sun className="h-5 w-5" />
                    ) : (
                      <Moon className="h-5 w-5" />
                    )
                  ) : (
                    <div className="h-5 w-5" />
                  )}
                </button>

                <button
                  onClick={toggleMenu}
                  className={`rounded-full p-2 transition-colors md:hidden ${
                    isDark
                      ? "text-gray-300 hover:bg-gray-800 hover:text-green-400"
                      : "text-gray-700 hover:bg-gray-100 hover:text-green-500"
                  }`}
                  aria-label="Toggle menu"
                >
                  {isOpen ? (
                    <X className="h-6 w-6" />
                  ) : (
                    <Menu className="h-6 w-6" />
                  )}
                </button>
              </div>
            </nav>
          </m.div>
        </m.header>
      </AnimatePresence>

      {/* Mobile Navigation - Outside header to avoid transform issues */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <m.div
              className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm md:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={toggleMenu}
            />
            {/* Menu Panel */}
            <m.div
              className="fixed top-0 right-0 bottom-0 left-0 z-[101] flex items-center justify-center p-6 md:hidden"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.3 }}
            >
              <div
                className={`relative flex w-full max-w-sm flex-col items-center rounded-2xl border px-6 py-8 shadow-2xl ${
                  isDark
                    ? "border-white/10 bg-black"
                    : "border-gray-200 bg-white"
                }`}
              >
                {/* Close button */}
                <button
                  onClick={toggleMenu}
                  className={`absolute top-4 right-4 rounded-full p-2 transition-colors ${
                    isDark
                      ? "text-gray-400 hover:bg-white/10 hover:text-white"
                      : "text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                  }`}
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" />
                </button>

                <ul className="mt-4 flex w-full flex-col items-center space-y-5">
                  {navLinks.map((link, index) => {
                    const active = isActive(link);
                    return (
                      <m.li
                        key={link.name}
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ duration: 0.3, delay: index * 0.05 }}
                      >
                        <Link
                          href={link.href}
                          className={`text-lg font-medium ${getTextColor(active)} ${getHoverClass()}`}
                          onClick={toggleMenu}
                        >
                          {link.name}
                        </Link>
                      </m.li>
                    );
                  })}
                  <div className="flex w-full flex-col items-center gap-3 pt-4">
                    {session ? (
                      <>
                        <m.div
                          initial={{ y: 20, opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          transition={{ duration: 0.3, delay: 0.2 }}
                          className={`rounded-full border px-4 py-1.5 text-sm font-medium ${
                            isDark
                              ? "border-white/10 bg-white/5 text-gray-300"
                              : "border-gray-200 bg-gray-100 text-gray-700"
                          }`}
                        >
                          Signed in as{" "}
                          <span className="font-semibold">
                            {session.name.split(" ")[0]}
                          </span>
                        </m.div>
                        <m.div
                          initial={{ y: 20, opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          transition={{ duration: 0.3, delay: 0.25 }}
                          className="w-full"
                        >
                          <form
                            action="/api/auth/logout"
                            method="post"
                            className="w-full"
                          >
                            <button
                              type="submit"
                              className={`flex w-full items-center justify-center rounded-full border px-6 py-2.5 text-sm font-medium transition-colors ${
                                isDark
                                  ? "border-red-500/20 bg-red-500/10 text-red-400 hover:bg-red-500/20"
                                  : "border-gray-200 bg-gray-50 text-gray-800 hover:bg-gray-100"
                              }`}
                            >
                              <LogOut className="mr-2 h-4 w-4" />
                              Log out
                            </button>
                          </form>
                        </m.div>
                      </>
                    ) : (
                      <>
                        <m.div
                          initial={{ y: 20, opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          transition={{ duration: 0.3, delay: 0.2 }}
                          className="w-full"
                        >
                          <Link
                            href="/register"
                            className="bg-gradient-green btn-glow block w-full rounded-full px-6 py-2.5 text-center text-base font-medium text-white transition-opacity hover:opacity-90"
                            onClick={toggleMenu}
                          >
                            Get started
                          </Link>
                        </m.div>
                        <m.div
                          initial={{ y: 20, opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          transition={{ duration: 0.3, delay: 0.25 }}
                          className="w-full"
                        >
                          <Link
                            href="/login"
                            className={`flex w-full items-center justify-center rounded-full border px-6 py-2.5 text-center text-base font-medium transition-colors ${
                              isDark
                                ? "border-white/15 text-gray-200 hover:bg-white/10"
                                : "border-gray-200 text-gray-800 hover:bg-gray-100"
                            }`}
                            onClick={toggleMenu}
                          >
                            <LogIn className="mr-2 h-4 w-4" />
                            Log in
                          </Link>
                        </m.div>
                      </>
                    )}
                  </div>
                </ul>
              </div>
            </m.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

export { Navbar as SiteHeader };
