"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
  direction?: "up" | "left" | "right" | "none";
}

export function ScrollReveal({
  children,
  className,
  delayMs = 0,
  direction = "up",
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const hiddenTransform =
    direction === "up"
      ? "translate3d(0, 28px, 0)"
      : direction === "left"
        ? "translate3d(-28px, 0, 0)"
        : direction === "right"
          ? "translate3d(28px, 0, 0)"
          : "translate3d(0, 0, 0)";

  return (
    <div
      ref={ref}
      style={{
        transform: visible ? "translate3d(0, 0, 0)" : hiddenTransform,
        opacity: visible ? 1 : 0,
        transition: `transform 680ms cubic-bezier(0.22, 1, 0.36, 1) ${delayMs}ms, opacity 620ms cubic-bezier(0.22, 1, 0.36, 1) ${delayMs}ms`,
      }}
      className={cn("will-change-transform", className)}
    >
      {children}
    </div>
  );
}
