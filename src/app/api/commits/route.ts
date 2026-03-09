import { NextRequest, NextResponse } from "next/server";
import { getRepoById } from "@/lib/repo-registry";
import { getCommits } from "@/lib/git/service";
import { withCache, buildCacheKey, CACHE_TTL } from "@/lib/cache";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const repoId = searchParams.get("repo");
    const branch = searchParams.get("branch") || "main";
    const page = parseInt(searchParams.get("page") || "1", 10);
    const author = searchParams.get("author") || undefined;
    const path = searchParams.get("path") || undefined;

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

    const cacheKey = buildCacheKey(
      "commits",
      repo.path,
      branch,
      String(page),
      author || "",
      path || ""
    );
    const result = await withCache(
      cacheKey,
      () => getCommits(repo.path, branch, { page, author, path }),
      CACHE_TTL.COMMITS
    );

    return NextResponse.json(result);
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to get commits";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
