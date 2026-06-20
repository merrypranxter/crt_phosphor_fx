// dot-triad.glsl — RGB dot phosphors (delta-gun shadow mask).
//
// INCLUDE spliced into mask.frag. Relies on uniforms declared there:
//   uniform vec2  u_resolution;
//   uniform float u_maskStrength;
//
// Provides: vec3 phosphorMask(vec3 src, vec2 fragCoord)
//
// The dot triad is the classic delta-gun shadow mask: round RGB phosphor dots packed in a
// hexagonal grid, alternate rows offset by half a cell. Softer and less directional than the
// grille or slot mask — the look of an older color TV.

vec3 phosphorMask(vec3 src, vec2 fragCoord) {
    float cell = 3.0; // triad width in device px

    // Hex packing: offset every other dot-row by half a triad.
    float row = floor(fragCoord.y / cell);
    float stagger = mod(row, 2.0) * 1.5;

    float col = mod(fragCoord.x + stagger, 3.0);
    vec3 stripe = vec3(
        smoothstep(1.0, 0.0, abs(col - 0.5)),
        smoothstep(1.0, 0.0, abs(col - 1.5)),
        smoothstep(1.0, 0.0, abs(col - 2.5))
    );

    // Vertical falloff turns the stripes into round-ish dots.
    float yPhase = fract(fragCoord.y / cell);
    float dot = sin(yPhase * 3.14159265);
    stripe *= smoothstep(0.0, 1.0, dot);

    stripe = mix(vec3(1.0), stripe, u_maskStrength);
    return src * stripe;
}
