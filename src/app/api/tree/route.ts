import { NextRequest, NextResponse } from "next/server";
import { getRepoById } from "@/lib/repo-registry";
import { getTree } from "@/lib/git/service";
import { withCache, buildCacheKey, CACHE_TTL } from "@/lib/cache";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const repoId = searchParams.get("repo");
    const branch = searchParams.get("branch") || "main";
    const path = searchParams.get("path") || "";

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

    const cacheKey = buildCacheKey("tree", repo.path, branch, path);
    const entries = await withCache(
      cacheKey,
      () => getTree(repo.path, branch, path),
      CACHE_TTL.TREE
    );

    return NextResponse.json({ entries });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to get file tree";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
