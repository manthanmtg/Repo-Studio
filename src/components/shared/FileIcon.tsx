"use client";

import React from "react";
import {
  FileIcon as RFileIcon,
  defaultStyles,
} from "react-file-icon";

interface FileIconProps {
  name: string;
  size?: number;
}

export function FileIcon({ name, size = 16 }: FileIconProps) {
  const lowerName = name.toLowerCase();
  const ext = getExtension(lowerName);

  // Special filenames → custom style override
  const special = SPECIAL_FILES[lowerName];
  const style = special || CUSTOM_EXT_STYLES[ext] || defaultStyles[ext] || {};

  return (
    <div className="shrink-0" style={{ width: size, height: size }}>
      <RFileIcon
        extension={special?.extension || ext}
        {...style}
        labelUppercase
      />
    </div>
  );
}

function getExtension(name: string): string {
  // Handle compound extensions like .gradle.kts
  if (name.endsWith(".gradle.kts")) return "kts";
  if (name.endsWith(".config.js") || name.endsWith(".config.ts") || name.endsWith(".config.mjs")) return "js";
  const dot = name.lastIndexOf(".");
  if (dot === -1 || dot === 0) return "";
  return name.slice(dot + 1);
}

// --- Custom styles for extensions not in defaultStyles ---

interface StyleEntry {
  color?: string;
  foldColor?: string;
  glyphColor?: string;
  labelColor?: string;
  type?: "3d" | "acrobat" | "code" | "code2" | "compressed" | "document" | "drive" | "font" | "image" | "presentation" | "settings" | "spreadsheet" | "vector" | "video";
  extension?: string;
}

const SPECIAL_FILES: Record<string, StyleEntry> = {
  dockerfile: { color: "#2496ed", labelColor: "#2496ed", type: "code", extension: "docker" },
  "docker-compose.yml": { color: "#2496ed", labelColor: "#2496ed", type: "settings", extension: "docker" },
  "docker-compose.yaml": { color: "#2496ed", labelColor: "#2496ed", type: "settings", extension: "docker" },
  makefile: { color: "#e8710a", labelColor: "#e8710a", type: "code", extension: "make" },
  "cmakelists.txt": { color: "#e8710a", labelColor: "#e8710a", type: "code", extension: "cmake" },
  ".gitignore": { color: "#f05032", labelColor: "#f05032", type: "settings", extension: "git" },
  ".gitattributes": { color: "#f05032", labelColor: "#f05032", type: "settings", extension: "git" },
  ".gitmodules": { color: "#f05032", labelColor: "#f05032", type: "settings", extension: "git" },
  ".editorconfig": { color: "#e8e8e8", labelColor: "#999", type: "settings", extension: "cfg" },
  ".env": { color: "#ecd53f", labelColor: "#d4a017", type: "settings", extension: "env" },
  ".env.local": { color: "#ecd53f", labelColor: "#d4a017", type: "settings", extension: "env" },
  ".env.production": { color: "#ecd53f", labelColor: "#d4a017", type: "settings", extension: "env" },
  ".env.development": { color: "#ecd53f", labelColor: "#d4a017", type: "settings", extension: "env" },
  "package.json": { color: "#cb3837", labelColor: "#cb3837", type: "settings", extension: "npm" },
  "tsconfig.json": { color: "#3178c6", labelColor: "#3178c6", type: "settings", extension: "ts" },
  "build.gradle": { color: "#02303a", labelColor: "#02303a", type: "code", extension: "gradle" },
  "build.gradle.kts": { color: "#02303a", labelColor: "#02303a", type: "code", extension: "gradle" },
  "settings.gradle": { color: "#02303a", labelColor: "#02303a", type: "settings", extension: "gradle" },
  "settings.gradle.kts": { color: "#02303a", labelColor: "#02303a", type: "settings", extension: "gradle" },
  gradlew: { color: "#02303a", labelColor: "#02303a", type: "code", extension: "gradle" },
  "pom.xml": { color: "#c71a36", labelColor: "#c71a36", type: "code", extension: "maven" },
  "cargo.toml": { color: "#dea584", labelColor: "#dea584", type: "settings", extension: "rust" },
  "go.mod": { color: "#00add8", labelColor: "#00add8", type: "settings", extension: "go" },
  "go.sum": { color: "#00add8", labelColor: "#00add8", type: "settings", extension: "go" },
  gemfile: { color: "#cc342d", labelColor: "#cc342d", type: "code", extension: "ruby" },
  rakefile: { color: "#cc342d", labelColor: "#cc342d", type: "code", extension: "rake" },
  "requirements.txt": { color: "#3776ab", labelColor: "#3776ab", type: "document", extension: "pip" },
  "pyproject.toml": { color: "#3776ab", labelColor: "#3776ab", type: "settings", extension: "py" },
  pipfile: { color: "#3776ab", labelColor: "#3776ab", type: "settings", extension: "pip" },
};

