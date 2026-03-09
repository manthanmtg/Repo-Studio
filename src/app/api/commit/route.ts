import { NextRequest, NextResponse } from "next/server";
import { getRepoById } from "@/lib/repo-registry";
import { getCommitDetail } from "@/lib/git/service";
import { withCache, buildCacheKey, CACHE_TTL } from "@/lib/cache";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const repoId = searchParams.get("repo");
    const hash = searchParams.get("hash");

    if (!repoId) {
      return NextResponse.json(
        { error: "Repository ID is required" },
        { status: 400 }
      );
    }

    if (!hash) {
      return NextResponse.json(
        { error: "Commit hash is required" },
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

    const cacheKey = buildCacheKey("commit", repo.path, hash);
    const commit = await withCache(
      cacheKey,
      () => getCommitDetail(repo.path, hash),
      CACHE_TTL.COMMIT_DETAIL
    );

    return NextResponse.json(commit);
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to get commit details";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
