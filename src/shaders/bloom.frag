#version 300 es
// bloom.frag — pipeline stage 3. Halation: the tube's light bleeding into the dark glass.
//
// Separable gaussian, run twice by main.js:
//   pass 1: u_direction = (1,0), u_brightpass = 1  → bright-pass + horizontal blur
//   pass 2: u_direction = (0,1), u_brightpass = 0  → vertical blur of the bright buffer
//
// The bright-pass keeps only what is above threshold (the glowing parts), so the bloom is a
// warm halo around highlights — not a flat digital glow over the whole frame. The result is
// added back to the scene in geometry.frag, scaled by bloom_amount.
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_source;
uniform vec2      u_resolution;
uniform vec2      u_direction;  // (1,0) horizontal | (0,1) vertical
uniform float     u_threshold;  // bright-pass cutoff (~0.7)
uniform float     u_brightpass; // 1.0 on pass 1, 0.0 on pass 2

// 9-tap gaussian (sigma ~ 4px), weights for center + 4 taps each side.
const float W0 = 0.227027;
const float W[4] = float[](0.1945946, 0.1216216, 0.054054, 0.016216);

vec3 sampleBP(vec2 uv) {
    vec3 c = texture(u_source, uv).rgb;
    if (u_brightpass > 0.5) {
        float l = max(max(c.r, c.g), c.b);
        float b = clamp((l - u_threshold) / max(1e-4, 1.0 - u_threshold), 0.0, 1.0);
        c *= b;
    }
    return c;
}

void main() {
    vec2 texel = 1.0 / u_resolution;
    vec3 sum = sampleBP(v_uv) * W0;
    for (int i = 0; i < 4; i++) {
        vec2 off = u_direction * texel * float(i + 1);
        sum += sampleBP(v_uv + off) * W[i];
        sum += sampleBP(v_uv - off) * W[i];
    }
    fragColor = vec4(sum, 1.0);
}
