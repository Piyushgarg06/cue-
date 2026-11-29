// Named dimensions and geometry constants for Cue 0.3 Browser Pill
const PILL_WIDTH = 340;
const PILL_HEIGHT = 44;
const PILL_RADIUS = 22; // Half the height, creating a fully rounded 8:1 capsule shape.
const CURSOR_OFFSET = 16; // Distance in pixels between cursor tip and window edge.

// Expanded panel dimensions
const PANEL_WIDTH = 440;
const PANEL_HEIGHT = 560;
const BAR_HEIGHT = 44;

// Animation timing in milliseconds
const GROW_DURATION_MS = 240; // Appear animation duration
const SHRINK_DURATION_MS = 200; // Disappear animation duration
const EXPAND_DURATION_MS = 280; // Panel expand duration
const COLLAPSE_DURATION_MS = 220; // Panel collapse duration

// Interaction thresholds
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
