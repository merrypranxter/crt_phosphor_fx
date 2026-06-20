# Math Reference

The equations behind every stage of the tube. Notation: `uv` is normalized [0,1], `fragCoord`
is pixels, `r² = dot(uv-0.5, uv-0.5)`.

## Core Equations

### Phosphor mask (stage 1 — `mask.frag` + `masks/*.glsl`)
Multiply the source by the phosphor triad pattern at **subpixel resolution**. One RGB triad
every 3 device pixels:

```
col    = mod(fragCoord.x, 3.0)
stripe = ( smoothstep(1,0,|col-0.5|),
           smoothstep(1,0,|col-1.5|),
           smoothstep(1,0,|col-2.5|) )
out    = src * mix(vec3(1.0), stripe, mask_strength)
```

- **aperture grille** — continuous vertical stripes (Trinitron).
- **slot mask** — stripes broken into vertical slots, alternate rows staggered by ½ triad.
- **dot triad** — stripes + vertical `sin` falloff → round dots, hex-packed.
- **amber mono** — collapse to luma, re-light on one phosphor (see palette below).

> The mask must render at full device resolution. Downscale it and the triads blur into grey
> mush before they are ever seen.

### Damper wires (aperture grille only)
Two faint horizontal shadows — the Trinitron authenticity tell:

```
wire_y      = [0.33, 0.66]
wire_shadow = exp(-(y - wire_y)² / 0.0009)
out        *= 1 - 0.18 * Σ wire_shadow
```

### Persistence / afterglow (stage 2 — `persistence.frag`)
Temporal FBO ping-pong decay. The phosphor's memory of the previous frame:

```
out = max(current, previous * decay)
```

`max()` (rather than a straight `mix`) lets trails fade out cleanly instead of burning a
permanent ghost into the buffer. **Higher decay → longer trails.**

### Bloom / halation (stage 3 — `bloom.frag`)
Bright-pass → separable gaussian → additive composite:

```
bright = max(0, luma - threshold) / (1 - threshold)      // threshold ≈ 0.7
blur   = Σ gaussian9(bright)                              // σ ≈ 4px, run H then V
final += blur * bloom_amount                              // added in geometry.frag
```

### Barrel geometry (stage 4 — `geometry.frag`)
UV curvature with r² and r⁴ terms:

```
distorted = (uv - 0.5) * (1 + k1·r² + k2·r⁴) + 0.5        // k1 ≈ 0.12, k2 = 0.15·k1
```

Scanline spacing rides the distorted uv, so lines crowd toward the curved edges.

### RGB convergence error (stage 4)
Channels splay independently toward the edges:

```
dir   = uv - 0.5
out.r = sample(uv + dir·strength).r      // red outward
out.g = sample(uv).g                     // green holds
out.b = sample(uv - dir·strength).b      // blue inward
```

### Rolling refresh bar (stage 4)
A soft brightness lift sweeping down the screen — the tube's heartbeat:

```
bar_pos = fract(time · 0.5)
out    *= 1 + rolling_bar · exp(-(uv.y - bar_pos)² / 0.002)
```

## Palettes

P3 amber mono phosphor: `#1a0f00` (glass black) → `#ff9500` (amber) → `#ffcf6b` (hot tip).

## References

- Sony Trinitron / PVM aperture-grille construction (damper wires, no horizontal mask).
- SMPTE color-bar test pattern (used by the built-in source).
- Delta-gun shadow mask geometry (dot triad, hex packing).
- DEC VT100 / VT220 amber & green monochrome phosphor terminals.
