// crt_phosphor_fx — masks.js
// Phosphor mask registry + aesthetic regime presets.
//
// The masks themselves live in GLSL (src/shaders/masks/*.glsl) and are compiled into the
// mask program at load. This module is the catalogue: which engines exist, where their
// source lives, and the four canonical "looks" from repo_seed.txt that drive every slider
// at once.

export const MASK_TYPES = [
  { id: 'aperture_grille', label: 'Aperture Grille (Trinitron)', file: 'aperture-grille.glsl' },
  { id: 'slot_mask',       label: 'Slot Mask (TV / Arcade)',     file: 'slot-mask.glsl' },
  { id: 'dot_triad',       label: 'Dot Triad (Shadow Mask)',     file: 'dot-triad.glsl' },
  { id: 'amber_mono',      label: 'Amber Mono (Terminal)',       file: 'amber-mono.glsl' },
];

// Aesthetic regimes — the maxed-out reference looks. Each is a full parameter set.
//   persistence_decay: higher = longer afterglow trails.
//   barrel_amount:     k1 curvature.
//   convergence:       RGB splay at the edges.
export const REGIMES = {
  trinitron_aperture: {
    label: 'trinitron_aperture',
    mask_type: 'aperture_grille',
    scanline_strength: 0.30,
    persistence_decay: 0.90,
    bloom_amount: 0.25,
    barrel_amount: 0.12,
    convergence: 0.010,
    rolling_bar: 0.00,
    mask_strength: 0.85,
  },
  arcade_slot_mask: {
    label: 'arcade_slot_mask',
    mask_type: 'slot_mask',
    scanline_strength: 0.40,
    persistence_decay: 0.88,
    bloom_amount: 0.50,
    barrel_amount: 0.18,
    convergence: 0.040,
    rolling_bar: 0.00,
    mask_strength: 0.90,
  },
  broadcast_phosphor: {
    label: 'broadcast_phosphor',
    mask_type: 'dot_triad',
    scanline_strength: 0.25,
    persistence_decay: 0.94,
    bloom_amount: 0.30,
    barrel_amount: 0.10,
    convergence: 0.030,
    rolling_bar: 0.15,
    mask_strength: 0.75,
  },
  amber_terminal: {
    label: 'amber_terminal',
    mask_type: 'amber_mono',
    scanline_strength: 0.50,
    persistence_decay: 0.95,
    bloom_amount: 0.20,
    barrel_amount: 0.14,
    convergence: 0.000,
    rolling_bar: 0.05,
    mask_strength: 0.60,
  },
};
