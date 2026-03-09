import { NextRequest, NextResponse } from "next/server";
import { getRepoById } from "@/lib/repo-registry";
import { getFileChurn } from "@/lib/git/service";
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

    const cacheKey = buildCacheKey(repo.path, "churn", branch);
    const cached = getCached<{ path: string; changeCount: number }[]>(cacheKey);
    if (cached) return NextResponse.json({ files: cached });

    const files = await getFileChurn(repo.path, branch);
    setCached(cacheKey, files, 5 * 60 * 1000);
    return NextResponse.json({ files });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to get file churn";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
