"use client";

import { ChevronRight } from "lucide-react";

interface BreadcrumbProps {
  repoName: string;
  filePath: string;
  onNavigate: (path: string) => void;
}

export function Breadcrumb({ repoName, filePath, onNavigate }: BreadcrumbProps) {
  const segments = filePath ? filePath.split("/") : [];

  return (
    <nav className="flex items-center gap-1 text-sm overflow-x-auto">
      <button
        onClick={() => onNavigate("")}
        className="hover:underline flex-shrink-0"
        style={{ color: "var(--accent)" }}
      >
        {repoName}
      </button>

      {segments.map((segment, index) => {
        const path = segments.slice(0, index + 1).join("/");
        const isLast = index === segments.length - 1;

        return (
          <span key={path} className="flex items-center gap-1 flex-shrink-0">
            <ChevronRight size={14} style={{ color: "var(--muted)" }} />
            {isLast ? (
              <span className="font-semibold">{segment}</span>
            ) : (
              <button
                onClick={() => onNavigate(path)}
                className="hover:underline"
                style={{ color: "var(--accent)" }}
              >
                {segment}
              </button>
            )}
          </span>
        );
      })}
    </nav>
  );
}
