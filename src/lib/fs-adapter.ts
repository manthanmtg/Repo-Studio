/**
 * File System Access API adapter for isomorphic-git.
 *
 * Wraps a FileSystemDirectoryHandle into a Node.js-like `fs` object
 * that isomorphic-git can use for read-only git operations in the browser.
 */

class NotFoundError extends Error {
  code = "ENOENT";
  constructor(path: string) {
    super(`ENOENT: no such file or directory, '${path}'`);
  }
}

class NotDirError extends Error {
  code = "ENOTDIR";
  constructor(path: string) {
    super(`ENOTDIR: not a directory, '${path}'`);
  }
}

function splitPath(filepath: string): string[] {
  return filepath
    .replace(/^\/+/, "")
    .split("/")
    .filter(Boolean);
}

async function resolveDir(
  root: FileSystemDirectoryHandle,
  parts: string[]
): Promise<FileSystemDirectoryHandle> {
  let current = root;
  for (const part of parts) {
    try {
      current = await current.getDirectoryHandle(part);
    } catch {
      throw new NotFoundError(parts.join("/"));
    }
  }
  return current;
}

export function createFsAdapter(rootHandle: FileSystemDirectoryHandle) {
  const fs = {
    promises: {
      readFile: async (
        filepath: string,
        options?: { encoding?: string } | string
      ): Promise<Uint8Array | string> => {
        const parts = splitPath(filepath);
        if (parts.length === 0) throw new NotFoundError(filepath);

        const dirParts = parts.slice(0, -1);
        const fileName = parts[parts.length - 1];

        const dir = await resolveDir(rootHandle, dirParts);
        let fileHandle: FileSystemFileHandle;
        try {
          fileHandle = await dir.getFileHandle(fileName);
        } catch {
          throw new NotFoundError(filepath);
        }

        const file = await fileHandle.getFile();

        const enc =
          typeof options === "string"
            ? options
            : options?.encoding;

        if (enc === "utf8" || enc === "utf-8") {
          return await file.text();
        }
        return new Uint8Array(await file.arrayBuffer());
      },

      stat: async (filepath: string) => {
        const parts = splitPath(filepath);

        if (parts.length === 0) {
          // root
          return {
            isFile: () => false,
            isDirectory: () => true,
            isSymbolicLink: () => false,
            size: 0,
            mode: 0o40755,
            mtimeMs: Date.now(),
            ctimeMs: Date.now(),
          };
        }

        const dirParts = parts.slice(0, -1);
        const name = parts[parts.length - 1];
        const parentDir = await resolveDir(rootHandle, dirParts);

        // Try as file first
        try {
          const fh = await parentDir.getFileHandle(name);
          const file = await fh.getFile();
          return {
            isFile: () => true,
            isDirectory: () => false,
            isSymbolicLink: () => false,
            size: file.size,
            mode: 0o100644,
            mtimeMs: file.lastModified,
            ctimeMs: file.lastModified,
          };
        } catch {
          // Try as directory
          try {
            await parentDir.getDirectoryHandle(name);
            return {
              isFile: () => false,
              isDirectory: () => true,
              isSymbolicLink: () => false,
              size: 0,
              mode: 0o40755,
              mtimeMs: Date.now(),
              ctimeMs: Date.now(),
            };
          } catch {
            throw new NotFoundError(filepath);
          }
        }
      },

      lstat: async (filepath: string) => {
        return fs.promises.stat(filepath);
      },

      readdir: async (filepath: string): Promise<string[]> => {
        const parts = splitPath(filepath);
        const dir = await resolveDir(rootHandle, parts);
        const entries: string[] = [];
        // Use values() iterator — cast needed for older TS DOM typings
        const iter = (dir as any).values() as AsyncIterable<FileSystemHandle>;
        for await (const handle of iter) {
          entries.push(handle.name);
        }
        return entries;
      },

      readlink: async (filepath: string): Promise<string> => {
        // File System Access API doesn't support symlinks; throw ENOENT
        throw new NotFoundError(filepath);
      },

      // Write operations — stubs for read-only usage
      writeFile: async (): Promise<void> => {},
      mkdir: async (): Promise<void> => {},
      rmdir: async (): Promise<void> => {},
      unlink: async (): Promise<void> => {},
      symlink: async (): Promise<void> => {},
      chmod: async (): Promise<void> => {},
    },
  };

  return fs;
}

export type FsAdapter = ReturnType<typeof createFsAdapter>;
