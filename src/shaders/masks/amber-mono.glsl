// amber-mono.glsl — single P3 amber phosphor (DEC VT100 / monochrome terminal).
//
// INCLUDE spliced into mask.frag. Relies on uniforms declared there:
//   uniform vec2  u_resolution;
//   uniform float u_maskStrength;
//
// Provides: vec3 phosphorMask(vec3 src, vec2 fragCoord)
//
// Not a color mask — a remap. The incoming image is collapsed to luminance and re-lit on a
// single amber phosphor: deep glass black in the shadows, P3 amber in the body, a hot
// near-white tip in the highlights. This is the amber terminal as a state of mind.
//   bg #1a0f00   fg #ff9500   hi #ffcf6b

vec3 phosphorMask(vec3 src, vec2 fragCoord) {
    float luma = dot(src, vec3(0.299, 0.587, 0.114));

    vec3 bg = vec3(0.102, 0.059, 0.000); // #1a0f00 glass black
    vec3 fg = vec3(1.000, 0.584, 0.000); // #ff9500 P3 amber
    vec3 hi = vec3(1.000, 0.812, 0.420); // #ffcf6b hot tip

    vec3 amber = mix(bg, fg, smoothstep(0.05, 0.60, luma));
    amber = mix(amber, hi, smoothstep(0.60, 1.00, luma));

    // Faint vertical phosphor texture so the tube still reads as a tube.
    float col = mod(fragCoord.x, 2.0);
    float tex = mix(1.0, smoothstep(1.0, 0.2, abs(col - 0.5)), u_maskStrength * 0.5);

    return amber * tex;
}
