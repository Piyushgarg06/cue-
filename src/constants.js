// Named dimensions and geometry constants for Cue
// Compact 310 x 40 px pill with 20 px corner radius
const PILL_WIDTH = 310;
const PILL_HEIGHT = 40;
const PILL_RADIUS = 20; // Half height creates a sleek 7.75:1 capsule
const CURSOR_OFFSET = 16;

// Expanded browser panel dimensions
const PANEL_WIDTH = 440;
const PANEL_HEIGHT = 560;
const BAR_HEIGHT = 40;

// High-precision animation timing (ms)
const GROW_DURATION_MS = 220; // Fast and snappy appear
const SHRINK_DURATION_MS = 180; // Smooth collapse back into cursor
const EXPAND_DURATION_MS = 260; // Fluid downward expansion into browser
const COLLAPSE_DURATION_MS = 200; // Swift collapse back to pill

const CTRL_HOLD_THRESHOLD_MS = 250;

module.exports = {
  PILL_WIDTH,
  PILL_HEIGHT,
  PILL_RADIUS,
  CURSOR_OFFSET,
  PANEL_WIDTH,
  PANEL_HEIGHT,
  BAR_HEIGHT,
  GROW_DURATION_MS,
  SHRINK_DURATION_MS,
  EXPAND_DURATION_MS,
  COLLAPSE_DURATION_MS,
  CTRL_HOLD_THRESHOLD_MS
};
