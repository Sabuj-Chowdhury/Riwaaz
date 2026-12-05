"use client";

import Image from "next/image";
import {
  ChevronLeft,
  ChevronRight,
  X,
  ZoomIn,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import Drift from "drift-zoom";
import "drift-zoom/dist/drift-basic.css";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { cloudinaryImage } from "@/lib/cloudinary";
import { cn } from "@/lib/utils";

const arrowClass =
  "absolute top-1/2 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink shadow-sm transition-colors hover:bg-ink hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

export function ProductGallery({
  name,
  images,
}: {
  name: string;
  images: string[];
}) {
  const [active, setActive] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const zoomTriggerRef = useRef<HTMLButtonElement>(null);
  const galleryRef = useRef<HTMLDivElement>(null);
  const paneContainerRef = useRef<HTMLDivElement>(null);
  const total = images.length;

  const go = useCallback(
    (direction: -1 | 1) => {
      if (total <= 0) return;
      setActive((current) => (current + direction + total) % total);
    },
    [total],
  );

  useEffect(() => {
    if (!zoomOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        go(-1);
      }

      if (event.key === "ArrowRight") {
        event.preventDefault();
        go(1);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [go, zoomOpen]);

  useEffect(() => {
    if (zoomOpen) return;

    const mediaQuery = window.matchMedia(
      "(hover: hover) and (pointer: fine) and (min-width: 1024px)",
    );
    let drift: Drift | null = null;
    let frame = 0;

    const teardown = () => {
      if (frame) {
        window.cancelAnimationFrame(frame);
        frame = 0;
      }
      drift?.destroy();
      drift = null;
    };

    const setup = () => {
      frame = 0;
      teardown();

      if (!mediaQuery.matches) return;

      const image =
        galleryRef.current?.querySelector<HTMLImageElement>("[data-zoom]");
      const paneContainer = paneContainerRef.current;

      if (!image || !paneContainer) return;

      drift = new Drift(image, {
        paneContainer,
        hoverBoundingBox: true,
        zoomFactor: 2,
        containInline: true,
        inlinePane: false,
        handleTouch: false,
        sourceAttribute: "data-zoom",
      });
    };

    const scheduleSetup = () => {
      if (frame) window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(setup);
    };

    const onChange = () => {
      if (!mediaQuery.matches) {
        teardown();
      } else if (!drift) {
        scheduleSetup();
      }
    };

    // `Image key={activeImage}` remounts the image, so wait a frame for React
    // to paint the replacement before attaching Drift to it.
    scheduleSetup();
    mediaQuery.addEventListener("change", onChange);
    window.addEventListener("resize", onChange);

    return () => {
      mediaQuery.removeEventListener("change", onChange);
      window.removeEventListener("resize", onChange);
      teardown();
    };
  }, [active, zoomOpen]);

  if (total === 0) {
    return <div aria-hidden className="aspect-[3/4] w-full bg-cream-deep" />;
  }

  const activeImage = images[active];

  return (
    <>
      <div
        ref={galleryRef}
        className="relative z-20 flex flex-col gap-3 lg:flex-row lg:gap-4"
      >
        <div
          role="group"
          aria-label="Product images"
          className="order-2 flex gap-2 overflow-x-auto pb-1 lg:order-1 lg:w-20 lg:flex-col lg:overflow-visible lg:pb-0"
        >
          {images.map((image, index) => (
            <button
              key={image}
              type="button"
              onClick={() => setActive(index)}
              aria-label={`Show image ${index + 1} of ${total}`}
              aria-pressed={index === active}
              className={cn(
                "relative aspect-[3/4] w-16 shrink-0 overflow-hidden border bg-cream-deep transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:w-full",
                index === active
                  ? "border-ink"
                  : "border-transparent hover:border-faint",
              )}
            >
              <Image
                src={cloudinaryImage(image, 160)}
                alt=""
                fill
                sizes="80px"
                className="object-cover object-top"
              />
            </button>
          ))}
        </div>

        <div className="relative order-1 flex-1 lg:order-2">
          <button
            ref={zoomTriggerRef}
            type="button"
            onClick={() => setZoomOpen(true)}
            aria-label={`Open ${name} image ${active + 1} of ${total} in full view`}
            className="group relative block aspect-[3/4] w-full overflow-hidden bg-cream-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <Image
              key={activeImage}
              src={cloudinaryImage(activeImage, 1440)}
              alt={`${name} — Riwaaz`}
              fill
              data-zoom={cloudinaryImage(activeImage, 2000)}
              sizes="(max-width: 1024px) 100vw, 50vw"
              loading={active === 0 ? "eager" : "lazy"}
              className="object-cover object-top"
            />
            <span
              aria-hidden
              className="absolute bottom-3 right-3 flex size-11 items-center justify-center rounded-full bg-white/90 text-ink shadow-sm transition-colors group-hover:bg-ink group-hover:text-white"
            >
              <ZoomIn className="size-4" />
            </span>
          </button>

          {total > 1 ? (
            <>
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label="Previous image"
                className={cn(arrowClass, "left-3")}
              >
                <ChevronLeft className="size-5" />
              </button>
              <button
                type="button"
                onClick={() => go(1)}
                aria-label="Next image"
                className={cn(arrowClass, "right-3")}
              >
                <ChevronRight className="size-5" />
              </button>
              <p
                aria-live="polite"
                className="absolute bottom-3 left-3 rounded-full bg-white/90 px-3 py-1 text-xs tabular-nums text-ink"
              >
                {active + 1} / {total}
              </p>
            </>
          ) : null}
        </div>

        <div
          ref={paneContainerRef}
          aria-hidden
          className="pointer-events-none absolute top-0 left-[calc(100%+3.5rem)] z-30 hidden h-[32rem] w-[32rem] lg:block"
        />
      </div>

      <Dialog open={zoomOpen} onOpenChange={setZoomOpen}>
        <DialogContent
          showCloseButton={false}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            zoomTriggerRef.current?.focus();
          }}
          className="block h-dvh max-h-dvh w-screen max-w-none rounded-none bg-ink p-0 text-white ring-0 sm:max-w-none"
        >
          <DialogTitle className="sr-only">{name}</DialogTitle>
          <DialogDescription className="sr-only">
            Use the left and right arrow keys to move between images. Press
            Escape to close.
          </DialogDescription>

          <DialogClose asChild>
            <button
              type="button"
              aria-label="Close image viewer"
              className="absolute right-3 top-3 z-20 flex size-11 items-center justify-center rounded-full bg-white/90 text-ink shadow-sm transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
            >
              <X className="size-5" />
            </button>
          </DialogClose>

          <div className="relative h-full w-full">
            <Image
              key={activeImage}
              src={cloudinaryImage(activeImage, 2000)}
              alt={`${name} — Riwaaz`}
              fill
              sizes="100vw"
              className="object-contain"
            />

            {total > 1 ? (
              <>
                <button
                  type="button"
                  onClick={() => go(-1)}
                  aria-label="Previous image"
                  className={cn(
                    arrowClass,
                    "left-3 bg-white/90 sm:left-6",
                  )}
                >
                  <ChevronLeft className="size-5" />
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  aria-label="Next image"
                  className={cn(
                    arrowClass,
                    "right-3 bg-white/90 sm:right-6",
                  )}
                >
                  <ChevronRight className="size-5" />
                </button>
                <p
                  aria-live="polite"
                  className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-white/90 px-4 py-1.5 text-sm tabular-nums text-ink"
                >
                  {active + 1} / {total}
                </p>
              </>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
