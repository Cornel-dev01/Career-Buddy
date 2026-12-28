<p align="center">
  <img src="public/logo/owl-doctor.svg" alt="Career Buddy logo" width="76" height="76" />
</p>

<h1 align="center">Career Buddy — Career Quest LMS</h1>

<p align="center">
  An AI-powered, youth-safe career exploration, school subject planning, and personal learning roadmap platform for Grades 4–12 — built with React 19, TypeScript, Tailwind CSS v4, Zustand, and interactive Three.js 3D worlds.
</p>

---

## Overview

**Career Buddy** (`career-doctor-lms`) helps primary and high school learners explore real careers, align school subjects, follow a calm step-by-step roadmap, and collect milestones in a private learning record alongside **Dr Who's-Who AI** and a customizable **3D robotic Aero-Owl companion**.

It supports two distinct roles inside a single client-side application:

- **Learner Workspace** — Quest-driven career discovery, interactive 3D and Simple 2D worlds, customizable owl companion, skill modules, mood check-ins, **Dr Who's-Who AI** guidance, and a personal career toolkit.
- **Career Doctor Console** — Structured Electronic Career Record (ECR) views, diagnosis tools, check-in review, and private clinical notes strictly isolated from learner views.

No backend server is required to run locally — all state is powered by Zustand with seeded mock data and persisted to `localStorage`.

---

## Key Features

### Responsive Landing Page & 5 Quest Zones
- **Accessible Sticky Navigation** — Single-line section links (**How It Works**, **Quest Zones**, **Parents & Safety**), smooth scrolling with active-section highlighting, translucent theme-aware glass styling across all 8 themes, a mobile menu drawer (`320px+`), and a signed-in **Back to Workspace** shortcut.
- **Interactive How It Works** — Scroll-driven orbital card ring (`OrbitalCards`) explaining the 6-step student journey in plain, encouraging language.
- **The 5 Quest Zones** — **Origin Camp → Career Village → Skill Academy → Mentor Tower → Hall of Vanguards**, featuring scroll-linked left/right magnetic docking animations into visible slots plus hover lift and icon bounce effects (active in both 3D and Simple 2D modes, while respecting OS `prefers-reduced-motion`).
- **Mobile-First Fit** — Responsive typography, spacing, and compact touch targets verified down to `320×568` viewports.

### Dr Who's-Who AI Assistant & A2A Orchestration
- **Dr Who's-Who AI Chat Widget** — Floating, context-aware student helper with stage-appropriate quick prompts, unauthenticated landing-safe FAQ mode, compact `44px` mobile launcher, and `100dvh` responsive chat dialog.
- **Client-Side A2A Orchestration** — Coordinates discovery gathering, path selection planning, pulse-check guidance, and toolkit synthesis while keeping learner-facing payloads cleanly separated from private notes.
- **Electronic Career Record (ECR)** — Discovery wizards, emotional mapping, first-contact intake, diagnosis views, check-in hubs, curriculum roadmap, course workspace, and graduation toolkit generator.

### Customizable 3D Robotic Aero-Owls
Two articulated Three.js owl builds sharing a procedural metallic armor module:
- **Great Horned Owl** (*Speed & Power*) — faster soaring frame, Aero Pack with warm harness strap, and optional **Twin Thrusters**.
- **Barn Owl** (*Stealth & Detection*) — iconic heart-shaped pearl facial disc, sleek fairing, and optional rotating **Sonar Halo**.
- **Shared Robotic Dorsal & Wing Armor** — surface-projected closed-shell chevron spine carapace, tiered crown armor, circular shoulder/elbow/wrist servo hinge joints, armored leading-edge wing spars, crisp dark-outlined wing blades, and banded tail feathers.
- Live support for **color presets**, **Match App Theme**, **Natural Feather Mode**, **cosmetics**, and **Hover / Glide / Perch** poses.

### Interactive 3D Worlds & Onboarding
- Built with **Three.js**: `SkillAcademyWorld3D` (with 2D map & minimap), `StreetStoryWorld3D`, `CareerBasecamp3D`, `CareerWorldMap3D`, `EmotionalMindscape3D`, `TrophyVault3D`, and `OwlEvolution3D`.
- Guided **Owl Origin Cutscene**, **Species Picker**, and interactive **Onboarding Tour**.

