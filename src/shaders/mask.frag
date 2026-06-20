#version 300 es
// mask.frag — pipeline stage 1.
// Multiply the source by the phosphor mask at subpixel resolution. The mask engine
// (aperture-grille / slot-mask / dot-triad / amber-mono) is spliced in at the marker
// below by main.js — each provides vec3 phosphorMask(vec3 src, vec2 fragCoord).
//
// NOTE: this stage must run at the full device resolution (supersampled, not a downscaled
// FBO) or the triads blur into grey mush before they are ever seen.
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_source;     // upstream image / test pattern
uniform vec2      u_resolution; // output resolution in px
uniform float     u_maskStrength;
uniform float     u_time;

//__MASK_ENGINE__

void main() {
    vec3 src = texture(u_source, v_uv).rgb;
    vec2 fragCoord = v_uv * u_resolution;
    fragColor = vec4(phosphorMask(src, fragCoord), 1.0);
}
