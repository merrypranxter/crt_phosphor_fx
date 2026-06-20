// slot-mask.glsl — staggered phosphor slots (consumer TV / arcade monitor).
//
// INCLUDE spliced into mask.frag. Relies on uniforms declared there:
//   uniform vec2  u_resolution;
//   uniform float u_maskStrength;
//
// Provides: vec3 phosphorMask(vec3 src, vec2 fragCoord)
//
// The slot mask is the shadow mask of most consumer TVs and arcade monitors: RGB phosphor
// dabs grouped into short vertical slots, and every other row of slots is offset by half a
// triad. The horizontal gaps between slots are dark — that vertical structure is what gives
// the slot mask its chunkier, hotter look versus the clean aperture grille.

vec3 phosphorMask(vec3 src, vec2 fragCoord) {
    float slotH = 6.0; // slot height in device px

    // Stagger alternate slot rows by half a triad (1.5 px) — the brick-laid look.
    float row = floor(fragCoord.y / slotH);
    float stagger = mod(row, 2.0) * 1.5;

    float col = mod(fragCoord.x + stagger, 3.0);
    vec3 stripe = vec3(
        smoothstep(1.0, 0.0, abs(col - 0.5)),
        smoothstep(1.0, 0.0, abs(col - 1.5)),
        smoothstep(1.0, 0.0, abs(col - 2.5))
    );

    // Horizontal slot gaps: darken the seam between vertically stacked slots.
    float yPhase = fract(fragCoord.y / slotH);
    float slot = smoothstep(0.0, 0.15, yPhase) * smoothstep(1.0, 0.85, yPhase);
    stripe *= mix(1.0, slot, 0.6);

    stripe = mix(vec3(1.0), stripe, u_maskStrength);
    return src * stripe;
}
