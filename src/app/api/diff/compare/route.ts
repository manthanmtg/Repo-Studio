import { NextRequest, NextResponse } from "next/server";
import { getRepoById } from "@/lib/repo-registry";
import { compareBranches } from "@/lib/git/service";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const repoId = searchParams.get("repo");
    const base = searchParams.get("base");
    const head = searchParams.get("head");

    if (!repoId) {
      return NextResponse.json(
        { error: "Repository ID is required" },
        { status: 400 }
      );
    }

    if (!base || !head) {
      return NextResponse.json(
        { error: "Both base and head refs are required" },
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

    const result = await compareBranches(repo.path, base, head);
    return NextResponse.json(result);
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to compare refs";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
