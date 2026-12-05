"use client";

import { useEffect } from "react";
import { InlineScript } from "@/components/shared/inline-script";
import { homeLoader, homeLoaderMode } from "@/config/brand";
import { RiwaazLogo } from "./riwaaz-logo";

function markLoaded(root: HTMLElement) {
  root.classList.remove("riwaaz-booting");
  root.classList.add("riwaaz-loaded");

  try {
    sessionStorage.setItem(homeLoader.sessionKey, "1");
  } catch {
    // Private mode: the load still completes.
  }
}

export function HomePreloader({ imageSrc }: { imageSrc: string }) {
  useEffect(() => {
    if (homeLoaderMode === "never") return;

    const root = document.documentElement;

    if (root.classList.contains("riwaaz-loaded")) {
      root.classList.remove("riwaaz-booting");
      return;
    }

    let seen = false;
    try {
      seen = sessionStorage.getItem(homeLoader.sessionKey) === "1";
    } catch {
      // Private mode: fall through and show the loader.
    }

    if (homeLoaderMode === "first-visit" && seen) {
      markLoaded(root);
      return;
    }

    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      markLoaded(root);
      return;
    }

    let cancelled = false;
    let finished = false;
    const started = performance.now();

    const finish = () => {
      if (cancelled || finished) return;
      finished = true;
      const elapsed = performance.now() - started;
      const wait = Math.max(0, homeLoader.minDurationMs - elapsed);
      window.setTimeout(() => {
        if (cancelled) return;
        markLoaded(root);
      }, wait);
    };

    const maxTimer = window.setTimeout(finish, homeLoader.maxDurationMs);

    const image = new Image();
    image.src = imageSrc;
    if (image.complete) {
      finish();
    } else {
      image.decode().then(finish).catch(finish);
    }

    return () => {
      cancelled = true;
      window.clearTimeout(maxTimer);
    };
  }, [imageSrc]);

  if (homeLoaderMode === "never") return null;

  return (
    <>
      <InlineScript
        html={`try{if("${homeLoaderMode}"==="first-visit"&&sessionStorage.getItem("${homeLoader.sessionKey}")==="1"){document.documentElement.classList.remove("riwaaz-booting");document.documentElement.classList.add("riwaaz-loaded")}}catch(e){}`}
      />
      <div
        role="status"
        aria-live="polite"
        data-home-preloader
        className="riwaaz-preloader riwaaz-loader-shell fixed inset-0 z-[100] flex flex-col items-center justify-center gap-5 bg-cream"
      >
        <RiwaazLogo variant="lockup" width={160} priority />
        <div className="riwaaz-loader-line h-px w-28 bg-ink/40" />
        <span className="sr-only">Loading Riwaaz</span>
      </div>
    </>
  );
}
