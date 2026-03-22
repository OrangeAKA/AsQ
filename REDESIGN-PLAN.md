# Ask The Cohort — Home Page Redesign Plan

## Overview
Evolve from single-page form+feed to a multi-section home page with discovery-first UX.

## Home Page (/)

### Hero Section
- Instrument Serif title: "What's on the cohort's mind?"
- Subtitle + **"Ask a Question"** CTA button (teal-700)
- Click CTA → slide-down form panel (300ms ease-out)
- Submit → slide-up + success toast + question appears in "New Questions" section

### Top Questions Section
- Section header: "Top Questions" + [See All →] link
- **Horizontal snap-scroll** of question cards
- Cards: 280px fixed width, 16px gap, peek of next card as scroll affordance
- Each card: Instrument Serif title, amber upvote button + count, author attribution
- Upvote works directly on cards (optimistic update, localStorage prevention)
- **Hidden entirely** if no questions have any votes yet

### New Questions Section
- Section header: "New Questions" + [See All →] link
- Same horizontal scroll pattern as Top Questions
- Sorted by newest first
- **Hidden** if 0 questions exist (hero handles empty state)

### Empty States (adaptive)
- **0 questions:** Hero only, warm message "Be the first to ask", no scroll sections
- **1-3 questions:** Cards displayed centered, no scroll needed, subtle prompt below
- **4+ questions:** Full horizontal scroll with peek
- **0 voted questions:** "Top Questions" section hidden, only "New Questions" shows

## Questions Page (/questions)

- Header with [← Back to home] navigation
- "All Questions" heading + sort tabs (Most Upvoted, Newest, Oldest)
- [Ask a Question] CTA button available here too
- Vertical feed using existing QuestionTile component (full-width, expandable)
- Default sort set by URL param: `/questions?sort=top` or `/questions?sort=newest`
- "See All" from Top Questions → `/questions?sort=top`
- "See All" from New Questions → `/questions?sort=newest`

## Responsive Specs
- **Mobile (<640px):** Cards `calc(100vw - 80px)` wide (~295px), shows 1 + peek, touch snap-scroll
- **Tablet (640-1024px):** Cards 280px, shows 2-3 + peek
- **Desktop (1024px+):** Cards 280px, shows 3-4 + peek
- Hero: full-bleed all viewports, CTA button full-width on mobile
- /questions tiles: full-width at all breakpoints

## Accessibility
- Horizontal scroll: `role="list"`, cards as `role="listitem"`, keyboard arrow nav
- Vote button: `aria-label="Upvote question: {title}"`, `aria-pressed` state
- Hero CTA: `aria-expanded` for form panel state
- Slide-down form: `aria-hidden` when collapsed, focus trap when open
- Touch targets: 44px minimum on all interactive elements
- Color contrast: WCAG AA (verified via design system)

## Post-Submit Flow
- Form slides up (300ms ease-out)
- Success toast appears
- "New Questions" section auto-scrolls to show the new question at front
- New question gets brief highlight animation + "New" badge (fades after 30s)

## Reusable Components (already built)
- QuestionTile — reuse on /questions page as-is
- QuestionForm — wrap in collapsible panel for hero CTA
- QuestionFeed — adapt for /questions page with sort param from URL
- Supabase Realtime — already wired, works on both pages

## NOT in scope
- Dark mode for new layout (tokens exist, implementation deferred)
- Infinite scroll/pagination on /questions (not needed until 50+ questions)
- Search/filter on /questions (Phase 2-3)
- Card click → expand on home page (cards link to /questions; expansion only there)

## Also needed
- Update DESIGN.md layout section to reflect multi-page architecture
