"use client";

import { useRef, useState, type ChangeEvent } from "react";
import Image from "next/image";
import { Camera, Loader2, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n/language-provider";

interface PhotoUploadFieldProps {
  value: string;
  onChange: (url: string) => void;
  disabled?: boolean;
}

const MAX_BYTES = 2 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function PhotoUploadField({
  value,
  onChange,
  disabled = false,
}: PhotoUploadFieldProps) {
  const { locale } = useLanguage();
  const isBn = locale === "bn";
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setError(null);

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError(
        isBn
          ? "শুধুমাত্র JPG, PNG অথবা WebP ছবি আপলোড করা যাবে।"
          : "Only JPG, PNG, or WebP images are allowed.",
      );
      return;
    }

    if (file.size > MAX_BYTES) {
      setError(
        isBn
          ? "ছবির সাইজ সর্বোচ্চ ২ এমবি (2 MB) হতে পারবে।"
          : "Image size must be 2 MB or smaller.",
      );
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = (await res.json().catch(() => null)) as {
        url?: string;
        error?: string;
      } | null;

      if (!res.ok || !data?.url) {
        setError(
          data?.error ||
            (isBn ? "ছবি আপলোড করা যায়নি।" : "Could not upload photo."),
        );
        return;
      }

      onChange(data.url);
    } catch {
      setError(
        isBn
          ? "নেটওয়ার্ক সমস্যার কারণে ছবি আপলোড করা যায়নি।"
          : "Network error while uploading photo.",
      );
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-surface/60 p-3.5">
      <div className="relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-background">
        {value ? (
          <Image
            src={value}
            alt={isBn ? "শিক্ষার্থীর ছবি" : "Student photo"}
            fill
            sizes="64px"
            className="object-cover"
          />
        ) : (
          <Camera className="size-6 text-muted-foreground" />
        )}
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-sm font-medium text-foreground">
          {isBn ? "শিক্ষার্থীর ছবি (ঐচ্ছিক)" : "Student Photo (Optional)"}
        </p>
        <p className="text-xs text-muted-foreground">
          {isBn
            ? "JPG, PNG বা WebP ফরম্যাট, সর্বোচ্চ ২ এমবি।"
            : "JPG, PNG, or WebP format, up to 2 MB."}
        </p>
        {error && <p className="text-xs font-medium text-destructive">{error}</p>}
      </div>

      <div className="flex items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          disabled={disabled || uploading}
          className="hidden"
        />

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || uploading}
          onClick={() => inputRef.current?.click()}
        >
          {uploading ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Upload className="size-3.5" />
          )}
          {uploading
            ? isBn
              ? "আপলোড হচ্ছে..."
              : "Uploading..."
            : value
              ? isBn
                ? "পরিবর্তন"
                : "Change"
              : isBn
                ? "ছবি আপলোড"
                : "Upload Photo"}
        </Button>

        {value && !uploading && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled}
            onClick={() => {
              setError(null);
              onChange("");
            }}
            aria-label={isBn ? "ছবি সরান" : "Remove photo"}
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="size-3.5" />
          </Button>
        )}
      </div>
    </div>
  );
}
