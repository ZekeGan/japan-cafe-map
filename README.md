# ☕ Japan Cafe Map

**English** | [繁體中文](README.zh-TW.md) | [日本語](README.ja.md)

<p align="center">
  <img src="./public/preview1.png" height="500" alt="Map view" />
  <img src="./public/preview2.png" height="500" alt="Cafe details" />
</p>

> A crowdsourced map for finding **work-friendly cafes** across Japan — Google Maps data plus community-reported amenities.

![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white)
![Google Maps API](https://img.shields.io/badge/Google%20Maps%20API-4285F4?style=flat&logo=googlemaps&logoColor=white)

[🌐 Live Demo](https://japan-cafe-map.vercel.app/)

---

## Overview

Google Maps tells you where a cafe is, but not whether it has outlets, Wi-Fi, or a noise level you can tolerate for a three-hour work session. Japan Cafe Map pulls cafes from Google Maps and layers **community-submitted reports** on top, so remote workers and developers can pick a spot before leaving home.

Most map apps optimize for food and popularity, not productivity. This one was built by a remote developer in Japan who kept struggling to find cafes with reliable Wi-Fi, power outlets, and a comfortable place to work.

---

## Features

- 🗺️ **Google Maps integration** — nearby cafes found with the Places API (name, address, location)
- 📝 **Community reports** — signed-in users report the attributes that matter for working:
  - 🔌 Power outlets
  - 📶 Wi-Fi
  - 🔇 Noise level
  - 🪑 Seating
  - ⏱️ Time limit, minimum order, booking, smoking policy
- 🔍 **Filter and discover** — filter cafes by reported amenities (multiple filters match any selected condition)
- ❤️ **Favorites** — save cafes to your own list
- 📍 **Location-aware** — center the map on your current location and search the area
- 🌏 **Three languages** — English, 日本語, 繁體中文

---

## Roadmap

- Community comments
- AI cafe recommendations

---

## Tech Stack

| Layer      | Technology                              |
| ---------- | --------------------------------------- |
| Frontend   | Next.js (App Router), React, TypeScript |
| Styling    | Tailwind CSS                            |
| Maps       | Google Maps JavaScript API, Places API  |
| Backend    | Next.js Route Handlers                  |
| Database   | MongoDB (official driver)               |
| Email      | Resend (password reset)                 |
| Deployment | Vercel                                  |

---

## Architecture Highlights

- **Static pages** — every page is prerendered and never waits for the database. If the database is down, the map and search still work.
- **Google data stays with Google** — names and addresses are fetched in the browser and never stored. The database keeps only place IDs and community reports.
- **Authenticated contributions** — report and favorite APIs use the verified session identity, never a client-supplied user ID. A failed submission keeps the form input.
- **Community aggregation** — each field shows the most common answer, with ties going to the newer report. Unknown stays distinct from "no"; each user can report a cafe once.
- **Size budget** — CI fails if a page needs more than 150 KB of JavaScript (brotli).

---

## Getting Started

### Prerequisites

- Node.js 24
- pnpm (version pinned in `package.json`)
- A [Google Cloud](https://console.cloud.google.com/) project with **Maps JavaScript API** and **Places API** enabled
- MongoDB with transaction support (replica set or MongoDB Atlas)
- A Resend account for password-reset emails

### Installation

```bash
git clone https://github.com/ZekeGan/japan-cafe-map.git
cd japan-cafe-map
pnpm install --frozen-lockfile
```

### Environment Variables

Create a `.env` file in the project root (ignored by Git; never commit credentials):

```env
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your_browser_maps_key
DATABASE_URL=your_mongodb_connection_string
JWT_SECRET=your_random_server_secret
RESEND_API_KEY=your_resend_key
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

- Restrict the browser Maps key by website and API in Google Cloud.
- Keep `DATABASE_URL`, `JWT_SECRET`, and `RESEND_API_KEY` server-only.
- `NEXT_PUBLIC_APP_URL` is used in password-reset links; set it to the real origin. Restart the server after changing configuration.
- The sender is `onboarding@resend.dev` (`src/lib/server/mail.ts`), which can only email the address of your Resend account. To email other recipients, verify a domain in Resend and change the sender.

### Run Locally

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

### Scripts

| Command               | Purpose                                                   |
| --------------------- | --------------------------------------------------------- |
| `pnpm dev`            | Development server with a fake map (no Google cost)       |
| `pnpm dev:google`     | Same, with the real Google Maps (billable)                |
| `pnpm check`          | Lint, type check, and tests (no database or email needed) |
| `pnpm test:db`        | Tests against a local MongoDB replica set                 |
| `pnpm test:e2e`       | Browser tests (build first; same database)                |
| `pnpm build`          | Production build                                          |
| `pnpm size`           | Check page size after a build                             |
| `pnpm start`          | Serve the production build                                |
| `pnpm format <files>` | Format specific files with Prettier                       |

In production, set the environment variables in your hosting platform.

---

## Documentation

Written in Traditional Chinese. Start with the [documentation index](docs/README.md):
[specification](docs/spec.md) · [architecture](docs/architecture.md) · [data model](docs/data-model.md) · [decisions](docs/decisions.md) · [operations](docs/maintenance.md) · [testing](docs/testing.md) · [CI/CD](docs/ci-cd.md) · [status](docs/project-status.md) · [changelog](CHANGELOG.md)

---

## Author

**Zeke Gan** — [GitHub](https://github.com/ZekeGan)
