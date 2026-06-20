#version 300 es
// geometry.frag — pipeline stage 4, the final composite to screen.
//
// Everything that depends on the glass and the gun geometry happens here:
//   - barrel distortion       (UV curvature, r^2 + r^4)
//   - RGB convergence error   (channels splayed toward the edges)
//   - bloom / halation add     (from bloom.frag)
//   - scanline modulation      (spacing follows the barrel curve)
//   - rolling refresh bar      (the electron beam's 60Hz sweep)
//   - vignette / tube falloff
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_source; // persistence buffer (the scene)
uniform sampler2D u_bloom;  // blurred bright-pass
uniform vec2      u_resolution;
uniform float     u_time;
uniform float     u_barrel;      // k1 curvature coefficient
uniform float     u_convergence; // RGB shift at edges
uniform float     u_scanline;    // scanline depth 0..1
uniform float     u_bloomAmount;
uniform float     u_rollingBar;

// Barrel: distorted = (uv-0.5) * (1 + k1*r^2 + k2*r^4) + 0.5
vec2 barrel(vec2 uv, float k1) {
    vec2 c = uv - 0.5;
    float r2 = dot(c, c);
    float k2 = k1 * 0.15; // r^4 term, gentle
    return c * (1.0 + k1 * r2 + k2 * r2 * r2) + 0.5;
}

void main() {
    vec2 uv = barrel(v_uv, u_barrel);

    // Past the rim of the tube there is only dark glass.
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
        fragColor = vec4(0.0, 0.0, 0.0, 1.0);
        return;
    }

    // RGB convergence error: red splays outward, blue inward, green holds. Subtle at the
    // center, visible fringing at the periphery.
    vec2 dir = uv - 0.5;
    vec3 col;
    col.r = texture(u_source, uv + dir * u_convergence).r;
    col.g = texture(u_source, uv).g;
    col.b = texture(u_source, uv - dir * u_convergence).b;

    // Halation.
    col += texture(u_bloom, uv).rgb * u_bloomAmount;

    // Scanlines — spacing rides the distorted uv, so lines crowd toward the curved edges.
    float scan = 0.5 + 0.5 * sin(uv.y * u_resolution.y * 3.14159265);
    col *= 1.0 - u_scanline * (1.0 - scan);

    // Rolling refresh bar: a soft brightness lift sweeping down the screen. The tube's
    // heartbeat — kept subtle on purpose.
    float barPos = fract(u_time * 0.5);
    float d = abs(uv.y - barPos);
    float bar = exp(-d * d / 0.002);
    col *= 1.0 + u_rollingBar * bar;

    // Tube vignette / glass falloff.
    float vig = smoothstep(1.15, 0.35, length((uv - 0.5) * vec2(1.1, 1.0)));
    col *= mix(1.0, vig, 0.45);

    fragColor = vec4(col, 1.0);
}
