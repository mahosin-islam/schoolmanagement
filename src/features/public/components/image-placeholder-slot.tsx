"use client";

import Image from "next/image";
import { ImagePlus } from "lucide-react";
import { cn } from "@/lib/utils";

interface ImagePlaceholderSlotProps {
  /** Pass a Cloudinary or public image URL later to automatically replace the placeholder */
  imageUrl?: string | null;
  alt: string;
  slotTitle: string;
  slotHint: string;
  aspectClass?: string;
  className?: string;
}

export function ImagePlaceholderSlot({
  imageUrl,
  alt,
  slotTitle,
  slotHint,
  aspectClass = "aspect-[16/10]",
  className,
}: ImagePlaceholderSlotProps) {
  if (imageUrl) {
    return (
      <div
        className={cn(
          "relative w-full overflow-hidden rounded-2xl border border-border/80 bg-surface shadow-sm",
          aspectClass,
          className,
        )}
      >
        <Image
          src={imageUrl}
          alt={alt}
          fill
          sizes="(max-width: 768px) 96vw, 640px"
          className="object-cover"
        />
      </div>
    );
  }

  return (
    <div
      role="img"
      aria-label={alt}
      className={cn(
        "relative flex w-full flex-col items-center justify-center rounded-2xl border border-dashed border-primary/35 bg-gradient-to-br from-surface via-background to-primary-soft/40 p-6 text-center",
        aspectClass,
        className,
      )}
    >
      <span className="flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-primary shadow-2xs">
        <ImagePlus className="size-5" />
      </span>
      <p className="mt-3.5 text-sm font-medium text-foreground">{slotTitle}</p>
      <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
        {slotHint}
      </p>
    </div>
  );
}