const CUSTOM_EXT_STYLES: Record<string, StyleEntry> = {
  // Kotlin
  kt: { color: "#a97bff", labelColor: "#7f52ff", type: "code" },
  kts: { color: "#a97bff", labelColor: "#7f52ff", type: "code" },
  // Go
  go: { color: "#00add8", labelColor: "#00add8", type: "code" },
  // Rust
  rs: { color: "#dea584", labelColor: "#dea584", type: "code" },
  // Swift
  swift: { color: "#f05138", labelColor: "#f05138", type: "code" },
  // Dart
  dart: { color: "#00b4ab", labelColor: "#00b4ab", type: "code" },
  // Scala
  scala: { color: "#dc322f", labelColor: "#dc322f", type: "code" },
  // Groovy
  groovy: { color: "#4298b8", labelColor: "#4298b8", type: "code" },
  // Vue / Svelte
  vue: { color: "#41b883", labelColor: "#41b883", type: "code" },
  svelte: { color: "#ff3e00", labelColor: "#ff3e00", type: "code" },
  // YAML / TOML
  yaml: { color: "#cb171e", labelColor: "#cb171e", type: "code" },
  toml: { color: "#9c4221", labelColor: "#9c4221", type: "settings" },
  // Shell
  sh: { color: "#89e051", labelColor: "#4d9a0f", type: "code" },
  bash: { color: "#89e051", labelColor: "#4d9a0f", type: "code" },
  zsh: { color: "#89e051", labelColor: "#4d9a0f", type: "code" },
  fish: { color: "#89e051", labelColor: "#4d9a0f", type: "code" },
  // SQL
  sql: { color: "#e38c00", labelColor: "#e38c00", type: "code" },
  // GraphQL / Proto
  graphql: { color: "#e10098", labelColor: "#e10098", type: "code" },
  gql: { color: "#e10098", labelColor: "#e10098", type: "code" },
  proto: { color: "#4285f4", labelColor: "#4285f4", type: "code" },
  // Terraform
  tf: { color: "#7b42bc", labelColor: "#7b42bc", type: "code" },
  hcl: { color: "#7b42bc", labelColor: "#7b42bc", type: "code" },
  // MDX
  mdx: { color: "#083fa1", labelColor: "#083fa1", type: "document" },
  // Lock files
  lock: { color: "#848d97", labelColor: "#848d97", type: "settings" },
  // Java types not in defaultStyles
  jar: { color: "#b07219", labelColor: "#b07219", type: "compressed" },
  war: { color: "#b07219", labelColor: "#b07219", type: "compressed" },
  // WASM
  wasm: { color: "#654ff0", labelColor: "#654ff0", type: "code" },
  // Config
  ini: { color: "#848d97", labelColor: "#848d97", type: "settings" },
  cfg: { color: "#848d97", labelColor: "#848d97", type: "settings" },
  conf: { color: "#848d97", labelColor: "#848d97", type: "settings" },
  properties: { color: "#848d97", labelColor: "#848d97", type: "settings" },
  // Less
  less: { color: "#1d365d", labelColor: "#1d365d", type: "code" },
  // Lua
  lua: { color: "#000080", labelColor: "#000080", type: "code" },
  // R
  r: { color: "#198ce7", labelColor: "#198ce7", type: "code" },
  // Bat / PS
  bat: { color: "#c1f12e", labelColor: "#8ba016", type: "code" },
  ps1: { color: "#012456", labelColor: "#012456", type: "code" },
  // RST
  rst: { color: "#848d97", labelColor: "#848d97", type: "document" },
  // XML
  xml: { color: "#0060ac", labelColor: "#0060ac", type: "code" },
};
