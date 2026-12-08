import type { Metadata } from "next";
import { DiscussionsBoard } from "@/components/discussions/DiscussionsBoard";
import { FadeIn } from "@/components/Motion";

export const metadata: Metadata = {
  title: "Discussions",
  description: "Community discussions, theories, reviews, and recommendations on Reneverse.",
};

export default function DiscussionsPage() {
  return (
    <FadeIn>
      <DiscussionsBoard />
    </FadeIn>
  );
}
