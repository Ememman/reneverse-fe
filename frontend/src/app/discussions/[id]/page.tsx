import type { Metadata } from "next";
import { Suspense } from "react";
import Skeleton from "react-loading-skeleton";
import { DiscussionDetailView } from "@/components/discussions/DiscussionDetailView";
import { FadeIn } from "@/components/Motion";

export const metadata: Metadata = {
  title: "Discussion",
};

async function DiscussionContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <FadeIn>
      <DiscussionDetailView threadId={id} />
    </FadeIn>
  );
}

function DiscussionSkeleton() {
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <Skeleton height={180} borderRadius={16} />
      <Skeleton height={100} borderRadius={16} />
    </div>
  );
}

export default function DiscussionDetailPage({ params }: PageProps<"/discussions/[id]">) {
  return (
    <Suspense fallback={<DiscussionSkeleton />}>
      <DiscussionContent params={params} />
    </Suspense>
  );
}
