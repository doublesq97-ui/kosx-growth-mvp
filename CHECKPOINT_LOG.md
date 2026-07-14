# Checkpoint Log

## before-particle-ring-20260714-1928

Purpose:
- Freeze the approved six-screen KOSX MVP before replacing the ambient particle belt with a perspective Saturn-style particle ring.

Current state:
- Runnable: yes
- Main entry: `index.html`
- Current task: Design and implement a local pointer-scattered particle ring around the shared P1/P2 orb.
- What should remain unchanged: six-screen content, dark exposure stack, P1/P2 shared orb anchor, internal-only navigation, and the no-starburst visual rule.

Git:
- Branch: `main`
- Source commit: `08ba3095a05e877e1d091f75e7d146e6db07b779`
- Tag: `before-particle-ring-20260714-1928`
- Remote: none; local checkpoint only

Validation:
- Build/test run: `node --check app.js`
- Screenshot or manual check: latest verified baseline is `qa/no-star-final.png` (excluded from Git as generated QA output)
- Known risks: Safari video compositing requires the external `.orb-exposure` sibling layer to remain above the video container.

Rollback:

```bash
git checkout before-particle-ring-20260714-1928 -- kosx-growth-mvp
```
