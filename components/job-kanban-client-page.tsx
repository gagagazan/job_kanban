"use client";

import dynamic from "next/dynamic";

const JobKanbanApp = dynamic(
  () => import("@/components/job-kanban-app").then((mod) => mod.JobKanbanApp),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-screen bg-paper px-6 py-10 text-ink">
        <div className="mx-auto max-w-6xl animate-pulse rounded-[28px] border border-line bg-panel px-6 py-8">
          <div className="h-3 w-40 rounded-full bg-paper-strong" />
          <div className="mt-4 h-16 w-96 max-w-full rounded-[20px] bg-paper-strong" />
          <div className="mt-6 h-6 w-[70%] rounded-full bg-paper-strong" />
          <div className="mt-8 grid gap-4 md:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-32 rounded-[24px] border border-line bg-paper-strong"
              />
            ))}
          </div>
        </div>
      </div>
    ),
  },
);

export function JobKanbanClientPage() {
  return <JobKanbanApp />;
}
