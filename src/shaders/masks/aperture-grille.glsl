// aperture-grille.glsl — Trinitron vertical RGB stripes + 2 faint damper-wire shadows.
//
// This is an INCLUDE, not a standalone program. It is spliced into mask.frag at the
// //__MASK_ENGINE__ marker and relies on the uniforms declared there:
//   uniform vec2  u_resolution;   // output resolution in px
//   uniform float u_maskStrength; // 0 = invisible mask, 1 = full triad contrast
//
// Provides: vec3 phosphorMask(vec3 src, vec2 fragCoord)
//
// The aperture grille is three continuous vertical phosphor stripes — R, G, B — with no
// horizontal shadow mask. Sony's Trinitron held those stripes taut with 2 (sometimes 3)
// horizontal damper wires; their shadow is the authenticity tell that separates a real
// Trinitron from a generic scanline filter. wire_y = [0.33, 0.66].

vec3 phosphorMask(vec3 src, vec2 fragCoord) {
    // One RGB triad every 3 device pixels. Soft stripes so the triad reads as glow,
    // not hard bars, at the supersampled resolution.
    float col = mod(fragCoord.x, 3.0);
    vec3 stripe = vec3(
        smoothstep(1.0, 0.0, abs(col - 0.5)),
        smoothstep(1.0, 0.0, abs(col - 1.5)),
        smoothstep(1.0, 0.0, abs(col - 2.5))
    );
    // Lift toward white so low mask strength only tints rather than gating to black.
    stripe = mix(vec3(1.0), stripe, u_maskStrength);

    // Damper wires: two faint horizontal shadows. exp(-(y - wire_y)^2 / 0.001).
    float y = fragCoord.y / u_resolution.y;
    float w1 = exp(-pow(y - 0.33, 2.0) / 0.0009);
    float w2 = exp(-pow(y - 0.66, 2.0) / 0.0009);
    float wire = 1.0 - 0.18 * (w1 + w2);

    return src * stripe * wire;
}
