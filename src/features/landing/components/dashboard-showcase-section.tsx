"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Lock } from "lucide-react";
import { DASHBOARD_SHOWCASE_SLIDES } from "@/features/landing/data/dashboard-slides";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";

const STICKY_TOP_CLASSES = [
  "top-[4.5rem] sm:top-[5rem]",
  "top-[7.25rem] sm:top-[8rem]",
  "top-[10rem] sm:top-[11rem]",
] as const;

const Z_INDEX_CLASSES = ["z-10", "z-20", "z-30"] as const;

export function DashboardShowcaseSection() {
  const { locale } = useLanguage();
  const isBn = locale === "bn";

  const [mounted, setMounted] = useState(false);
  const [visibleCards, setVisibleCards] = useState<Record<string, boolean>>({
    admin: false,
    staff: false,
    guardian: false,
  });
  const [coverProgress, setCoverProgress] = useState<[number, number, number]>([
    0, 0, 0,
  ]);

  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Initial smooth slide-up entrance for the first Admin card right under Hero
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setMounted(true);
      setVisibleCards((prev) => ({ ...prev, admin: true }));
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  // Reveal subsequent cards smoothly as they enter the viewport
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const id = entry.target.getAttribute("data-slide-id");
          if (id && entry.isIntersecting) {
            setVisibleCards((prev) =>
              prev[id] ? prev : { ...prev, [id]: true },
            );
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );

    cardRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  // Drive subtle 3D depth scaling on lower cards as the next card glides over them
  useEffect(() => {
    let frameId = 0;

    const updateStackProgress = () => {
      const nextProgress: [number, number, number] = [0, 0, 0];
      const viewportH = window.innerHeight || 800;

      // Measure how close card[i+1] is to overlapping card[i]
      for (let i = 0; i < DASHBOARD_SHOWCASE_SLIDES.length - 1; i++) {
        const currentEl = cardRefs.current[i];
        const nextEl = cardRefs.current[i + 1];
        if (!currentEl || !nextEl) continue;

        const currRect = currentEl.getBoundingClientRect();
        const nextRect = nextEl.getBoundingClientRect();
        const distance = nextRect.top - currRect.top;
        const startDist = Math.max(viewportH * 0.65, 340);
        const endDist = 48;
        const raw = (startDist - distance) / (startDist - endDist);
        nextProgress[i] = Math.min(1, Math.max(0, raw));
      }

      setCoverProgress((prev) =>
        Math.abs(prev[0] - nextProgress[0]) < 0.01 &&
        Math.abs(prev[1] - nextProgress[1]) < 0.01
          ? prev
          : nextProgress,
      );
    };

    const onScroll = () => {
      if (frameId) return;
      frameId = window.requestAnimationFrame(() => {
        frameId = 0;
        updateStackProgress();
      });
    };

    updateStackProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      if (frameId) window.cancelAnimationFrame(frameId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  function scrollToSlide(index: number) {
    const el = cardRefs.current[index];
    if (!el) return;
    const stickyOffsets = [80, 128, 176];
    const targetTop =
      window.scrollY + el.getBoundingClientRect().top - (stickyOffsets[index] ?? 90);
    window.scrollTo({ top: Math.max(0, targetTop), behavior: "smooth" });
  }

  return (
    <section
      aria-label={isBn ? "ড্যাশবোর্ড প্রিভিউ" : "Role-based dashboard previews"}
      className="w-full px-4 pt-2 pb-20 sm:px-6 sm:pb-28 lg:px-10 xl:px-14"
    >
      {/* Compact Role Switcher Pills right above the stack */}
  
      {/* Layered Sticky Card Deck: Admin -> Office Staff -> Guardian */}
      <div className="mx-auto max-w-5xl space-y-10 sm:space-y-14 lg:space-y-16">
        {DASHBOARD_SHOWCASE_SLIDES.map((slide, idx) => {
          const isVisible = idx === 0 ? mounted : Boolean(visibleCards[slide.id]);
          const covered = coverProgress[idx] ?? 0;
          const scale = 1 - covered * 0.035;
          const dimOpacity = 1 - covered * 0.14;

          return (
            <div
              key={slide.id}
              ref={(node) => {
                cardRefs.current[idx] = node;
              }}
              data-slide-id={slide.id}
              className={cn(
                "sticky will-change-transform",
                STICKY_TOP_CLASSES[idx],
                Z_INDEX_CLASSES[idx],
              )}
            >
              <div
                style={{
                  transform: isVisible
                    ? `translate3d(0, 0, 0) scale(${scale.toFixed(4)})`
                    : "translate3d(0, 44px, 0) scale(0.985)",
                  opacity: isVisible ? dimOpacity : 0,
                  transition:
                    "transform 700ms cubic-bezier(0.22, 1, 0.36, 1), opacity 650ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
                className={cn(
                  "overflow-hidden rounded-2xl border border-zinc-200/90 bg-white",
                  "shadow-[0_24px_70px_-24px_rgba(24,24,27,0.18),0_4px_18px_-4px_rgba(24,24,27,0.06)]",
                )}
              >
                {/* macOS-style Browser Chrome Bar (clickable when peeking in stack) */}
                <button
                  type="button"
                  onClick={() => scrollToSlide(idx)}
                  className="flex w-full items-center justify-between gap-3 border-b border-zinc-200/80 bg-[#fcfcfb] px-3.5 py-2.5 text-left transition-colors hover:bg-surface/80 sm:px-5 sm:py-3 cursor-pointer"
                >
                  {/* Left: Traffic Lights + Role Label */}
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      aria-hidden="true"
                      className="flex shrink-0 items-center gap-1.5"
                    >
                      <span className="size-2.5 rounded-full bg-[#ff5f57] sm:size-3" />
                      <span className="size-2.5 rounded-full bg-[#febc2e] sm:size-3" />
                      <span className="size-2.5 rounded-full bg-[#28c840] sm:size-3" />
                    </div>
                    <span className="inline-flex items-center gap-1.5 truncate text-xs font-medium text-foreground sm:text-sm">
                      <span
                        className={cn(
                          "size-2 shrink-0 rounded-full",
                          slide.accentDotClass,
                        )}
                      />
                      <span className="truncate">
                        {isBn ? slide.roleBn : slide.roleEn}
                      </span>
                    </span>
                  </div>

                  {/* Center: Clean Address Pill (hidden on extra-small screens) */}
                  <div className="hidden items-center gap-1.5 rounded-full border border-zinc-200/80 bg-zinc-100/75 px-3.5 py-1 text-[11px] font-medium text-zinc-500 md:inline-flex">
                    <Lock className="size-3 text-zinc-400" />
                    <span>{slide.urlPath}</span>
                  </div>

                  {/* Right: Slide Step Counter + Short Caption */}
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="hidden max-w-[210px] truncate text-xs text-muted-foreground lg:inline">
                      {isBn ? slide.captionBn : slide.captionEn}
                    </span>
                    <span className="rounded-full bg-surface px-2 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
                      {slide.order}/03
                    </span>
                  </div>
                </button>

                {/* Real Dashboard Screenshot (preserves full uncropped aspect ratio) */}
                <div className="w-full bg-[#f8f7f4]">
                  <Image
                    src={slide.imageUrl}
                    alt={`${slide.roleEn} dashboard preview`}
                    width={1440}
                    height={860}
                    priority={idx === 0}
                    loading="eager"
                    sizes="(max-width: 640px) 96vw, (max-width: 1280px) 92vw, 1024px"
                    className="block h-auto w-full"
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
