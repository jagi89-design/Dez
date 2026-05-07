# Dežurstva – Bolnički raspored dežurstava

Serbian-language hospital on-call scheduling web application built with Vite + React + TypeScript + Tailwind CSS.

## Login credentials

- **Korisničko ime:** `djula`
- **Lozinka:** `djula`

## Local development

```bash
npm install
npm run dev
```

Open http://localhost:5173

## Build for production

```bash
npm install
npm run build
```

Output is in the `dist/` folder.

## Cloudflare Pages deployment

1. Push this project to a GitHub repository.
2. Go to [Cloudflare Pages](https://pages.cloudflare.com) and create a new project.
3. Connect your GitHub repository.
4. Use these build settings:
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
5. Click **Save and Deploy**.

No environment variables are required.

## Features

- Month configuration with automatic weekday detection
- Public holiday marking with 1.0 coefficient
- Previous month entries for rest-day protection
- Doctor list with add/edit/remove
- Per-doctor constraints: min/optimal/max shifts, rest days, impossible/undesirable/preferred weekdays and dates
- Global algorithm weight sliders
- Multi-attempt (300) randomized greedy scheduler
- Calendar output with conflict indicators
- Per-doctor summary table
- Fairness summary
- Automatic Serbian-language suggestions
- CSV export
- LocalStorage persistence
