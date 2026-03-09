import { NextRequest, NextResponse } from "next/server";
import { getRepoById } from "@/lib/repo-registry";
import { getBranches } from "@/lib/git/service";
import { withCache, buildCacheKey, CACHE_TTL } from "@/lib/cache";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const repoId = searchParams.get("repo");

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

    const cacheKey = buildCacheKey("branches", repo.path);
    const branches = await withCache(
      cacheKey,
      () => getBranches(repo.path),
      CACHE_TTL.BRANCHES
    );

    return NextResponse.json({ branches });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to get branches";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
