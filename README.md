<p align="center">
  <img src="public/logo/owl-doctor.svg" alt="Career Buddy logo" width="76" height="76" />
</p>

<h1 align="center">Career Buddy — Career Quest LMS</h1>

<p align="center">
  A gamified, youth-safe career discovery and learning platform built with React 19, TypeScript, Tailwind CSS v4, Zustand, and interactive Three.js 3D worlds.
</p>

---

## Overview

**Career Buddy** (`career-doctor-lms`) helps learners explore interests, build growth plans, and track career momentum alongside a customizable **3D robotic Aero-Owl companion**. It supports two distinct roles inside a single client-side application:

- **Learner Workspace** — Friendly, quest-driven discovery, interactive 3D worlds, customizable owl companion, course modules, check-ins, and career toolkit generation.
- **Career Doctor Workspace** — Mentor-facing Electronic Career Record (ECR) views, diagnosis tools, check-in review, and private clinical notes strictly isolated from learner views.

No backend server is required to run locally — all state is powered by Zustand with seeded mock data and persisted to `localStorage`.

---

## Key Features

### Dual-Role Experience & Role Isolation
- Switch cleanly between **Learner** and **Career Doctor** workflows with dedicated URL structures (`src/app/router.ts`).
- Strict separation ensures private clinical/mentor notes remain hidden from learners.

### Customizable 3D Robotic Aero-Owls
Two articulated Three.js owl builds sharing a procedural metallic armor module:
- **Great Horned Owl** (*Speed & Power*) — `src/features/character/three/characterHubOwl.ts` — faster soaring frame, Aero Pack with warm harness strap, and optional **Twin Thrusters**.
- **Barn Owl** (*Stealth & Detection*) — `src/features/character/three/barnOwlModel.ts` — iconic heart-shaped pearl facial disc, sleek fairing, and optional rotating **Sonar Halo**.
- **Shared Robotic Dorsal & Wing Armor** — `src/features/character/three/owlDorsalArmor.ts` — surface-projected closed-shell chevron spine carapace, tiered crown armor, circular shoulder/elbow/wrist servo hinge joints, armored leading-edge wing spars, crisp dark-outlined wing blades, and banded tail feathers.
- Live support for **color presets**, **Match App Theme**, **Natural Feather Mode**, **cosmetics**, and **Hover / Glide / Perch** poses.

### Interactive 3D Worlds & Onboarding
- Built with **Three.js**:
  - `SkillAcademyWorld3D` (plus 2D map & minimap fallback)
  - `StreetStoryWorld3D`
  - `CareerBasecamp3D`
  - `CareerWorldMap3D`
  - `EmotionalMindscape3D`
  - `TrophyVault3D`
  - `OwlEvolution3D`
- Guided **Owl Origin Cutscene**, **Species Picker**, and **Onboarding Tour** (`src/features/intro/`, `src/features/onboarding/`).

### Gamified Progression Engine
- Unified XP, levels, rank titles, badges, dynamic achievements, and progressive stage quests (`src/shared/game/progressionEngine.ts`).
- Youth-safe **Focus Hearts** with automatic regeneration and **Grounded Shield** mechanics (no punishing timers, FOMO, or pay-to-win elements).

### Electronic Career Record (ECR) & A2A Orchestration
- Discovery wizards, emotional mapping, first-contact intake, diagnosis views, check-in hubs, curriculum roadmap, Moodle-style course workspace, and year-end summary / toolkit generator.
- Client-side **Agent-to-Agent (A2A) orchestration** (`src/shared/a2a/`) supporting discovery gathering, path selection planning, pulse-check guidance, and toolkit synthesis.
- Embedded **Student AI Chat Widget** (`src/features/assistant/`).

### Themes, Audio & Accessibility
- **8 built-in color themes**: `classic`, `rose`, `forest`, `sunset`, `aurora`, `ocean`, `halloween`, and `dark` (`src/shared/theme/themes.ts`).
- Dynamic CSS variables mapped onto Tailwind CSS v4 scales (`--cb-*`, `teal-*`, `cyan-*`).
- Optional falling visual effects overlay, Web Audio sound engine, and reduced-motion support.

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

## Project Structure

```text
Career_BDEE/
├── public/
│   ├── assets/                 # Species imagery & supporting media
│   ├── logo/                   # owl-doctor.svg / owl-doctor.png
│   └── owl-forest/             # 3D forest textures & evolution phase assets
├── src/
│   ├── app/                    # App root, router, AppShell, SidebarNav, TopHeader
│   ├── features/
│   │   ├── assistant/          # Student AI chat widget & engine
│   │   ├── character/          # Character Hub, AeroOwlPreview3D, owl 3D models & armor
│   │   ├── checkins/           # Learner & Career Doctor check-in hubs
│   │   ├── curriculum/         # Skill Academy (3D/2D), roadmap, course workspace
│   │   ├── diagnosis/          # Learner & Doctor diagnosis views
│   │   ├── discovery/          # Emotional mapping, Street Story, first-contact wizards
│   │   ├── home/               # HomePage entry view
│   │   ├── intro/              # Owl origin cutscene & species picker
│   │   ├── onboarding/         # Guided onboarding & Character Hub tour overlays
│   │   ├── overview/           # Landing page & game hub dashboard
│   │   ├── profile/            # Profile view
│   │   └── toolkit/            # Career toolkit generator & year-end summary
│   └── shared/
│       ├── a2a/                # A2A agent cards, orchestrator, transports, types
│       ├── components/         # Shared UI & Three.js worlds (Basecamp, Map, Vault, etc.)
│       ├── data/               # Seeded ECR data, career database, roadmap milestones
│       ├── game/               # Aero-Owl palettes & unified progression engine
│       ├── store/              # Zustand mockStore with localStorage persistence
│       ├── theme/              # Theme definitions, ThemeSync, effects
│       ├── types/              # Shared TypeScript definitions (ecr.ts)
│       └── utils/              # Web Audio sound engine & helpers
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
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
- Initial data is seeded from:
  - `src/shared/data/initialEcrData.ts`
  - `src/shared/data/careerDatabase.ts`
  - `src/shared/data/roadmapMilestones.ts`
- Because persistence is browser-local, clearing site storage resets progress back to the seeded state.

---

## Design Principles

- **Primary & High School Simplicity** — Clear, encouraging, jargon-free copy with intuitive navigation and one obvious primary action per view.
- **Youth-Safe Gamification** — Positive progression loops, tactile 3D interactions, and meaningful rewards with no dark patterns, FOMO mechanics, or real-money elements.
- **Privacy & Role Isolation** — Strict separation between learner-visible data and private clinical/mentor notes.
- **Progressive Disclosure** — Surface the active quest and essential stats upfront while tucking secondary details into drawers, tabs, or interactive previews.

---

## License

This repository is marked `"private": true` in `package.json`. No public open-source license is currently configured.
