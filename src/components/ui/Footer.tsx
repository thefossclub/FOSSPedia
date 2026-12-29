import Image from "next/image";
import {
  FaDiscord,
  FaMastodon,
  FaGithub,
  FaInstagram,
  FaLinkedin,
  FaTwitter,
} from "react-icons/fa";
import { PiMatrixLogoFill } from "react-icons/pi";
import Link from "next/link";

export default function Footer() {
  return (
    <footer
      className="border-border relative mx-auto w-full max-w-6xl overflow-hidden rounded-2xl border px-4 py-8 md:py-12"
      // Opaque page-colored base so the fixed grid background doesn't show through,
      // with the original 5% slate tint layered on top so the look stays the same.
      style={{
        backgroundColor: "hsl(var(--background))",
        backgroundImage:
          "linear-gradient(rgba(148, 163, 184, 0.05), rgba(148, 163, 184, 0.05))",
      }}
    >
      <div className="pointer-events-none absolute bottom-0 left-1/2 h-32 w-[80%] -translate-x-1/2 bg-green-500/5 blur-[100px]"></div>

      <div className="relative z-10">
        <div className="mb-10 flex flex-col items-center justify-between gap-8 md:mb-16 md:flex-row md:items-start">
          <div className="flex max-w-sm flex-col items-center text-center md:items-start md:text-left">
            <div className="mb-4 flex items-center">
              <div className="glow-effect mr-3 flex h-10 w-10 items-center justify-center overflow-hidden rounded-sm bg-white shadow-lg shadow-green-500/20">
                <Image
                  src="/LogoFOSS.webp"
                  width={500}
                  height={500}
                  alt="TFC logo"
                />
              </div>
              <h3 className="text-foreground text-xl font-bold tracking-tight">
                The FOSS Club
              </h3>
            </div>
            <p className="text-muted-foreground mb-6 text-sm leading-relaxed">
              Learn, build, and collaborate with fellow open-source enthusiasts
              in a community dedicated to free and open source software.
            </p>
            <div className="flex flex-wrap justify-center gap-2 md:justify-start">
              <a
                href="https://github.com/thefossclub"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-muted/50 text-muted-foreground hover:bg-muted rounded-lg p-2.5 shadow-sm transition-all hover:text-green-500"
              >
                <FaGithub className="h-4 w-4" />
                <span className="sr-only">GitHub</span>
              </a>
              <a
                href="https://discord.gg/BgHwhRZg3r"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-muted/50 text-muted-foreground hover:bg-muted rounded-lg p-2.5 shadow-sm transition-all hover:text-green-500"
              >
                <FaDiscord className="h-4 w-4" />
                <span className="sr-only">Discord</span>
              </a>
              <a
                href="https://twitter.com/thefossclub"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-muted/50 text-muted-foreground hover:bg-muted rounded-lg p-2.5 shadow-sm transition-all hover:text-green-500"
              >
                <FaTwitter className="h-4 w-4" />
                <span className="sr-only">Twitter</span>
              </a>
              <a
                href="https://linkedin.com/company/thefossclub"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-muted/50 text-muted-foreground hover:bg-muted rounded-lg p-2.5 shadow-sm transition-all hover:text-green-500"
              >
                <FaLinkedin className="h-4 w-4" />
                <span className="sr-only">LinkedIn</span>
              </a>
              <a
                href="https://instagram.com/thefossclub"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-muted/50 text-muted-foreground hover:bg-muted rounded-lg p-2.5 shadow-sm transition-all hover:text-green-500"
              >
                <FaInstagram className="h-4 w-4" />
                <span className="sr-only">Instagram</span>
              </a>
              <a
                href="https://matrix.to/#/#thefossclub:matrix.org"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-muted/50 text-muted-foreground hover:bg-muted rounded-lg p-2.5 shadow-sm transition-all hover:text-green-500"
              >
                <PiMatrixLogoFill className="h-4 w-4" />
                <span className="sr-only">Matrix</span>
              </a>
              <a
                href="https://mas.to/@thefossclub"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-muted/50 text-muted-foreground hover:bg-muted rounded-lg p-2.5 shadow-sm transition-all hover:text-green-500"
              >
                <FaMastodon className="h-4 w-4" />
                <span className="sr-only">Mastodon</span>
              </a>
            </div>
          </div>

          <div className="grid w-full grid-cols-2 gap-8 text-left md:w-auto md:grid-cols-3 md:gap-12">
            <div className="flex flex-col">
              <h3 className="text-foreground relative mb-4 inline-block text-sm font-bold tracking-wider uppercase after:absolute after:-bottom-1.5 after:left-0 after:h-0.5 after:w-6 after:rounded-full after:bg-green-500 after:content-['']">
                Quick Links
              </h3>
              <ul className="space-y-3 text-sm">
                <li>
                  <Link
                    href="#home"
                    className="text-muted-foreground inline-block transition-all hover:translate-x-1 hover:text-green-500"
                  >
                    Home
                  </Link>
                </li>
                <li>
                  <Link
                    href="#about"
                    className="text-muted-foreground inline-block transition-all hover:translate-x-1 hover:text-green-500"
                  >
                    About
                  </Link>
                </li>
                <li>
                  <Link
                    href="#projects"
                    className="text-muted-foreground inline-block transition-all hover:translate-x-1 hover:text-green-500"
                  >
                    Projects
                  </Link>
                </li>
                <li>
                  <Link
                    href="#events"
                    className="text-muted-foreground inline-block transition-all hover:translate-x-1 hover:text-green-500"
                  >
                    Events
                  </Link>
                </li>
              </ul>
            </div>
            <div className="flex flex-col">
              <h3 className="text-foreground relative mb-4 inline-block text-sm font-bold tracking-wider uppercase after:absolute after:-bottom-1.5 after:left-0 after:h-0.5 after:w-6 after:rounded-full after:bg-green-500 after:content-['']">
                Organization
              </h3>
              <ul className="space-y-3 text-sm">
                <li>
                  <Link
                    href="https://github.com/thefossclub/CodeofConduct"
                    target="_blank"
                    className="text-muted-foreground inline-block transition-all hover:translate-x-1 hover:text-green-500"
                  >
                    Code of Conduct
                  </Link>
                </li>
                <li>
                  <Link
                    href="https://github.com/thefossclub/Branding"
                    className="text-muted-foreground inline-block transition-all hover:translate-x-1 hover:text-green-500"
                  >
                    Branding
                  </Link>
                </li>
                <li>
                  <Link
                    href="https://github.com/thefossclub/whitepaper"
                    className="text-muted-foreground inline-block transition-all hover:translate-x-1 hover:text-green-500"
                  >
                    Whitepaper
                  </Link>
                </li>
                <li>
                  <Link
                    href="https://github.com/thefossclub/Resources"
                    className="text-muted-foreground inline-block transition-all hover:translate-x-1 hover:text-green-500"
                  >
                    Resources
                  </Link>
                </li>
              </ul>
            </div>
            <div className="col-span-2 flex flex-col md:col-span-1">
              <h3 className="text-foreground relative mb-4 inline-block text-sm font-bold tracking-wider uppercase after:absolute after:-bottom-1.5 after:left-0 after:h-0.5 after:w-6 after:rounded-full after:bg-green-500 after:content-['']">
                Contact
              </h3>
              <ul className="space-y-3 text-sm">
                <li>
                  <Link
                    href="https://linktr.ee/thefossclub"
                    target="_blank"
                    className="text-muted-foreground inline-block transition-all hover:translate-x-1 hover:text-green-500"
                  >
                    LinkTree
                  </Link>
                </li>
                <li>
                  <Link
                    href="mailto:contact@thefossclub.org"
                    className="text-muted-foreground inline-block transition-all hover:translate-x-1 hover:text-green-500"
                  >
                    Email Us
                  </Link>
                </li>
                <li>
                  <Link
                    href="https://discord.gg/BgHwhRZg3r"
                    className="text-muted-foreground inline-block transition-all hover:translate-x-1 hover:text-green-500"
                  >
                    Discord
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>
        <div className="border-border relative flex flex-col items-center justify-between gap-4 border-t pt-6 md:flex-row">
          <p className="text-muted-foreground text-center text-xs sm:text-sm md:text-left">
            © {new Date().getFullYear()} The FOSS Club. All rights reserved.
          </p>
          <p className="text-muted-foreground text-center text-xs sm:text-sm md:text-right">
            Made with <span className="text-green-500">💚</span> by open source
            enthusiasts
          </p>
        </div>
      </div>
    </footer>
  );
}
