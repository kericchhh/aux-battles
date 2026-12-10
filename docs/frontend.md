# Frontend

The web client is a Vite, React, TypeScript, Tailwind CSS v4 and shadcn/ui app in `web/`, managed with pnpm. The working agreement in [AGENTS.md](../AGENTS.md) applies to it unchanged.

- Before proposing a frontend change, consult the official [React](https://react.dev/reference/react), [Tailwind CSS](https://tailwindcss.com/docs), [shadcn/ui](https://ui.shadcn.com/docs), [TanStack Query](https://tanstack.com/query/latest/docs/framework/react/overview), [React Router](https://reactrouter.com/home), [Motion](https://motion.dev/docs/react) and [three.js](https://threejs.org/docs/) documentation.
- The client calls the API through `/api`, which the Vite dev server proxies to `http://localhost:8080` (override with `API_URL`). Keep requests same-origin; the API uses `SameSite=Lax` session cookies and no CORS.
- Server state lives in TanStack Query; do not add a global store without approval.
- Styling:
  - Read [DESIGN.md](../DESIGN.md) before changing how anything in `web/` looks or moves: new or changed UI, CSS and tokens, motion, or the 3D desk. Ask before departing from it, and record each approved departure in its Decisions Log.
  - Design tokens live in `web/src/styles/theme.css`; use them, never raw hex values in components.
  - Keep `className` in JSX to short layout utilities (roughly five or fewer). Move a single element's look into a semantic class in `web/src/styles/`, with variants selected by `data-*` attributes; extract a React component for anything larger.
- Accessibility:
  - Use semantic landmarks and one `h1` per page, and keep the skip link working.
  - Every input needs a visible label, with errors linked through `aria-describedby`.
  - Everything must work from the keyboard with a visible focus ring.
  - Announce asynchronous results with live regions.
  - Text must meet WCAG AA contrast, and touch targets must be at least 44px.
  - Respect `prefers-reduced-motion`.
- Validation, from `web/`: `pnpm check`, the same gate CI runs: typecheck, strict lint (size, complexity and one-job limits), format, duplicate code (`jscpd`), unused code (`knip`), tests with axe checks, and build. Fix a failure at its cause; change the gate's thresholds or exceptions only with approval. For UI changes, also run the app against a local API and check phone and desktop widths in a browser. Never use the developer's app database for this; use a disposable PostgreSQL container.
- End-to-end: `E2E_DATABASE_URL=<disposable, migrated database> pnpm e2e` starts the API on :8080 and Vite on :5181 and runs `web/e2e/`.
- Reviewers run `pnpm check` themselves, include its output, and treat any failure as a blocker. They then review by hand for duplication and non-optimal code that the tools miss, and additionally check accessibility, responsive layout, loading, empty and error states, and adherence to DESIGN.md and the styling rules above.