### Youth-Safe Gamified Progression
- Unified XP, levels, rank titles, badges, dynamic achievements, and progressive stage quests.
- Auto-regenerating **Focus Hearts** and **Grounded Shield** mechanics with zero countdown timers — every badge and quest is earned purely through exploration and effort.

### Dual-Role Architecture & Role Isolation
- Clean separation between **Learner** and **Career Doctor** workflows with dedicated URL structures ([`src/app/router.ts`](src/app/router.ts)).
- Strict isolation ensures private clinical notes remain hidden from learner views.

### Themes, Audio & Accessibility
- **8 built-in color themes**: `classic`, `rose`, `forest`, `sunset`, `aurora`, `ocean`, `halloween`, and `dark`.
- Dynamic CSS variables mapped onto Tailwind CSS v4 scales (`--cb-*`, `teal-*`, `cyan-*`).
- One-tap **3D View / Simple 2D** toggle for lightweight 3D scenes, optional falling visual effects overlay, Web Audio sound engine, and `prefers-reduced-motion` support.

---

## Tech Stack

| Layer | Package | Version |
| --- | --- | --- |
| UI Framework | `react` / `react-dom` | `^19.1.0` |
| Language | `typescript` | `~5.8.3` |
| Bundler & Dev Server | `vite` | `^6.3.5` |
| Styling | `tailwindcss` / `@tailwindcss/vite` | `^4.1.8` |
| 3D Rendering | `three` / `@types/three` | `^0.187.0` |
| State Management | `zustand` | `^5.0.5` |
| Icons | `lucide-react` | `^0.511.0` |

---

## Getting Started

### Prerequisites
- **Node.js** (LTS recommended) and **npm**

### Install & Run Locally

```bash
# Install dependencies
npm install

# Start the development server
npm run dev
```

### Build & Preview

```bash
# Type-check and build for production
npm run build

# Preview the production build locally
npm run preview
```

---

## Routes

Routes are defined in [`src/app/router.ts`](src/app/router.ts):

| Stage | Learner Path | Career Doctor Path |
| --- | --- | --- |
| Home | `/` | `/` |
| Overview | `/overview` | `/doctor/patient/alex/overview` |
| Character Hub | `/character` | `/doctor/patient/alex/profile` |
| Profile | `/profile` | `/doctor/patient/alex/profile` |
| Discovery | `/discovery` | `/doctor/patient/alex` |
| Diagnosis | `/diagnosis` | `/doctor/diagnosis` |
| Curriculum | `/curriculum` | `/doctor/patient/alex/curriculum` |
| Check-ins | `/check-ins` | `/doctor/check-ins` |
| Toolkit / Graduation | `/toolkit` | `/doctor/toolkit` |

---

## State Management & Persistence

- Application state lives in `useMockStore` (`src/shared/store/mockStore.ts`) using **Zustand** with `persist` middleware backed by `localStorage`.
- Persisted saves are normalized on rehydration (including automatic upgrades of legacy default companion names to `"Dr Who's-Who"` without losing student progress).
- Initial data is seeded from `src/shared/data/initialEcrData.ts`, `src/shared/data/careerDatabase.ts`, and `src/shared/data/roadmapMilestones.ts`.
- Because persistence is browser-local, clearing site storage resets progress back to the seeded state.

---

## Design Principles

- **Primary & High School Simplicity** — Plain, encouraging, jargon-free copy with intuitive navigation, generous tap targets, and one obvious primary action per view.
- **Youth-Safe Gamification** — Positive progression loops, tactile interactions, and meaningful rewards earned purely through curiosity and learning, with zero countdown pressure.
- **Privacy & Role Isolation** — Strict separation between learner-visible data and private console notes.
- **Progressive Disclosure** — Surface the active quest and essential stats upfront while tucking secondary details into drawers, tabs, or interactive previews.

---

## License

This repository is marked `"private": true` in `package.json`. No public open-source license is currently configured.
