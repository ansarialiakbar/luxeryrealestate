# The Solenne — Brickell Bay · Miami

An ultra-luxury, mobile-first interactive real estate showcase built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS v4**, **Framer Motion**, **Leaflet**, and **Neon PostgreSQL + Drizzle ORM**.

Explore residences through a 3-tier spatial experience: from a full-bleed exterior skyscraper with Day/Twilight lighting to an isometric floor plan cutaway and into full-bleed interior room tours — paired with client-ready conversion modules.

---

## Key Features

### 3-Tier Spatial Exploration
- **Exterior Tower View (`'tower'`)**: Full-bleed waterfront skyscraper with interactive horizontal floor bands, warm champagne-gold hover/tap highlights, 3 pulsing architectural hotspots (*Pool*, *Living Pavilion*, *Rooftop Terrace*), and a floating **Day / Twilight** lighting crossfade.
- **4-Phase Inspection State Machine**: Smooth `idle → zooming-in → inspecting → zooming-out` camera zoom transitions with responsive framing offsets (biased left on desktop for the side drawer, biased upward on mobile for the bottom sheet).
- **Floating HUD Floor Badge**: Minimal top-center glassmorphic pill displaying floor label and live availability status during camera zoom, smoothly fading out on inspection.
- **Back-to-Tower Highlight**: Returning to the exterior smoothly zooms back out and highlights the exited floor with a `3.2s` champagne-gold pulse and `Floor {n} · Just Viewed` badge.
- **Isometric Floor Plan Cutaway (`'floorplan'`)**: Interactive dark studio cutaway with pulsing room hotspots synced to a glassmorphic specification drawer (and **swipe-to-dismiss** bottom sheet on mobile `< 768px`).
- **Full-Bleed Interior Room Tour (`'room'`)**: Photorealistic room views with zoom/crossfade transitions and a scrollable horizontal room switcher (*Great Room*, *Chef's Kitchen*, *Primary Suite*, *Spa Bath*).
- **Shareable URL State**: Syncs view state (`?view=floorplan&floor=31`, `?view=room&floor=31&room=spa-bath`) with browser Back/Forward navigation.

### Client-Ready Conversion Modules
- **Lead Capture & Private Tours**: Glassmorphic inquiry modal supporting `private_tour` (with preferred viewing date) and `floor_plan` requests, plus newsletter signup — all Zod-validated with toast notifications and Neon PostgreSQL persistence (graceful in-memory fallback when `DATABASE_URL` is unset).
- **Interactive Mortgage / EMI Calculator**: Real-time sliders for Home Price, Down Payment %, Interest Rate, and Loan Tenure with monthly payment, principal vs. interest split bar, and total cost breakdown.
- **Featured Residences Portfolio & Detail Drawer**: Filter by **Buy / Rent**, **Price Range**, and **Property Type** (*Penthouse*, *Residence*, *Villa*). Clicking any card opens a side drawer (bottom sheet on mobile) with image gallery, amenities checklist, **Book Viewing**, and **Chat on WhatsApp** CTAs.
- **Dark-Themed Interactive Map**: Client-only CartoDB Dark Matter **Leaflet** map showing Brickell Bay and neighborhood highlights.
- **Mobile-First Polish**: Safe `100dvh` viewports, `44×44px` minimum tap targets, explicit tap-vs-scroll pointer handling, sticky mobile bottom action bar, vertical scroll-progress rail, and reduced-motion/low-power parallax fallback.

---

## Tech Stack

- **Framework**: Next.js 15 (App Router) + React 19 + TypeScript
- **Styling**: Tailwind CSS v4 + Radix UI Dialog
- **Animations**: Framer Motion
- **Typography**: `Cormorant Garamond` (display serif) & `Inter` (tracked UI sans) via `next/font/google`
- **Maps**: Leaflet + CartoDB Dark Matter tiles
- **Database**: Neon PostgreSQL + Drizzle ORM + Zod validation
- **Deployment Target**: Vercel

---

## Project Structure

```text
├── public/images/              # Bespoke architectural renders (day/twilight tower, cutaways, interiors)
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── inquiries/      # POST — Private tour & floor plan requests
│   │   │   ├── newsletter/     # POST — Newsletter email signups
│   │   │   └── residences/     # GET — All residences & single floor/id lookup
│   │   ├── globals.css         # Theme tokens, glass panels, slider & Leaflet dark styles
│   │   ├── layout.tsx          # Google Fonts & root metadata
│   │   └── page.tsx            # Server Component fetching initial residences
│   ├── components/
│   │   ├── ui/                 # Button, Dialog, Input, Textarea, ToastProvider
│   │   ├── TopNav.tsx          # Fixed glass header with mobile drawer
│   │   ├── TowerView.tsx       # Exterior tower, Day/Twilight toggle, hotspots, zoom & HUD badge
│   │   ├── FloorplanView.tsx   # Isometric cutaway, hotspots & swipe-to-dismiss mobile sheet
│   │   ├── RoomView.tsx        # Full-bleed interior room tour & room switcher
│   │   ├── SolenneExperience.tsx
│   │   ├── CollectionOverlay.tsx
│   │   ├── FeaturedListingsSection.tsx
│   │   ├── MortgageCalculator.tsx
│   │   ├── NeighborhoodMapSection.tsx
│   │   ├── NeighborhoodLeafletMap.tsx
│   │   ├── InquiryModal.tsx
│   │   ├── MobileBottomBar.tsx
│   │   ├── NewsletterFooter.tsx
│   │   └── ScrollProgressIndicator.tsx
│   ├── data/portfolio-data.ts  # Featured listings & neighborhood map highlights
│   ├── db/
│   │   ├── schema.ts           # Drizzle schema (residences, rooms, inquiries, newsletter_signups)
│   │   ├── index.ts            # Neon HTTP + Drizzle client
│   │   ├── seed-data.ts        # Curated seed data (Floors 31, 28, 19, 12, 7)
│   │   └── seed.ts             # Standalone idempotent seed script
│   └── lib/
│       ├── residences-service.ts
│       ├── types.ts
│       └── utils.ts
├── drizzle.config.ts
├── .env.example
└── package.json
```

---

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment (Optional)

The application works immediately out of the box using curated seed data and in-memory submission fallback. To connect **Neon PostgreSQL**:

```bash
cp .env.example .env.local
```

Set your connection string in `.env.local`:

```env
DATABASE_URL=postgresql://user:password@ep-example.us-east-2.aws.neon.tech/neondb?sslmode=require
```

### 3. Push Schema & Seed Database

```bash
npm run db:push
npm run db:seed
```

### 4. Run Locally

```bash
npm run dev
```

Open `http://localhost:3000`.

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start development server |
| `npm run build` | Create production Next.js build |
| `npm run start` | Start production server |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run lint` | Run Next.js ESLint checks |
| `npm run db:push` | Push Drizzle schema to Neon PostgreSQL |
| `npm run db:seed` | Seed residences & rooms into Neon PostgreSQL |

---

## API Endpoints

- `GET /api/residences` — Returns all residences with nested rooms and data source (`"neon" | "seed"`).
- `GET /api/residences/[id]` — Fetch a residence by database ID or floor number.
- `POST /api/inquiries` — Submit a `private_tour` or `floor_plan` inquiry (Zod-validated; stores `preferredDate`, `name`, `email`, `phone`, `message`, optional `residenceId`).
- `POST /api/newsletter` — Subscribe an email address with duplicate detection.

---

## Deployment (Vercel)

1. Push the repository to GitHub/GitLab/Bitbucket.
2. Import the project in [Vercel](https://vercel.com).
3. Add `DATABASE_URL` in **Project Settings → Environment Variables** (if using Neon PostgreSQL).
4. Deploy — Vercel automatically builds and serves the Next.js App Router application.
