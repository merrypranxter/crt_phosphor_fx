# crt_phosphor_fx

A creative coding project exploring **deep CRT display emulation** — shadow mask / aperture grille phosphor patterns, afterglow persistence, scanlines, bloom, barrel geometry, and RGB convergence error. The dedicated, maxed-out version of the CRT post that lives shallow everywhere else.

> *The phosphor remembers the electron beam for 16 milliseconds.*

## What Is This?

A **finisher** that routes any input through a physically-modeled CRT display tube. Not a scanline filter — a full simulation of the phosphor surface, the electron beam's decay, the glass curvature, and the RGB misalignment at the edges. This is the *display*; `vhs_analog_artifacts` is the *signal*.

**Adjacency note:** This is distinct from `vhs_analog_artifacts` (tape signal damage) — this is the display tube itself.

## The Pipeline

```
source ─▶ [1 mask] ─▶ [2 persistence] ─▶ [3 bloom] ─▶ [4 geometry] ─▶ screen
          phosphor      FBO ping-pong     bright-pass    barrel + convergence
          triad ×       decay (afterglow)  → blur → add   + scanlines + rolling bar
```

1. **mask.frag** — multiply the source by the phosphor mask at subpixel (supersampled) resolution so the triads are actually visible.
2. **persistence.frag** — temporal FBO ping-pong decay → afterglow trails. The FBO *is* the persistence.
3. **bloom.frag** — bright-pass → separable gaussian → additive composite (halation).
4. **geometry.frag** — barrel UV curvature, RGB convergence error, scanline modulation, rolling refresh bar, tube vignette.

## Project Structure

```
src/
  js/
    main.js           — WebGL2 setup, the 4-stage pipeline, render loop, parameter UI
    source.js         — u_source input: animated test pattern / image upload / webcam
    fbo-pingpong.js   — FBO + ping-pong targets (persistence + bloom feedback)
    masks.js          — mask registry + aesthetic regime presets
    color-maps.js     — phosphor palette ramps (DataTexture LUTs)
  shaders/
    masks/            — swappable phosphor mask engines (spliced into mask.frag)
      aperture-grille.glsl — Trinitron vertical RGB stripes + 2 damper-wire shadows
      slot-mask.glsl  — staggered slots (consumer TV / arcade)
      dot-triad.glsl  — RGB dot phosphors (delta-gun shadow mask)
      amber-mono.glsl — P3 amber mono phosphor (terminal)
    mask.frag         — stage 1: multiply by phosphor triad at subpixel res
    persistence.frag  — stage 2: FBO decay afterglow (temporal)
    bloom.frag        — stage 3: bright-pass → blur → add (halation)
    geometry.frag     — stage 4: barrel + convergence + scanlines + rolling bar
docs/
  math-reference.md   — every equation in the pipeline
  visual-targets.md   — the four regimes + verification checklist
```

## Running

WebGL2 required. The shaders are fetched at runtime, so the page must be served over **http** — opening `index.html` directly via `file://` will be blocked by the browser's CORS policy.

```bash
# from the repo root
python3 -m http.server 8000
# then open http://localhost:8000
```

(Any static server works — `npx serve`, `php -S`, a Live Server extension, etc.)

You'll get the built-in animated SMPTE/terminal test pattern by default. Use the panel to load your own image or a webcam feed.

## Mask Engines

- **aperture_grille** — Trinitron vertical RGB stripes + 2 faint damper-wire shadows
- **slot_mask** — staggered slots (consumer TV / arcade)
- **dot_triad** — RGB dot phosphors (delta-gun shadow mask)
- **amber_mono** — P3 amber mono phosphor (terminal)

## Aesthetic Regimes

One-click presets (panel buttons) that drive every parameter at once:

- **trinitron_aperture** — aperture grille, tight scanlines, slight bloom, damper wires
- **arcade_slot_mask** — slot mask, heavy bloom, barrel curve, hot phosphors
- **broadcast_phosphor** — long persistence afterglow, NTSC convergence smear, rolling bar
- **amber_terminal** — P3 amber mono, heavy persistence, monospace-glow vibe

## Parameters

| param | range | meaning |
|---|---|---|
| `mask_type` | aperture_grille \| slot_mask \| dot_triad \| amber_mono | phosphor surface |
| `scanline_strength` | 0.0–1.0 | scanline depth |
| `persistence_decay` | 0.0–0.98 | afterglow length (higher = longer trails) |
| `bloom_amount` | 0.0–1.0 | halation glow strength |
| `barrel_amount` | 0.0–0.3 | barrel curvature (k1 coefficient) |
| `convergence` | 0.0–0.1 | RGB channel splay at the edges |
| `rolling_bar` | 0.0–0.5 | refresh-bar brightness lift |
| `mask_strength` | 0.0–1.0 | phosphor triad contrast |

## Ecosystem Hooks

The deep finisher every repo can route through. Pairs with `vhs_analog_artifacts` (signal vs display), `demoscene_oldskool`, `early_internet_aesthetic`, `glitchcore_style`.

---

*The amber terminal should feel like a state of mind, not just a color scheme.*
