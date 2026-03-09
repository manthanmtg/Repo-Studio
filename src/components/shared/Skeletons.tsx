"use client";

import React from "react";

function Bone({
  className = "",
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div
      className={`animate-pulse rounded ${className}`}
      style={{ background: "var(--card-hover)", ...style }}
    />
  );
}

export function CommitListSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="p-6 max-w-4xl space-y-1">
      <div className="flex items-center gap-2 mb-6">
        <Bone className="w-5 h-5 rounded-full" />
        <Bone className="w-24 h-5" />
        <Bone className="w-16 h-4" />
      </div>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-3 p-3 rounded-lg"
          style={{ border: "1px solid var(--border)" }}
        >
          <Bone className="w-4 h-4 rounded-full shrink-0" />
          <div className="flex-1 space-y-2">
            <Bone className="h-4" style={{ width: `${60 + Math.random() * 30}%` }} />
            <div className="flex gap-2">
              <Bone className="w-20 h-3" />
              <Bone className="w-16 h-3" />
            </div>
          </div>
          <Bone className="w-16 h-6 rounded shrink-0" />
        </div>
      ))}
    </div>
  );
}

export function BranchListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="p-6 max-w-4xl space-y-1">
      <div className="flex items-center gap-2 mb-6">
        <Bone className="w-5 h-5 rounded-full" />
        <Bone className="w-24 h-5" />
        <Bone className="w-12 h-4" />
      </div>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-3 p-3 rounded-lg"
          style={{ border: "1px solid var(--border)" }}
        >
          <Bone className="w-4 h-4 rounded-full shrink-0" />
          <div className="flex-1 space-y-2">
            <Bone className="h-4 w-32" />
            <Bone className="h-3" style={{ width: `${40 + Math.random() * 40}%` }} />
          </div>
          <Bone className="w-16 h-4 shrink-0" />
        </div>
      ))}
    </div>
  );
}

export function TagListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="p-6 max-w-4xl space-y-1">
      <div className="flex items-center gap-2 mb-6">
        <Bone className="w-5 h-5 rounded-full" />
        <Bone className="w-16 h-5" />
        <Bone className="w-10 h-4" />
      </div>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-3 p-3 rounded-lg"
          style={{ border: "1px solid var(--border)" }}
        >
          <Bone className="w-4 h-4 rounded-full shrink-0" />
          <div className="flex-1 space-y-2">
            <Bone className="h-4 w-28" />
            <Bone className="h-3 w-48" />
          </div>
          <Bone className="w-16 h-6 rounded shrink-0" />
        </div>
      ))}
    </div>
  );
}

export function CommitDetailSkeleton() {
  return (
    <div className="p-6 max-w-4xl space-y-6">
      {/* Header */}
      <div className="space-y-3">
        <Bone className="h-6 w-3/4" />
        <div className="flex gap-4">
          <Bone className="w-24 h-4" />
          <Bone className="w-20 h-4" />
          <Bone className="w-16 h-4" />
        </div>
      </div>
      {/* Stats */}
      <div className="flex gap-3">
        <Bone className="w-24 h-8 rounded-lg" />
        <Bone className="w-24 h-8 rounded-lg" />
        <Bone className="w-24 h-8 rounded-lg" />
      </div>
      {/* File list */}
      <div className="space-y-1">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-2 p-2 rounded">
            <Bone className="w-4 h-4 shrink-0" />
            <Bone className="h-4 flex-1" style={{ maxWidth: `${50 + Math.random() * 40}%` }} />
            <Bone className="w-12 h-4 shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function BlobViewerSkeleton() {
  return (
    <div className="p-6 space-y-4">
      {/* File header */}
      <div className="flex items-center gap-2">
        <Bone className="w-4 h-4" />
        <Bone className="h-4 w-64" />
        <div className="ml-auto flex gap-2">
          <Bone className="w-16 h-6 rounded" />
          <Bone className="w-16 h-6 rounded" />
        </div>
      </div>
      {/* Code lines */}
      <div
        className="rounded-lg p-4 space-y-2"
        style={{ border: "1px solid var(--border)" }}
      >
        {Array.from({ length: 20 }).map((_, i) => (
          <div key={i} className="flex gap-3">
            <Bone className="w-8 h-4 shrink-0" />
            <Bone className="h-4" style={{ width: `${20 + Math.random() * 60}%` }} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function BlameViewSkeleton() {
  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <Bone className="w-5 h-5 rounded-full" />
        <Bone className="h-5 w-48" />
      </div>
      <div
        className="rounded-lg overflow-hidden"
        style={{ border: "1px solid var(--border)" }}
      >
        {Array.from({ length: 15 }).map((_, i) => (
          <div
            key={i}
            className="flex"
            style={{ borderBottom: "1px solid var(--border)" }}
          >
            <Bone className="w-48 h-6 rounded-none" style={{ margin: 6 }} />
            <Bone className="w-8 h-6 rounded-none" style={{ margin: 6 }} />
            <Bone className="flex-1 h-6 rounded-none" style={{ margin: 6, maxWidth: `${30 + Math.random() * 50}%` }} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function InsightsSkeleton() {
  return (
    <div className="p-6 max-w-5xl space-y-6">
      <div className="flex items-center gap-2 mb-4">
        <Bone className="w-5 h-5 rounded-full" />
        <Bone className="h-5 w-24" />
      </div>
      {/* Stat cards */}
      <div className="grid grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="p-4 rounded-lg space-y-2"
            style={{ border: "1px solid var(--border)" }}
          >
            <Bone className="w-20 h-3" />
            <Bone className="w-16 h-7" />
          </div>
        ))}
      </div>
      {/* Chart */}
      <div
        className="p-4 rounded-lg"
        style={{ border: "1px solid var(--border)" }}
      >
        <Bone className="w-32 h-4 mb-4" />
        <Bone className="w-full h-48 rounded" />
      </div>
      {/* Lists */}
      <div className="grid grid-cols-2 gap-4">
        {[1, 2].map((g) => (
          <div
            key={g}
            className="p-4 rounded-lg space-y-3"
            style={{ border: "1px solid var(--border)" }}
          >
            <Bone className="w-28 h-4" />
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center gap-2">
                <Bone className="w-6 h-6 rounded-full shrink-0" />
                <Bone className="flex-1 h-4" />
                <Bone className="w-10 h-4 shrink-0" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function CompareViewSkeleton() {
  return (
    <div className="p-6 max-w-4xl space-y-6">
      <div className="flex items-center gap-2">
        <Bone className="w-5 h-5 rounded-full" />
        <Bone className="h-5 w-48" />
      </div>
      <div className="flex gap-3">
        <Bone className="w-24 h-8 rounded-lg" />
        <Bone className="w-24 h-8 rounded-lg" />
        <Bone className="w-24 h-8 rounded-lg" />
      </div>
      <div className="space-y-1">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-2 p-2.5 rounded"
            style={{ border: "1px solid var(--border)" }}
          >
            <Bone className="w-4 h-4 shrink-0" />
            <Bone className="h-4 flex-1" style={{ maxWidth: `${40 + Math.random() * 40}%` }} />
            <Bone className="w-14 h-4 shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}
