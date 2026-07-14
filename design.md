# KOSX AI Growth Partners — MVP Design Specification

## 1. Product intent

This six-screen recruitment landing page introduces KOSX as an AI growth network and converts qualified creators, builders, community operators, and growth partners into direct contact.

The first screen must communicate three things within five seconds:

1. KOSX is recruiting AI Growth Partners.
2. The network is about content, community, projects, and growth.
3. The next action is to understand the network or contact KOSX.

## 2. Visual references

- Primary element reference: [`assets/reference-recruitment.jpg`](assets/reference-recruitment.jpg)
  - Near-black background
  - Restrained molten-orange energy
  - Large bilingual recruitment statement
  - Strong left information column and right visual field
- Layout reference: [`assets/reference-layout.png`](assets/reference-layout.png)
  - Six complete viewport sections
  - Alternating editorial compositions
  - Clear page numbering and persistent navigation
- Orb motion reference: the central levitating fluid sphere from `substance-lab-migrated`
  - Reused as one shared P1→P2 object, not duplicated per screen
  - Recoloured through a dark red, molten orange, and amber treatment
  - Rendered as a deterministic exposure stack: colour-graded still orb, in-shell shade, restrained highlight grade, an external grey-black exposure layer, and a perspective particle ring
  - A still source avoids the original clip's large internal position drift and Safari video-compositing differences; all perceived motion now comes from one shared ambient transform
  - Layer order is deliberate in P2: black capability surfaces sit below the sphere; readable labels and copy sit above it

## 3. Style direction

Primary style: **03 Linear / Vercel Dark**  
Supporting style: **06 Apple Premium Minimal**

The page should feel precise, ambitious, warm, and technically credible. Orange is a signal, not a fill colour. Dark surfaces are warm-tinted rather than pure black. Translucency is reserved for the fixed navigation and a few interactive surfaces.

## 4. Six-screen architecture

| Screen | Purpose | Primary content | Main interaction |
| --- | --- | --- | --- |
| P1 / Signal | Recruitment hook | AI Growth Partners / 招募中 | CTA, shared orb reacts to pointer and scroll |
| P2 / System | Explain KOSX | Network definition and three capabilities | Orb settles into a smaller system-core state |
| P3 / People | Define fit | Creator, Builder, Community Builder, Growth Partner | Role rows reveal on entry |
| P4 / Opportunities | Make it concrete | Three sample collaboration opportunities | Opportunity cards respond to hover/focus |
| P5 / Return | Explain value | Client access, technical support, endorsement, projects, offline network, peers | Benefit list and proof statement |
| P6 / Join | Convert | Join statement and reusable outreach copy | Copy recruitment message or return to opportunities |

## 5. Viewport and layout contract

- Every major section uses `min-height: 100svh`.
- Desktop sections use a centred content area capped at `1360px` to keep related content groups from drifting to opposite edges.
- Primary Mac validation sizes: `1512×982` and `1440×900`.
- P1 must not expose P2 body content in the initial viewport.
- Desktop content uses a 12-column grid; mobile collapses to a single reading path.
- The fixed navigation does not reserve document-flow height; content accounts for it with safe top padding.

## 6. Design tokens

### Colour

- Canvas: `oklch(8% 0.018 45)`
- Raised surface: `oklch(13% 0.022 45)`
- Primary text: `oklch(96% 0.012 70)`
- Secondary text: `oklch(72% 0.025 60)`
- Signal orange: `oklch(72% 0.19 47)`
- Hot orange: `oklch(66% 0.24 35)`
- Warm line: `oklch(34% 0.055 48)`

### Type

- Font stack: Apple system UI / SF Pro compatible stack
- Hero display: `clamp(4rem, 8.4vw, 8.8rem)`, tight leading and negative tracking
- Section display: `clamp(2.8rem, 5.2vw, 5.8rem)` with `1.08` line-height for multi-line Chinese headings
- Body: `clamp(1rem, 1.2vw, 1.2rem)`, maximum measure `58ch`
- Labels: uppercase, `0.14–0.22em` tracking

### Spacing

Use a 4-point base scale with fluid section gutters: `clamp(1.25rem, 4vw, 4.5rem)`.

## 7. Motion contract

Primary motion: **Orbital Particle Field** around the shared planet.  
Supporting motion: **02 Fade & Blur** for the initial hero statement and section entries.

- Pointer feedback begins immediately and uses transform/opacity only.
- The shared orb follows pointer input within a restrained `4px × 3px` total range and remains interruptible.
- Between P1 and P2, scroll progress keeps the orb on the same spatial anchor while easing its scale from `1` to `0.9`.
- The planet float uses a restrained `26s` loop with a `4px` vertical range; its first and last keyframes share the same position, avoiding a visible reset.
- A wide halo and a five-band particle ring enlarge the perceived system without brightening the core.
- The ring is one shared 2.5D particle state rendered in two passes: the far half sits behind the video; the near half crosses in front of the external exposure layer. This front/back split creates the Saturn-like occlusion without WebGL or `mix-blend-mode`.
- Desktop uses up to 1,400 deterministic particles; mobile uses 520. Warm grey carries most of the mass, with restrained dark-orange and ember accents. Particles do not twinkle and never become starbursts, radial rays, or faux CTA nodes.
- Pointer interaction is local rather than global. The path is interpolated every `6px`; only particles close to that path move aside. A still pointer holds a small local opening, a fast pass leaves a short continuous dust wake, and a damped spring returns particles to orbit in roughly `1.2–1.6s`.
- The ring and orb live inside the same `26s` floating container, keeping their centres and loop endpoints aligned through P1 and P2.
- Entrance timing: `720–900ms`, `cubic-bezier(0.22, 1, 0.36, 1)`.
- Button feedback: `100–140ms`; no decorative bounce.
- Only the orb and particle ring may run continuously in P1/P2.
- Under `prefers-reduced-motion`, the orb and particle ring render once as a static perspective composition; pointer forces and the animation loop are disabled.
- Under `prefers-reduced-transparency`, the navigation becomes an opaque warm-black surface.

## 8. Accessibility and interaction

- All controls have visible keyboard focus and a minimum 44px hit target.
- Text contrast targets WCAG AA.
- Section navigation exposes `aria-current` for the active screen.
- Decorative video and SVG content are hidden from assistive technologies.
- The final copy action returns an on-screen status message.

## 9. Acceptance checks

- P1 is complete and unclipped at `1512×982` and `1440×900`.
- All six sections occupy distinct viewport compositions.
- The P1→P2 orb transition is continuous during rapid scrolling and reversal.
- Navigation, progress rail, CTAs, copy action, keyboard focus, and section anchors work.
- No horizontal overflow at desktop or mobile widths.
- Reduced-motion and reduced-transparency fallbacks remain readable and usable.
- Browser console contains no uncaught errors.
- The orb keeps comparable exposure in Chrome over HTTP and in Safari when opened directly from `file://`.
