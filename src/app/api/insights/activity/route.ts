import { NextRequest, NextResponse } from "next/server";
import { getRepoById } from "@/lib/repo-registry";
import { getCommitActivity } from "@/lib/git/service";
import { getCached, setCached, buildCacheKey } from "@/lib/cache";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const repoId = searchParams.get("repo");
    const branch = searchParams.get("branch") || "main";

    if (!repoId) {
      return NextResponse.json(
        { error: "Repository ID is required" },
        { status: 400 }
      );
    }

    const repo = getRepoById(repoId);
    if (!repo) {
      return NextResponse.json(
        { error: "Repository not found" },
        { status: 404 }
      );
    }

    const cacheKey = buildCacheKey(repo.path, "activity", branch);
    const cached = getCached<{ date: string; count: number }[]>(cacheKey);
    if (cached) return NextResponse.json({ data: cached });

    const data = await getCommitActivity(repo.path, branch);
    setCached(cacheKey, data, 5 * 60 * 1000);
    return NextResponse.json({ data });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to get activity";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
