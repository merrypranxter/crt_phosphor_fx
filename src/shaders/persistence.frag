#version 300 es
// persistence.frag — pipeline stage 2. The phosphor's memory of the electron beam.
//
// This is temporal, not a single-pass blur. Each frame is composited against the previous
// persistence buffer via FBO ping-pong: the phosphor holds the brighter of (this frame) and
// (last frame faded by decay). Bright strokes leave glowing trails that bleed away over a
// handful of frames; static areas are untouched.
//
//   out = max(current, previous * decay)
//
// Higher decay = the previous frame survives longer = LONGER afterglow trails.
// Using max() (rather than a straight mix) means trails fade out cleanly instead of leaving
// a permanent ghost burned into the buffer.
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_source;   // current masked frame
uniform sampler2D u_previous; // persistence buffer from last frame
uniform float     u_decay;    // 0.0 (no trail) .. ~0.97 (long smear)

void main() {
    vec3 cur  = texture(u_source,   v_uv).rgb;
    vec3 prev = texture(u_previous, v_uv).rgb;
    fragColor = vec4(max(cur, prev * u_decay), 1.0);
}
