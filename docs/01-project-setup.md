# RepoStudio — Project Setup Checklist

## Initialize Project

- [ ] Create Next.js app (`npx create-next-app@latest` with App Router, TypeScript, TailwindCSS)
- [ ] Configure `port: 4545` in dev/start scripts
- [ ] Set up project directory structure:
  ```
  src/
    app/           # Next.js App Router pages & layouts
    components/    # React UI components
    lib/           # Core libraries (git service, cache, utils)
    hooks/         # Custom React hooks
    store/         # Zustand state stores
    types/         # TypeScript type definitions
    styles/        # Global styles
  ```
- [ ] Configure `tsconfig.json` path aliases (`@/`)

## Install Core Dependencies

- [ ] `tailwindcss` + `postcss` + `autoprefixer` (via create-next-app)
- [ ] `@monaco-editor/react` — code viewer + diff viewer
- [ ] `zustand` — state management
- [ ] `shiki` — syntax highlighting (for non-editor views)
- [ ] `lru-cache` — caching layer
- [ ] `lucide-react` — icons
- [ ] `cmdk` — command palette

## Install Dev Dependencies

- [ ] `eslint` + `prettier` (standard config)
- [ ] `@types/node`

## Configure Tooling

- [ ] ESLint config
- [ ] Prettier config
- [ ] `.gitignore` (node_modules, .next, etc.)
- [ ] `README.md` with basic project description

## Verify Setup

- [ ] `npm run dev` starts on `localhost:4545`
- [ ] App renders a blank shell layout
- [ ] TailwindCSS utility classes work
- [ ] TypeScript compiles without errors
