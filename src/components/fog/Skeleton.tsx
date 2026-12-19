import React from 'react';

/** Skeleton loading blocks — shimmer in the ink/amber/teal palette.
 * Heights approximate the real content so nothing jumps when data lands. */

export function Skel({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`fog-skeleton ${className}`} />;
}

export function ResultSkeleton() {
  return (
    <div
      className="glass-card rounded-2xl p-4 sm:p-5 space-y-4"
      role="status"
      aria-busy="true"
      aria-label="Checking live train status"
    >
      <div className="flex items-center justify-between gap-3">
        <Skel className="h-7 w-44 rounded-full" />
        <Skel className="h-6 w-24 rounded-full" />
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <Skel className="h-20 rounded-xl" />
        <Skel className="h-20 rounded-xl" />
      </div>
      <Skel className="h-[300px] sm:h-[340px] rounded-xl" />
      <div className="grid sm:grid-cols-3 gap-3">
        <Skel className="h-24 rounded-xl" />
        <Skel className="h-24 rounded-xl" />
        <Skel className="h-24 rounded-xl" />
      </div>
      <span className="sr-only">Loading live result…</span>
    </div>
  );
}

export function RoutesSkeleton() {
  return (
    <div className="mt-3 space-y-2" role="status" aria-busy="true" aria-label="Loading alternative trains">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-center justify-between gap-3 rounded-xl bg-[#F8FAFC]/80 border border-[#1B3A5C]/10 px-3.5 py-2.5">
          <Skel className="h-4 w-40 rounded" />
          <Skel className="h-4 w-28 rounded" />
        </div>
      ))}
      <span className="sr-only">Loading alternatives…</span>
    </div>
  );
}

export function PnrSkeleton() {
  return (
    <div className="mt-3 rounded-xl bg-[#F8FAFC]/80 border border-[#1B3A5C]/12 p-4 space-y-2.5" role="status" aria-busy="true" aria-label="Checking PNR status">
      <Skel className="h-5 w-52 rounded" />
      <Skel className="h-4 w-72 max-w-full rounded" />
      <Skel className="h-9 w-full rounded-lg" />
      <Skel className="h-9 w-full rounded-lg" />
      <span className="sr-only">Loading PNR status…</span>
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-10 space-y-4" role="status" aria-busy="true" aria-label="Loading page">
      <Skel className="h-9 w-72 max-w-full rounded-lg" />
      <Skel className="h-4 w-96 max-w-full rounded" />
      <div className="grid sm:grid-cols-3 gap-4 pt-2">
        <Skel className="h-36 rounded-2xl" />
        <Skel className="h-36 rounded-2xl" />
        <Skel className="h-36 rounded-2xl" />
      </div>
      <Skel className="h-64 rounded-2xl" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
