# Project Map & Direct-Edit Rules

- **Do not run exploratory `ls`, `find`, or repo-wide `grep` searches** unless the exact file is missing from this map. Open and edit the target file directly.
- Stack: React 19 + React Router + Vite (`vite.config.mjs`). Uses plain CSS in `src/styles/` (no Tailwind CSS installed).
- Build check: `npm run build` (`vite build`).

## Files

- Entry & Routes: `src/main.jsx`, `src/App.jsx`, `index.html`
- Pages:
  - `/` (`HomePage.jsx`) → `src/styles/home.css`
  - `/matches` (`MatchesPage.jsx`) → `src/styles/matches.css`
  - `/cricket/playup` (`PlayUpAltPage.jsx`) → `src/styles/playup.css`
  - `/cricket/sports` (`SportsPage.jsx`) → `src/styles/sports.css`
  - `/cricket/willow` (`WillowPage.jsx`) → `src/styles/willow.css`
  - `/cricket/{eng,ssphd2,sonyLivEng,sonyLivHin,sonyLivtel}` (`CricketEmbedPage.jsx`) → `shaka-channel-red.css` / `shaka-channel-cyan.css`
- Common Components (`src/components/common/`): `BgGrid.jsx`, `DevtoolsBlockOverlay.jsx`, `Footer.jsx`, `Navbar.jsx`, `OneFlixBadge.jsx`, `OneFlixFab.jsx`, `PlayerLiveBadge.jsx`, `ShareSiteWidget.jsx`
- Home Components (`src/components/home/`): `Hero.jsx`, `LivePlayer.jsx`, `ChannelsDirectory.jsx`, `MatchCarouselSection.jsx`, `StarSportsSection.jsx`, `FeaturesSection.jsx`, `GlassCtaSection.jsx`
- Player Components (`src/components/players/`): `CookieShakaPlayer.jsx`, `SonyLivEngPlayer.jsx`, `SportsChannelPlayer.jsx`, `WillowPlayer.jsx`
- Liquid Glass (`src/components/liquid-glass/`):
  - Index exports (`index.ts`): `GlassButton`, `GlassActionButton`, `GlassTabs`, `GlassBadge`, `GlassSlideToConfirm`, `GlassCard`, `GlassButtonGroup*`, `GlassLens`, `GlassPopup*`, `GlassCounter`, `GlassSurfaceProvider`, `GlassLayer`
  - Standalone imports (`src/components/liquid-glass/<file>`): `glass-tab-bar.tsx`, `glass-select.tsx`, `glass-dropdown-menu.tsx`, `glass-popover.tsx`, `glass-menu.tsx`, `glass-search.tsx`, `glass-input.tsx`, `glass-dialog.tsx`, `glass-accordion.tsx`, `glass-toast.tsx`, `glass-date-reel.tsx`, `glass-sweep.ts`, `controls/{Checkbox,RangeSlider,Switch}.tsx`
  - Requires `@ui-sdk/core` & `@ui-sdk/react` (installed). Do not modify files inside `src/components/liquid-glass/`.
- Hooks (`src/hooks/`): `useDevtoolsGuard.js`, `useLiveUsers.js`, `usePageScope.js`, `usePlayerKeyboard.js`, `useSeo.js`
- Services (`src/services/`): `channelsApi.js`, `liveUsersService.js`, `playerCore.js`, `shakaLoader.js`, `sportsApi.js`
- Shared Widget CSS: `src/styles/widgets.css` (includes `.bg-grid`, `.playup-share-*`)
