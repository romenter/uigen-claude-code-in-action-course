# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run setup          # Install deps + generate Prisma client + run migrations
npm run dev            # Dev server on http://localhost:3000 (Turbopack)
npm run dev:daemon     # Dev server in background, logs → logs.txt
npm run build          # Production build
npm run lint           # ESLint
npm test               # Run all tests (Vitest + jsdom)
npx vitest run src/lib/__tests__/file-system.test.ts  # Run a single test file
npm run db:reset       # Reset and re-run all migrations (destructive)
npx prisma migrate dev # Apply new schema changes
npx prisma generate    # Regenerate Prisma client after schema changes
```

> The `dev` script requires `NODE_OPTIONS='--require ./node-compat.cjs'` — already included in all npm scripts. This patches Node 25+ Web Storage globals that break SSR.

## Architecture

UIGen is an AI-powered React component generator. Users describe components in a chat; the AI writes files into an in-memory virtual file system; a live preview renders the result in an iframe using browser-native ES modules.

### Request / Response flow

1. User types a prompt → `ChatContext` (`src/lib/contexts/chat-context.tsx`) calls `POST /api/chat` via Vercel AI SDK's `useChat`.
2. The route handler (`src/app/api/chat/route.ts`) reconstructs a `VirtualFileSystem` from the serialized `files` payload, then streams a response from Claude using two tools: `str_replace_editor` and `file_manager`.
3. Tool calls stream back to the client; `FileSystemContext.handleToolCall` applies them in-browser (create / str_replace / insert / rename / delete).
4. `PreviewFrame` (`src/components/preview/PreviewFrame.tsx`) watches `refreshTrigger` from `FileSystemContext`, transforms all VFS files with Babel standalone (`src/lib/transform/jsx-transformer.ts`), builds an import map with blob URLs, and renders the result in a sandboxed `<iframe>`.

### Virtual File System

`VirtualFileSystem` (`src/lib/file-system.ts`) is an in-memory tree (path → `FileNode`). It serializes to a plain `Record<string, FileNode>` for JSON transport and DB storage. The root entry point the AI must create is `/App.jsx`.

### AI provider

`getLanguageModel()` (`src/lib/provider.ts`) returns `claude-haiku-4-5` via `@ai-sdk/anthropic` when `ANTHROPIC_API_KEY` is set; otherwise falls back to `MockLanguageModel` which streams static component code. The mock uses up to 4 steps; the real model uses up to 40.

### Auth

JWT-based sessions via `jose`, stored in an httpOnly cookie (`auth-token`). `src/lib/auth.ts` handles create/verify/delete. Middleware (`src/middleware.ts`) guards `/api/projects` and `/api/filesystem`. Anonymous users can generate components; work is preserved in `sessionStorage` (`src/lib/anon-work-tracker.ts`) and can be migrated on sign-up.

### Data model (Prisma + SQLite)

- `User`: email + bcrypt password
- `Project`: belongs to a `User?` (nullable — anonymous projects have no owner). `messages` and `data` are JSON stored as strings. `data` holds the serialized VFS; `messages` holds the full Vercel AI SDK message history.

### Component tree

```
MainContent
├── FileSystemProvider   (VFS state + handleToolCall)
│   └── ChatProvider     (wraps useAIChat, forwards tool calls to FileSystemProvider)
│       ├── ChatInterface / MessageList / MessageInput
│       └── Right panel
│           ├── PreviewFrame   (iframe with import-map + Babel transform)
│           └── Code view: FileTree + CodeEditor (Monaco)
```

### JSX transform pipeline

`createImportMap()` in `src/lib/transform/jsx-transformer.ts`:
1. Transforms every `.js/.jsx/.ts/.tsx` file in the VFS with Babel standalone.
2. Creates blob URLs for each transformed file.
3. Third-party imports (no relative prefix) are resolved to `https://esm.sh/<package>`.
4. Missing local imports get auto-generated placeholder modules.
5. CSS files are inlined as `<style>` tags; `@/` aliases map to VFS root.
6. Outputs a full HTML document with an importmap and a module script that mounts `/App.jsx`.

### System prompt constraints for AI-generated code

- Every project must have `/App.jsx` as the entrypoint (default export).
- Style with Tailwind CSS only — no inline styles.
- Local imports must use the `@/` alias (e.g. `@/components/Button`).
- No HTML files — the VFS has no index.html; the preview frame generates it.
