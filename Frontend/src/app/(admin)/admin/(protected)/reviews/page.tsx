import type { Metadata } from "next";
import { ReviewsScreen } from "@/features/admin/reviews/reviews-screen";

export const instant = false;

export const metadata: Metadata = {
  title: "Reviews",
  robots: { index: false, follow: false },
};

export default function AdminReviewsPage() {
  return <ReviewsScreen />;
}
