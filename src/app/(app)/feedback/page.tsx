import { MessageSquarePlus } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { PageSkeleton } from "@/components/page-skeleton";
import { SectionReady } from "@/components/section-ready";
import { FeedbackForm } from "@/features/feedback/components/feedback-form";
import { FeedbackList } from "@/features/feedback/components/feedback-list";
import { getFeedback } from "@/features/feedback/queries";

export const metadata: Metadata = { title: "Feedback" };

export default function FeedbackPage() {
  return (
    <>
      <PageHeader
        title="Feedback"
        description="Ideas, fixes and requests for DoneDone. Everyone in the household can see them."
      />
      <div className="space-y-6">
        <section className="rounded-xl border bg-card p-4 shadow-xs sm:p-6">
          <h2 className="mb-4 text-lg leading-7">Send feedback</h2>
          <FeedbackForm />
        </section>
        <Suspense fallback={<PageSkeleton />}>
          <FeedbackItems />
        </Suspense>
      </div>
    </>
  );
}

async function FeedbackItems() {
  const { items, isAdmin } = await getFeedback();
  if (!items.length) {
    return (
      <>
        <SectionReady />
        <EmptyState
          icon={MessageSquarePlus}
          title="Nothing yet"
          description="Ideas and fixes you send show up here."
        />
      </>
    );
  }
  return <FeedbackList items={items} isAdmin={isAdmin} />;
}
