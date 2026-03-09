export type SidebarSection =
  | "files"
  | "commits"
  | "branches"
  | "tags"
  | "search"
  | "insights";

export interface UIState {
  sidebarSection: SidebarSection;
  sidebarCollapsed: boolean;
  commandPaletteOpen: boolean;
}
