# FitLog

FitLog is a local-first fitness tracking app built with Vite, React, Tailwind CSS, Dexie, and Netlify Functions. It tracks daily food intake, macros, water, workouts, body stats, and settings for AI-assisted food identification.

## Features

- Dashboard with calorie, macro, water, weight, measurement, and workout summaries.
- Food log with saved foods, daily entries, meal slots, and AI-assisted food identification.
- Workout tracking with sessions, exercises, sets, and muscle groups.
- Body stats and profile settings persisted in browser IndexedDB.
- Netlify function at `/api/identify-food` for Anthropic or OpenAI food recognition.

## Tech Stack

- React with `react-router-dom`
- Vite for local development and production builds
- Tailwind CSS for styling
- Dexie and `dexie-react-hooks` for IndexedDB persistence
- Recharts for charts
- Netlify Functions for API integration

## Project Structure

```text
src/
  App.jsx              Route definitions
  main.jsx             React browser entry
  components/          Shared layout, chart, and UI components
  db/db.js             Dexie schema, seed data, and domain helpers
  pages/               Dashboard, food, workout, body stats, settings
  assets/              Imported static assets
public/                Manifest, icons, and static public files
netlify/functions/     Serverless API functions
```

## Getting Started

Install dependencies:

```bash
npm install
```

Start the Vite development server:

```bash
npm run dev
```

Run with Netlify redirects and functions:

```bash
netlify dev
```

Build for production:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

## Environment Variables

Food identification can use API keys entered in the app settings or environment variables:

```bash
ANTHROPIC_API_KEY=your_key
OPENAI_API_KEY=your_key
```

For deployed environments, configure these in Netlify rather than committing them. Local secrets should stay in `.env`, which is ignored by Git.

## Data Storage

FitLog stores app data in the browser using IndexedDB database `FitLogDB`. The schema is defined in `src/db/db.js`. Treat schema changes carefully because existing users may already have local data created under version `1`.

## Testing

No automated test runner is configured yet. Use `npm run build` as the current verification step and manually check affected routes in the browser. If tests are added, Vitest and React Testing Library are a natural fit for component, helper, and route behavior.

## Deployment

`netlify.toml` builds with `npm run build`, publishes `dist`, and maps `/api/*` to Netlify functions. The app also redirects all unmatched routes to `index.html` so React Router routes work after refresh.
