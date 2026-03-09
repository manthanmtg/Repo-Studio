"use client";

import { useParams, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import {
  BarChart3,
  Users,
  FileText,
  TrendingUp,
  Loader2,
  User,
} from "lucide-react";
import { useRepoStore } from "@/store/repo-store";
import { InsightsSkeleton } from "@/components/shared/Skeletons";

interface ActivityPoint {
  date: string;
  count: number;
}

interface Contributor {
  name: string;
  email: string;
  commits: number;
}

interface ChurnFile {
  path: string;
  changeCount: number;
}

export default function InsightsPage() {
  const params = useParams();
  const router = useRouter();
  const repoId = params.repoId as string;
  const { openTabs, activeTabIndex } = useRepoStore();
  const branch = openTabs[activeTabIndex]?.branch || "main";

  const [activity, setActivity] = useState<ActivityPoint[]>([]);
  const [contributors, setContributors] = useState<Contributor[]>([]);
  const [churn, setChurn] = useState<ChurnFile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const base = new URLSearchParams({ repo: repoId, branch });

      try {
        const [actRes, contRes, churnRes] = await Promise.all([
          fetch(`/api/insights/activity?${base}`),
          fetch(`/api/insights/contributors?${base}`),
          fetch(`/api/insights/churn?${base}`),
        ]);

        const [actData, contData, churnData] = await Promise.all([
          actRes.json(),
          contRes.json(),
          churnRes.json(),
        ]);

        if (actData.data) setActivity(actData.data);
        if (contData.contributors) setContributors(contData.contributors);
        if (churnData.files) setChurn(churnData.files);
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [repoId, branch]);

  if (loading) return <InsightsSkeleton />;

  const totalCommits = activity.reduce((s, a) => s + a.count, 0);
  const maxCount = Math.max(...activity.map((a) => a.count), 1);

  return (
    <div className="p-6 max-w-5xl space-y-6">
      <div className="flex items-center gap-2 mb-2">
        <BarChart3 size={20} style={{ color: "var(--accent)" }} />
        <h2 className="text-lg font-semibold">Insights</h2>
        <span className="text-xs ml-2" style={{ color: "var(--muted)" }}>
          Branch: {branch}
        </span>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-3 gap-4">
        <StatCard
          icon={<TrendingUp size={16} />}
          label="Commits (last year)"
          value={totalCommits.toString()}
        />
        <StatCard
          icon={<Users size={16} />}
          label="Contributors"
          value={contributors.length.toString()}
        />
        <StatCard
          icon={<FileText size={16} />}
          label="Most changed files"
          value={churn.length.toString()}
        />
      </div>

      {/* Activity Chart */}
      <div
        className="rounded-lg p-5"
        style={{
          background: "var(--card)",
          border: "1px solid var(--border)",
        }}
      >
        <h3 className="text-sm font-semibold mb-4 flex items-center gap-2">
          <TrendingUp size={14} style={{ color: "var(--accent)" }} />
          Commit Activity
        </h3>
        {activity.length === 0 ? (
          <p className="text-xs text-center py-8" style={{ color: "var(--muted)" }}>
            No activity data available
          </p>
        ) : (
          <div className="flex items-end gap-[2px]" style={{ height: "120px" }}>
            {activity.map((point) => {
              const height = Math.max((point.count / maxCount) * 100, 2);
              return (
                <div
                  key={point.date}
                  className="flex-1 rounded-t transition-all hover:opacity-80"
                  style={{
                    height: `${height}%`,
                    background: "var(--accent)",
                    minWidth: "3px",
                  }}
                  title={`${point.date}: ${point.count} commits`}
                />
              );
            })}
          </div>
        )}
        {activity.length > 0 && (
          <div
            className="flex justify-between mt-2 text-[10px]"
            style={{ color: "var(--muted)" }}
          >
            <span>{activity[0]?.date}</span>
            <span>{activity[activity.length - 1]?.date}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* Contributors */}
        <div
          className="rounded-lg p-5"
          style={{
            background: "var(--card)",
            border: "1px solid var(--border)",
          }}
        >
          <h3 className="text-sm font-semibold mb-4 flex items-center gap-2">
            <Users size={14} style={{ color: "var(--accent)" }} />
            Top Contributors
          </h3>
          {contributors.length === 0 ? (
            <p className="text-xs text-center py-8" style={{ color: "var(--muted)" }}>
              No contributor data
            </p>
          ) : (
            <div className="space-y-2">
              {contributors.slice(0, 10).map((c, i) => {
                const barWidth =
                  Math.max(
                    (c.commits / (contributors[0]?.commits || 1)) * 100,
                    5
                  );
                return (
                  <div key={c.email} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-5 text-right shrink-0"
                          style={{ color: "var(--muted)" }}
                        >
                          {i + 1}.
                        </span>
                        <User size={11} style={{ color: "var(--muted)" }} />
                        <span className="truncate">{c.name}</span>
                      </div>
                      <span
                        className="shrink-0 ml-2"
                        style={{ color: "var(--muted)" }}
                      >
                        {c.commits}
                      </span>
                    </div>
                    <div
                      className="h-1 rounded-full ml-7"
                      style={{ background: "var(--background)" }}
                    >
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${barWidth}%`,
                          background: "var(--accent)",
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* File Churn */}
        <div
          className="rounded-lg p-5"
          style={{
            background: "var(--card)",
            border: "1px solid var(--border)",
          }}
        >
          <h3 className="text-sm font-semibold mb-4 flex items-center gap-2">
            <FileText size={14} style={{ color: "var(--accent)" }} />
            Most Changed Files
          </h3>
          {churn.length === 0 ? (
            <p className="text-xs text-center py-8" style={{ color: "var(--muted)" }}>
              No file churn data
            </p>
          ) : (
            <div className="space-y-1.5">
              {churn.slice(0, 15).map((f) => {
                const barWidth = Math.max(
                  (f.changeCount / (churn[0]?.changeCount || 1)) * 100,
                  5
                );
                return (
                  <button
                    key={f.path}
                    onClick={() =>
                      router.push(`/repo/${repoId}/blob/${branch}/${f.path}`)
                    }
                    className="w-full text-left group"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span
                        className="truncate flex-1 group-hover:underline"
                        style={{ color: "var(--foreground)" }}
                      >
                        {f.path}
                      </span>
                      <span
                        className="shrink-0 ml-2 tabular-nums"
                        style={{ color: "var(--muted)" }}
                      >
                        {f.changeCount}
                      </span>
                    </div>
                    <div
                      className="h-1 rounded-full mt-0.5"
                      style={{ background: "var(--background)" }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${barWidth}%`,
                          background: "var(--warning, var(--accent))",
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div
      className="rounded-lg p-4"
      style={{
        background: "var(--card)",
        border: "1px solid var(--border)",
      }}
    >
      <div className="flex items-center gap-2 mb-1">
        <span style={{ color: "var(--accent)" }}>{icon}</span>
        <span className="text-xs" style={{ color: "var(--muted)" }}>
          {label}
        </span>
      </div>
      <p className="text-2xl font-bold">{value}</p>
    </div>
  );
}
