import { NextRequest, NextResponse } from "next/server";
import { getRepos, addRepo, removeRepo } from "@/lib/repo-registry";

export const runtime = "nodejs";

export async function GET() {
  try {
    const repos = getRepos();
    return NextResponse.json({ repos });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to get repositories";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { path } = body;

    if (!path || typeof path !== "string") {
      return NextResponse.json(
        { error: "Repository path is required" },
        { status: 400 }
      );
    }

    const repo = await addRepo(path);
    return NextResponse.json({ repo });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to add repository";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const repoId = searchParams.get("repoId");

    if (!repoId) {
      return NextResponse.json(
        { error: "Repository ID is required" },
        { status: 400 }
      );
    }

    const removed = removeRepo(repoId);
    if (!removed) {
      return NextResponse.json(
        { error: "Repository not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to remove repository";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
