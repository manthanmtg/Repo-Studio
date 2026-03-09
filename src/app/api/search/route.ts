import { NextRequest, NextResponse } from "next/server";
import { getRepoById } from "@/lib/repo-registry";
import { searchFiles, searchText, searchCommits } from "@/lib/git/service";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const repoId = searchParams.get("repo");
    const query = searchParams.get("query");
    const type = searchParams.get("type") || "text";
    const branch = searchParams.get("branch") || "main";

    if (!repoId) {
      return NextResponse.json(
        { error: "Repository ID is required" },
        { status: 400 }
      );
    }

    if (!query) {
      return NextResponse.json(
        { error: "Search query is required" },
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

    if (type === "file") {
      const results = await searchFiles(repo.path, branch, query);
      return NextResponse.json({ type: "file", results });
    }

    if (type === "commit") {
      const results = await searchCommits(repo.path, branch, query);
      return NextResponse.json({ type: "commit", results });
    }

    // Default: text search
    const regex = searchParams.get("regex") === "true";
    const results = await searchText(repo.path, branch, query, { regex });
    return NextResponse.json({ type: "text", results });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Search failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
