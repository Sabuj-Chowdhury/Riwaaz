import Image from "next/image";
import Link from "next/link";
import { HomePreloader } from "@/components/brand/home-preloader";
import type { Hero } from "@/types/api";
import { getHomepageData } from "../data";

export function HomeHeroView({ hero }: { hero: Hero }) {
  return (
    <section className="relative -mt-16 flex min-h-162 items-end overflow-hidden bg-ink text-white lg:-mt-21 lg:min-h-svh">
      <Image
        src={hero.image}
        alt=""
        fill
        preload
        sizes="100vw"
        className="object-cover object-[center_35%]"
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-black/25"
      />
      <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-col items-center px-4 pb-12 text-center sm:px-6 lg:pb-16">
        <p className="text-sm uppercase tracking-[0.35em] text-white/85">{hero.eyebrow}</p>
        <h1 className="mt-5 max-w-3xl text-4xl leading-none sm:text-5xl lg:text-6xl">
          {hero.title}
        </h1>
        {hero.subtitle && hero.subtitle !== hero.ctaLabel ? (
          <p className="mt-4 text-lg leading-7 text-white/85">{hero.subtitle}</p>
        ) : null}
        <Link
          href={hero.ctaHref}
          className="mt-7 inline-flex min-h-11 items-center border-b border-white/80 pb-1 text-base transition-opacity hover:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
        >
          {hero.ctaLabel}
        </Link>
      </div>
    </section>
  );
}

export async function HomeHero() {
  const { hero } = await getHomepageData();

  return (
    <>
      <HomePreloader imageSrc={hero.image} />
      <HomeHeroView hero={hero} />
    </>
  );
}
