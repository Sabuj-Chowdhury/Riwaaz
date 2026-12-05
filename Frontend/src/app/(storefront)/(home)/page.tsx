import { Suspense } from "react";
import { HomeCollections } from "@/features/home/components/home-collections";
import { HomeHero } from "@/features/home/components/home-hero";
import {
  HomeHeroSkeleton,
  HomeSectionsSkeleton,
} from "@/features/home/components/home-skeletons";

export default function HomePage() {
  return (
    <>
      <Suspense fallback={<HomeHeroSkeleton />}>
        <HomeHero />
      </Suspense>
      <Suspense fallback={<HomeSectionsSkeleton />}>
        <HomeCollections />
      </Suspense>
    </>
  );
}
