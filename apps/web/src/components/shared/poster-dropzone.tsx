"use client";

import { useRef, useState } from "react";
import { AlertCircle, ImagePlus, Loader2 } from "lucide-react";
import { extractPoster, type ExtractedPosterEvent } from "@/lib/poster-extraction";

const MAX_IMAGES = 5;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

interface PosterDropzoneProps {
  onExtracted: (events: ExtractedPosterEvent[]) => void;
}

export function PosterDropzone({ onExtracted }: PosterDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [caption, setCaption] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList);
    setError(null);
    if (files.length === 0) {
      return;
    }
    if (files.length > MAX_IMAGES) {
      setError(`Use at most ${MAX_IMAGES} poster images.`);
      return;
    }
    for (const file of files) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setError("Only JPEG, PNG, or WebP images are supported.");
        return;
      }
      if (file.size === 0) {
        setError("One of the images is empty.");
        return;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        setError("Each image must be 10 MB or smaller.");
        return;
      }
    }
    setIsExtracting(true);
    try {
      const events = await extractPoster(files, caption);
      if (events.length === 0) {
        setError(
          "No events were found on the poster. Try a clearer image or add a caption."
        );
        return;
      }
      onExtracted(events);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read the poster.");
    } finally {
      setIsExtracting(false);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (isExtracting) {
      return;
    }
    void handleFiles(event.dataTransfer.files);
  }

  return (
    <div className="space-y-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900/60">
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
        <ImagePlus className="h-4 w-4" />
        Poster Auto-Fill
      </div>
      <input
        value={caption}
        onChange={(event) => setCaption(event.target.value)}
        placeholder="Optional caption text (for example the Instagram caption)"
        aria-label="Optional poster caption"
        className="w-full rounded-md border bg-white px-3 py-2 text-sm dark:bg-slate-950"
      />
      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!isExtracting) {
            setIsDragging(true);
          }
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-6 text-center text-sm transition-colors ${
          isDragging
            ? "border-primary bg-primary/5"
            : "border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-950"
        }`}
      >
        {isExtracting ? (
          <>
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <p className="font-medium">Reading poster...</p>
            <p className="text-xs text-muted-foreground">
              This can take a few seconds.
            </p>
          </>
        ) : (
          <>
            <p className="font-medium">Drop poster images here</p>
            <p className="text-xs text-muted-foreground">
              JPEG, PNG, or WebP · up to {MAX_IMAGES} images
            </p>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="rounded-md border bg-white px-3 py-1.5 text-xs font-medium hover:bg-muted dark:bg-slate-900"
            >
              Choose images
            </button>
          </>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="hidden"
          onChange={(event) => {
            if (event.target.files) {
              void handleFiles(event.target.files);
            }
          }}
        />
      </div>
      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        Auto-fill is a draft. Check every field before you save.
      </p>
    </div>
  );
}
