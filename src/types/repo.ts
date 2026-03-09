export interface Repository {
  id: string;
  name: string;
  path: string;
  defaultBranch: string;
}

export interface RepoTab {
  repoId: string;
  repoName: string;
  branch: string;
  activeFile: string | null;
  lastRoute: string;
}
