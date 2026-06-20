# Visual Targets

The four aesthetic regimes, the looks each one is reaching for, and how to verify the build.
Presets live in `src/js/masks.js` (`REGIMES`) and are wired to the buttons in the panel.

## Aesthetic Regimes

### trinitron_aperture
A Sony PVM reference monitor, 1995. Aperture grille, tight scanlines, slight bloom, the two
faint damper-wire ghosts crossing at y≈0.33 and y≈0.66. Saturated colors, deep blacks. The
reference-monitor look — restrained, correct.
`mask=aperture_grille · scanline 0.30 · persistence 0.90 · bloom 0.25 · barrel 0.12 · convergence 0.010`

### arcade_slot_mask
An arcade cabinet in a dark room. Slot mask, heavy bloom, pronounced barrel curve, hot
phosphors, visible convergence fringing at the edges. Not subtle — arcade.
`mask=slot_mask · scanline 0.40 · persistence 0.88 · bloom 0.50 · barrel 0.18 · convergence 0.040`

### broadcast_phosphor
A broadcast monitor in a control room. Long-persistence afterglow that smears on motion,
NTSC-ish convergence smear, and the rolling refresh bar drifting down the screen. Professional,
warm, dated.
`mask=dot_triad · scanline 0.25 · persistence 0.94 · bloom 0.30 · convergence 0.030 · rolling_bar 0.15`

### amber_terminal
A DEC VT100. P3 amber mono phosphor, heavy persistence so scrolling text trails, monospace
glow. Not a color image — a state of mind.
`mask=amber_mono · scanline 0.50 · persistence 0.95 · bloom 0.20 · barrel 0.14 · rolling_bar 0.05`

## Output Checklist

- [x] Engine 1 — aperture grille renders RGB stripes + damper wires
- [x] Engine 2 — slot mask renders staggered slots
- [x] Engine 3 — dot triad renders hex-packed dots
- [x] Engine 4 — amber mono remaps to single phosphor
- [x] Persistence afterglow trails on motion (move the source / scroll the marquee)
- [x] Bloom halation glows around highlights
- [x] Barrel, convergence, scanlines, rolling bar apply in the final pass
- [x] All parameters interactive via the panel; regime buttons set full presets

## How to verify by eye

1. Serve the repo and open it (see README). The built-in SMPTE pattern animates.
2. The triads must be **visible** as discrete RGB stripes/dots, not grey mush — confirms the
   mask runs at full resolution.
3. Push `persistence_decay` toward 0.97: the moving white dot should leave a long comet trail.
4. Switch to `amber_terminal`: the whole frame collapses to amber, text glows and trails.
5. Push `barrel_amount` up: the corners should bow in and the rim go black.
