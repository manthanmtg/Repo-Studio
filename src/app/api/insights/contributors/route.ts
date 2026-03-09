import { NextRequest, NextResponse } from "next/server";
import { getRepoById } from "@/lib/repo-registry";
import { getContributors } from "@/lib/git/service";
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

    const cacheKey = buildCacheKey(repo.path, "contributors", branch);
    const cached = getCached<{ name: string; email: string; commits: number }[]>(cacheKey);
    if (cached) return NextResponse.json({ contributors: cached });

    const contributors = await getContributors(repo.path, branch);
    setCached(cacheKey, contributors, 5 * 60 * 1000);
    return NextResponse.json({ contributors });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to get contributors";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
