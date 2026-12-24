"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
} from "motion/react";
import { DownloadSimple, List, X } from "@phosphor-icons/react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/types";
import { cn } from "@/lib/cn";
import { getCvAsset } from "@/lib/cv";
import { EASE_PRECISE, SPRING_FLUID, SPRING_MOMENTUM, SPRING_SNAPPY } from "@/lib/motion";
import { LanguageSwitcher } from "./LanguageSwitcher";

type SectionId = "stack" | "projects" | "contact";

const SECTION_IDS: readonly SectionId[] = ["stack", "projects", "contact"];

const LIQUID_GLASS_MAP_URI = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none"><defs><linearGradient id="rx" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="rgb(255,128,128)" stop-opacity="1"/><stop offset="12%" stop-color="rgb(128,128,128)" stop-opacity="0"/><stop offset="88%" stop-color="rgb(128,128,128)" stop-opacity="0"/><stop offset="100%" stop-color="rgb(0,128,128)" stop-opacity="1"/></linearGradient><linearGradient id="gy" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="rgb(128,255,128)" stop-opacity="1"/><stop offset="28%" stop-color="rgb(128,128,128)" stop-opacity="0"/><stop offset="72%" stop-color="rgb(128,128,128)" stop-opacity="0"/><stop offset="100%" stop-color="rgb(128,0,128)" stop-opacity="1"/></linearGradient></defs><rect width="100" height="100" fill="rgb(128,128,128)"/><rect width="100" height="100" fill="url(#rx)"/><rect width="100" height="100" fill="url(#gy)"/></svg>`
)}`;

interface SiteHeaderProps {
  locale: Locale;
  nav: Dictionary["nav"];
  cv: Dictionary["cv"];
  profile: {
    name: string;
    monogram: string;
    role: string;
  };
}

/**
 * Organic rounded header that spans cleanly at scroll top and contracts into
 * a floating translucent pill capsule on scroll.
 */
export function SiteHeader({ locale, nav, cv, profile }: SiteHeaderProps) {
  const pathname = usePathname();
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const navCapsuleRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();

  const { scrollY } = useScroll();
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothPointerX = useSpring(pointerX, {
    stiffness: 170,
    damping: 24,
    mass: 0.65,
  });
  const smoothPointerY = useSpring(pointerY, {
    stiffness: 170,
    damping: 24,
    mass: 0.65,
  });

  const [openForPath, setOpenForPath] = useState<string | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<SectionId | null>(null);
  const [isContactInView, setIsContactInView] = useState(false);
  const [isPointerInside, setIsPointerInside] = useState(false);
  const [hoveredNavId, setHoveredNavId] = useState<SectionId | null>(null);

  const isMobileMenuOpen = openForPath === pathname;
  const isHomePage = pathname === `/${locale}`;
  const displayedActiveSection = isHomePage ? activeSection : null;
  const showHeaderCvCta = isHomePage
    ? isScrolled && !isContactInView && activeSection !== "contact"
    : true;

  const cvAsset = getCvAsset(locale);
  const cvDrawerLabel = locale === "es" ? cv.downloadEs : cv.downloadEn;

  const navItems: readonly { id: SectionId; label: string; href: string }[] = [
    { id: "stack", label: nav.stack, href: `/${locale}#stack` },
    { id: "projects", label: nav.projects, href: `/${locale}#projects` },
    { id: "contact", label: nav.contact, href: `/${locale}#contact` },
  ];

  const closeMobileMenu = useCallback(() => {
    setOpenForPath(null);
  }, []);

  const toggleMobileMenu = useCallback(() => {
    setOpenForPath((prev) => (prev === pathname ? null : pathname));
  }, [pathname]);

  const handleCapsulePointerEnter = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (!isScrolled || shouldReduceMotion || !navCapsuleRef.current) {
        return;
      }

      const rect = navCapsuleRef.current.getBoundingClientRect();
      pointerX.jump(event.clientX - rect.left - 120);
      pointerY.jump(event.clientY - rect.top - 120);
      setIsPointerInside(true);
    },
    [isScrolled, shouldReduceMotion, pointerX, pointerY]
  );

  const handleCapsulePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (!isScrolled || shouldReduceMotion || !navCapsuleRef.current) {
        return;
      }

      const rect = navCapsuleRef.current.getBoundingClientRect();
      pointerX.set(event.clientX - rect.left - 120);
      pointerY.set(event.clientY - rect.top - 120);
    },
    [isScrolled, shouldReduceMotion, pointerX, pointerY]
  );

  const handleCapsulePointerLeave = useCallback(() => {
    setIsPointerInside(false);
  }, []);

  useMotionValueEvent(scrollY, "change", (latest) => {
    const nextScrolled = latest > 40;
    setIsScrolled((prev) => (prev === nextScrolled ? prev : nextScrolled));
    if (isHomePage && latest < 140) {
      setActiveSection(null);
      setIsContactInView(false);
    }
  });

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      const initialY = window.scrollY;
      setIsScrolled(initialY > 40);
      if (isHomePage && initialY < 140) {
        setActiveSection(null);
      }
    });

    return () => window.cancelAnimationFrame(rafId);
  }, [isHomePage]);

  useEffect(() => {
    if (!isHomePage) {
      return;
    }

    const targets = SECTION_IDS.map((id) => document.getElementById(id)).filter(
      (element): element is HTMLElement => element !== null
    );

    if (targets.length === 0) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (window.scrollY < 140) {
          return;
        }

        const contactRect = document
          .getElementById("contact")
          ?.getBoundingClientRect();
        if (contactRect && contactRect.top < window.innerHeight * 0.85) {
          setActiveSection("contact");
          return;
        }

        const intersecting = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (a, b) => a.boundingClientRect.top - b.boundingClientRect.top
          );

        if (intersecting.length > 0) {
          const matchedId = intersecting[0].target.id as SectionId;
          setActiveSection(matchedId);
        }
      },
      {
        rootMargin: "-22% 0px -60% 0px",
        threshold: 0,
      }
    );

    for (const target of targets) {
      observer.observe(target);
    }

    return () => observer.disconnect();
  }, [isHomePage, pathname]);

  useEffect(() => {
    if (!isHomePage) {
      return;
    }

    const contactEl = document.getElementById("contact");
    if (!contactEl) {
      return;
    }

    const contactObserver = new IntersectionObserver(
      ([entry]) => {
        if (!entry) {
          return;
        }
        const inView = entry.isIntersecting;
        setIsContactInView(inView);
        if (inView) {
          setActiveSection("contact");
        } else if (window.scrollY >= 140) {
          setActiveSection((prev) => (prev === "contact" ? "projects" : prev));
        }
      },
      {
        threshold: 0.15,
      }
    );

    contactObserver.observe(contactEl);
    return () => contactObserver.disconnect();
  }, [isHomePage, pathname]);

  useEffect(() => {
    if (!isMobileMenuOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenForPath(null);
        menuButtonRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMobileMenuOpen]);

  useEffect(() => {
    const desktopQuery = window.matchMedia("(min-width: 1024px)");

    const handleMediaChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setOpenForPath(null);
      }
    };

    desktopQuery.addEventListener("change", handleMediaChange);
    return () => desktopQuery.removeEventListener("change", handleMediaChange);
  }, []);

  const containerTransition = shouldReduceMotion ? { duration: 0 } : SPRING_FLUID;

  const pillSpring = shouldReduceMotion ? { duration: 0 } : SPRING_SNAPPY;

  const dropletSpring = shouldReduceMotion
    ? { duration: 0 }
    : { type: "spring" as const, bounce: 0.22, duration: 0.45 };

  const drawerTransition = shouldReduceMotion
    ? { duration: 0.15 }
    : SPRING_FLUID;

  const drawerDragTransition = shouldReduceMotion ? { duration: 0 } : SPRING_MOMENTUM;

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-accent focus:px-4 focus:py-2.5 focus:text-sm focus:font-bold focus:text-accent-fg"
      >
        {nav.skipToContent}
      </a>

      <svg
        aria-hidden="true"
        className="pointer-events-none fixed h-0 w-0 overflow-hidden"
      >
        <defs>
          <filter
            id="liquid-glass-nav"
            x="-10%"
            y="-10%"
            width="120%"
            height="120%"
            colorInterpolationFilters="sRGB"
          >
            <feImage
              href={LIQUID_GLASS_MAP_URI}
              x="0%"
              y="0%"
              width="100%"
              height="100%"
              preserveAspectRatio="none"
              result="rawMap"
            />
            <feGaussianBlur
              in="rawMap"
              stdDeviation="2"
              edgeMode="duplicate"
              result="smoothMap"
            />
            <feGaussianBlur
              in="SourceGraphic"
              stdDeviation="2.4"
              edgeMode="duplicate"
              result="softSource"
            />

            <feDisplacementMap
              in="softSource"
              in2="smoothMap"
              scale="15"
              xChannelSelector="R"
              yChannelSelector="G"
              result="dispRed"
            />
            <feColorMatrix
              in="dispRed"
              type="matrix"
              values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
              result="redChannel"
            />

            <feDisplacementMap
              in="softSource"
              in2="smoothMap"
              scale="14"
              xChannelSelector="R"
              yChannelSelector="G"
              result="dispGreen"
            />
            <feColorMatrix
              in="dispGreen"
              type="matrix"
              values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
              result="greenChannel"
            />

            <feDisplacementMap
              in="softSource"
              in2="smoothMap"
              scale="13"
              xChannelSelector="R"
              yChannelSelector="G"
              result="dispBlue"
            />
            <feColorMatrix
              in="dispBlue"
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
              result="blueChannel"
            />

            <feBlend
              in="redChannel"
              in2="greenChannel"
              mode="screen"
              result="rg"
            />
            <feBlend in="rg" in2="blueChannel" mode="screen" />
          </filter>
        </defs>
      </svg>

      <header className="pointer-events-none sticky top-0 z-40 flex h-[4.5rem] items-center px-3 sm:px-6">
        <motion.div
          initial={false}
          animate={{ y: isScrolled ? 6 : 0 }}
          transition={containerTransition}
          className="pointer-events-none mx-auto w-full"
        >
          <div
            ref={navCapsuleRef}
            onPointerEnter={handleCapsulePointerEnter}
            onPointerMove={handleCapsulePointerMove}
            onPointerLeave={handleCapsulePointerLeave}
            data-translucent={isScrolled ? undefined : ""}
            className={cn(
              "pointer-events-auto relative mx-auto w-full overflow-hidden border transition-[max-width,border-radius,background-color,border-color,box-shadow,padding] duration-300",
              isScrolled
                ? "surface-nav max-w-[57.5rem] rounded-full border-white/25 px-3.5 py-2 sm:px-5"
                : "max-w-6xl rounded-2xl border-transparent bg-[#08090B]/80 px-2 py-2 backdrop-blur-sm sm:px-4"
            )}
          >
          {isScrolled && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
            >
              {!shouldReduceMotion && (
                <>
                  <span className="liquid-glass-caustic-a" />
                  <span className="liquid-glass-caustic-b" />
                  <motion.span
                    className="liquid-glass-puddle"
                    style={{
                      x: smoothPointerX,
                      y: smoothPointerY,
                      opacity: isPointerInside ? 1 : 0,
                    }}
                  />
                </>
              )}
              <span className="liquid-glass-rim absolute inset-x-6 top-0" />
              <span className="liquid-glass-rim-bottom absolute inset-x-10 bottom-0" />
            </div>
          )}

          <div className="relative z-10 flex h-[2.75rem] items-center justify-between gap-3">
            <Link
              href={`/${locale}`}
              aria-label={nav.homeAriaLabel}
              onClick={() => {
                closeMobileMenu();
                setActiveSection(null);
              }}
              className="group inline-flex min-h-[2.625rem] min-w-0 shrink-0 items-center gap-2.5 rounded-full pr-2 transition-transform duration-100 active:scale-[0.97]"
            >
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-accent/35 bg-accent/10 font-mono text-xs font-semibold tracking-wider text-accent transition-colors duration-200 group-hover:border-accent group-hover:bg-accent group-hover:text-accent-fg">
                {profile.monogram}
              </span>
              <span className="truncate font-display text-base font-bold uppercase tracking-wide text-text-primary sm:text-lg">
                {profile.name}
              </span>
            </Link>

            <div className="flex items-center gap-2.5 lg:gap-4">
              <nav
                aria-label={nav.primaryNavLabel}
                onMouseLeave={() => setHoveredNavId(null)}
                className="hidden items-center gap-1 lg:flex"
              >
                {navItems.map((item) => {
                  const isActive = displayedActiveSection === item.id;
                  const isHovered = hoveredNavId === item.id && !isActive;

                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      aria-current={isActive ? "location" : undefined}
                      onMouseEnter={() => setHoveredNavId(item.id)}
                      className={cn(
                        "relative inline-flex min-h-[2.375rem] items-center rounded-full px-3.5 text-sm transition-[color,transform] duration-100 active:scale-[0.97]",
                        isActive
                          ? "font-semibold text-text-primary"
                          : "font-medium text-text-muted hover:text-text-primary"
                      )}
                    >
                      {isHovered && (
                        <motion.span
                          layoutId="header-hover-droplet"
                          transition={pillSpring}
                          aria-hidden="true"
                          className="absolute inset-0 rounded-full border border-white/15 bg-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]"
                        />
                      )}
                      {isActive && (
                        <motion.span
                          layoutId="header-active-nav-pill"
                          transition={dropletSpring}
                          aria-hidden="true"
                          className="liquid-glass-droplet absolute inset-0 rounded-full border border-white/25"
                        >
                          <span className="absolute bottom-1 left-1/2 h-[3px] w-4 -translate-x-1/2 rounded-full bg-accent shadow-[0_0_8px_rgba(6,182,212,0.85)]" />
                        </motion.span>
                      )}
                      <span className="relative z-10">{item.label}</span>
                    </Link>
                  );
                })}
              </nav>

              <div className="hidden items-center md:flex">
                <LanguageSwitcher
                  currentLocale={locale}
                  ariaLabel={nav.languageSwitcherLabel}
                  idPrefix="desktop-header"
                />

                <AnimatePresence initial={false}>
                  {showHeaderCvCta && (
                    <motion.div
                      key="header-cv-cta"
                      initial={
                        shouldReduceMotion
                          ? { opacity: 0 }
                          : { width: 0, opacity: 0 }
                      }
                      animate={
                        shouldReduceMotion
                          ? { opacity: 1 }
                          : { width: "auto", opacity: 1 }
                      }
                      exit={
                        shouldReduceMotion
                          ? { opacity: 0 }
                          : { width: 0, opacity: 0 }
                      }
                      transition={pillSpring}
                      className="-my-2 shrink-0 overflow-hidden py-2"
                    >
                      <motion.div
                        initial={
                          shouldReduceMotion ? false : { scale: 0.92, x: 6 }
                        }
                        animate={
                          shouldReduceMotion ? undefined : { scale: 1, x: 0 }
                        }
                        exit={
                          shouldReduceMotion ? undefined : { scale: 0.92, x: 6 }
                        }
                        transition={pillSpring}
                        className="w-max origin-right pl-2.5 pr-1"
                      >
                        <motion.a
                          href={cvAsset.href}
                          download={cvAsset.downloadName}
                          whileHover={
                            shouldReduceMotion ? undefined : { scale: 1.03 }
                          }
                          whileTap={
                            shouldReduceMotion ? undefined : { scale: 0.97 }
                          }
                          transition={pillSpring}
                          className="inline-flex min-h-[2.5rem] items-center gap-2 whitespace-nowrap rounded-full bg-accent px-4.5 text-xs font-bold tracking-wide text-accent-fg shadow-[0_4px_16px_-4px_rgba(6,182,212,0.45)] transition-colors duration-150 hover:bg-accent-hover"
                        >
                          <DownloadSimple
                            size={15}
                            weight="bold"
                            aria-hidden="true"
                          />
                          <span>{cv.ctaShort}</span>
                        </motion.a>
                      </motion.div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <button
                ref={menuButtonRef}
                type="button"
                aria-expanded={isMobileMenuOpen}
                aria-controls="mobile-navigation-drawer"
                aria-label={isMobileMenuOpen ? nav.menuCloseLabel : nav.menuOpenLabel}
                onClick={toggleMobileMenu}
                className="inline-flex min-h-[2.5rem] items-center gap-2 rounded-full border border-white/10 bg-surface/90 px-3.5 text-xs font-medium text-text-primary transition-[background-color,border-color,color,transform] duration-100 hover:border-accent/40 hover:bg-elevated active:scale-[0.97] lg:hidden"
              >
                {isMobileMenuOpen ? (
                  <X size={16} weight="bold" aria-hidden="true" />
                ) : (
                  <List size={16} weight="bold" aria-hidden="true" />
                )}
                <span>{isMobileMenuOpen ? nav.closeLabel : nav.menuLabel}</span>
              </button>
            </div>
          </div>
          </div>
        </motion.div>
      </header>

      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            <motion.div
              key="mobile-drawer-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={
                shouldReduceMotion
                  ? { duration: 0 }
                  : { duration: 0.16, ease: EASE_PRECISE }
              }
              aria-hidden="true"
              onClick={closeMobileMenu}
              className="fixed inset-0 z-30 bg-canvas/75 backdrop-blur-xs lg:hidden"
            />

            <motion.div
              key="mobile-drawer-panel"
              id="mobile-navigation-drawer"
              initial={
                shouldReduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: -12, scale: 0.96, filter: "blur(8px)" }
              }
              animate={
                shouldReduceMotion
                  ? { opacity: 1 }
                  : { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }
              }
              exit={
                shouldReduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: -10, scale: 0.96, filter: "blur(6px)" }
              }
              transition={drawerTransition}
              drag={shouldReduceMotion ? false : "y"}
              dragConstraints={{ top: -160, bottom: 0 }}
              dragElastic={{ top: 0.25, bottom: 0.08 }}
              dragSnapToOrigin
              dragTransition={{ bounceStiffness: 350, bounceDamping: 30 }}
              onDragEnd={(_, info) => {
                const projectedY =
                  info.offset.y + (info.velocity.y / 1000) * (0.99 / (1 - 0.99));
                if (projectedY < -55) {
                  closeMobileMenu();
                }
              }}
              className={cn(
                "surface-drawer fixed inset-x-3 z-40 max-h-[calc(100dvh-5.5rem)] origin-top-right overflow-y-auto rounded-2xl border border-white/10 p-4 sm:inset-x-6 lg:hidden",
                isScrolled ? "top-[4.875rem]" : "top-[4.625rem]"
              )}
              style={{ touchAction: "pan-x" }}
            >
              <nav
                aria-label={nav.primaryNavLabel}
                className="flex flex-col gap-1.5"
              >
                {navItems.map((item) => {
                  const isActive = displayedActiveSection === item.id;

                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      aria-current={isActive ? "location" : undefined}
                      onClick={closeMobileMenu}
                      className={cn(
                        "flex min-h-[2.875rem] items-center justify-between rounded-xl px-4 text-sm transition-[background-color,border-color,color,transform] duration-100 active:scale-[0.98]",
                        isActive
                          ? "border border-accent/35 bg-accent/15 font-semibold text-text-primary"
                          : "font-medium text-text-muted hover:bg-white/5 hover:text-text-primary"
                      )}
                    >
                      <span>{item.label}</span>
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="h-2 w-2 rounded-full bg-accent shadow-[0_0_8px_rgba(6,182,212,0.85)]"
                        />
                      )}
                    </Link>
                  );
                })}
              </nav>

              <div className="mt-4 space-y-3 border-t border-white/10 pt-4 md:hidden">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="font-mono text-xs text-text-muted">
                    {nav.languageSwitcherLabel}
                  </span>
                  <LanguageSwitcher
                    currentLocale={locale}
                    ariaLabel={nav.languageSwitcherLabel}
                    idPrefix="mobile-drawer"
                  />
                </div>

                <a
                  href={cvAsset.href}
                  download={cvAsset.downloadName}
                  onClick={closeMobileMenu}
                  className="flex min-h-[3rem] w-full items-center justify-center gap-2 rounded-full bg-accent px-5 text-sm font-bold text-accent-fg shadow-[0_4px_16px_-4px_rgba(6,182,212,0.45)] transition-[background-color,transform] duration-100 hover:bg-accent-hover active:scale-[0.98]"
                >
                  <DownloadSimple size={17} weight="bold" aria-hidden="true" />
                  <span>{cvDrawerLabel}</span>
                </a>
              </div>

              {!shouldReduceMotion && (
                <div
                  aria-hidden="true"
                  className="mt-3 flex justify-center pt-1"
                >
                  <motion.span
                    transition={drawerDragTransition}
                    className="h-1 w-10 rounded-full bg-white/20"
                  />
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
