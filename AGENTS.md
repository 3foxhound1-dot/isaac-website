# ISAAC website · Codex and Gemini

ISAAC is the Indian Synergy of Astronomy and Astrophysics Clubs, a student-led network across India. The owner leads design, copy and product decisions. Handle implementation, Git, preview and testing. Explain results in everyday language. Work on the requested page or feature, show it, and pause for feedback before expanding scope.

## Fresh chat

1. Read [HANDOFF.md](HANDOFF.md) for current work, open questions and preview details. Read [DESIGN.md](DESIGN.md) for UI, content or imagery. Only open older guides or source collections when relevant.
2. From this directory run `git status -sb`, `git log -1 --oneline` and `git diff --stat`. Inspect the specific files you will touch, including untracked files. Check live files against the notes. The owner's latest instructions take priority.
3. For a review, question or preview-only task, stay read-only. For edits, follow the coordination steps below.

## Sharing one checkout

- **Codex** usually owns new features, multi-file changes, architecture, tricky bugs and integration. **Gemini / Antigravity** usually owns small layout adjustments, copy, asset swaps and visual reviews. The owner can assign either assistant explicitly.
- Use one editor at a time in this checkout. Before editing, reread the **Active edit** line in HANDOFF.md. If free, replace it with the assistant, task, files and start time. Reread it to check for a collision. This is a coordination note, not a software lock.
- If another task is active, review or investigate without writing or rebuilding. Check for an explicit handover or cancellation before taking over. A new chat alone does not end the previous task.
- Recheck target files immediately before patching. Preserve other work, including unstaged and untracked changes. Keep edits narrow. If another edit overlaps, reconcile it from the current file or ask about the specific conflict. Avoid repo-wide formatting, reset, clean, stash or branch changes under another editor.
- At completion, reread HANDOFF.md, replace **Last change** with a short dated result, files, checks and outstanding issues, and release your own Active edit line. If interrupted, record the resume point when possible. Keep the handoff short. Update DESIGN.md when the owner adopts a lasting decision.

## Local workflow

- Work on a feature branch. Continue an existing feature for related work. Create a focused branch from a clean baseline for a new task. If the checkout contains shared uncommitted work, preserve it and agree on a checkpoint before splitting branches. Never edit `main` directly.
- Keep work local by default. The owner wants to review before commits, pushes, PRs, public sharing or deployments. Use explicit authorization for those actions. `origin` is the owner's fork and `upstream` is the original project.
- Windows PowerShell uses `npm.cmd`. Reuse existing dependencies. Avoid forced dependency upgrades and lockfile churn. Keep source edits in `src/` and approved web assets in `public/`. A build regenerates `dist/`.
- React 19, TypeScript, Vite and plain CSS. Check `package.json` and the lockfile for versions. Routing, metadata, shared page layout and session handling live in `src/App.tsx`. Preserve URL queries, hashes, browser history and sign-in redirects. Follow the exact filename case used in imports.
- Local builds can reach the live Supabase project via `src/supabase.ts`. Use visual checks or test fixtures for design work. Keep real accounts, emails, subscriptions, storage and database writes out of routine preview tests. Keep secrets, responses and original datasets out of the repository.

## Verify and show

- For code changes, lint the changed TypeScript files with `node_modules/.bin/eslint.cmd` followed by their paths. Run `npm.cmd run build` for the shared preview. Check `git diff --check` and review your own changes. Report failures accurately, including anything that predates the task.
- Check affected routes and interactions in a browser. See the handoff for the shared server and DESIGN.md for sizes. Share the direct local URL and a screenshot when useful. Say what changed, what you checked and what still needs review.
- For documentation-only edits, verify paths, links and facts against the working tree. Skip the app rebuild.
