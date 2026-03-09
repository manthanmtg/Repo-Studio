import { NextRequest, NextResponse } from "next/server";
import { getRepoById } from "@/lib/repo-registry";
import { getFileContent } from "@/lib/git/service";
import { withCache, buildCacheKey, CACHE_TTL } from "@/lib/cache";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const repoId = searchParams.get("repo");
    const branch = searchParams.get("branch") || "main";
    const path = searchParams.get("path");

    if (!repoId) {
      return NextResponse.json(
        { error: "Repository ID is required" },
        { status: 400 }
      );
    }

    if (!path) {
      return NextResponse.json(
        { error: "File path is required" },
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

    const cacheKey = buildCacheKey("blob", repo.path, branch, path);
    const file = await withCache(
      cacheKey,
      () => getFileContent(repo.path, branch, path),
      CACHE_TTL.BLOB
    );

    return NextResponse.json(file);
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to get file content";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
