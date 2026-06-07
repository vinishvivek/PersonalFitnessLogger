# Repository Guidelines

## Project Structure & Module Organization

FitLog is a Vite React app. The active browser entry is `src/main.jsx`, which renders `src/App.jsx` and the route tree. Shared shell UI lives in `src/components/`, screen-level routes live in `src/pages/`, and IndexedDB/Dexie setup plus domain helpers live in `src/db/db.js`. Static app assets are split between `public/` for files served as-is, such as `manifest.json`, and `src/assets/` for imported assets. Netlify serverless functions live in `netlify/functions/`; `/api/*` redirects to those functions via `netlify.toml`.

## Build, Test, and Development Commands

- `npm install`: install dependencies from `package-lock.json`.
- `npm run dev`: start the Vite development server.
- `npm run build`: run TypeScript checks with `tsc`, then create the production build in `dist/`.
- `npm run preview`: serve the built app locally for production verification.
- `netlify dev`: run the Vite app with Netlify functions and `/api/*` redirects, using port `3000` from `netlify.toml`.

## Coding Style & Naming Conventions

Use ES modules and React function components. Name route and component files in PascalCase, for example `Dashboard.jsx` and `TrendChart.jsx`; keep helpers and database modules in lower-case names such as `db.js`. Match the current style: two-space indentation in JSX/config, single quotes, no semicolons, and concise named exports for reusable helpers. Prefer Tailwind utility classes and theme tokens from `tailwind.config.js` (`bg0`, `t1`, `accent`, etc.) over one-off colors.

## Testing Guidelines

No test framework is configured yet. For now, validate changes with `npm run build` and manual browser checks for affected routes. When adding tests, prefer Vitest plus React Testing Library, colocate tests next to the unit under test as `*.test.jsx`, and cover Dexie helpers, route behavior, and Netlify function parsing before large UI snapshots.

## Commit & Pull Request Guidelines

This checkout does not expose Git history, so use a simple imperative commit style such as `Add food log validation` or `Fix Netlify food identification`. Pull requests should include a short summary, testing performed, linked issue or task when available, and screenshots or screen recordings for visible UI changes. Note any schema changes in `src/db/db.js` because IndexedDB migrations affect existing user data.

## Security & Configuration Tips

Keep secrets out of Git. Local API keys belong in `.env` or Netlify environment variables, not source files. Review `netlify/functions/identify-food.js` carefully when changing provider logic, request validation, or error messages because it handles user-submitted image data and API credentials.
