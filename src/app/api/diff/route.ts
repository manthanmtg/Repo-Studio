import { NextRequest, NextResponse } from "next/server";
import { getRepoById } from "@/lib/repo-registry";
import { getFileDiff } from "@/lib/git/service";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const repoId = searchParams.get("repo");
    const hash = searchParams.get("hash");
    const path = searchParams.get("path");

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

    const diff = await getFileDiff(repo.path, hash, path);
    return NextResponse.json(diff);
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to get diff";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
