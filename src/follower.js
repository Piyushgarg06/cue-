const { screen } = require('electron');
const { computePosition } = require('./position');
const { PILL_WIDTH, PILL_HEIGHT, CURSOR_OFFSET } = require('./constants');

const OFFSET = CURSOR_OFFSET;
// 16 ms (~60 Hz) provides smooth cursor-attached tracking while avoiding unnecessary timer wakeups and CPU overhead.
const POLL_INTERVAL_MS = 16;

let timer = null;
let lastX = null;
let lastY = null;

function updateWindowPosition(win) {
  if (!win || win.isDestroyed()) return;

  const cursor = screen.getCursorScreenPoint();
  const display = screen.getDisplayNearestPoint(cursor);
  const workArea = display.workArea;

  const { x, y } = computePosition({
    cursor,
    size: { width: PILL_WIDTH, height: PILL_HEIGHT },
    workArea,
    offset: OFFSET
  });

  // Skip setBounds when the computed position has not changed to avoid unnecessary compositor updates.
  if (x !== lastX || y !== lastY) {
    lastX = x;
    lastY = y;
    // Always call setBounds with fixed dimensions to prevent Windows DPI drift across displays.
    win.setBounds({ x, y, width: PILL_WIDTH, height: PILL_HEIGHT });
  }
}

function startFollowing(win) {
  if (timer) return;
  lastX = null;
  lastY = null;
  updateWindowPosition(win);
  timer = setInterval(() => {
    updateWindowPosition(win);
  }, POLL_INTERVAL_MS);
}

function stopFollowing() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
  lastX = null;
  lastY = null;
}

function isFollowing() {
  return timer !== null;
}

function setupDisplayListeners(win) {
  const onDisplayChange = () => {
    if (isFollowing() && win && !win.isDestroyed() && win.isVisible()) {
      lastX = null;
      lastY = null;
      updateWindowPosition(win);
    }
  };

  screen.on('display-added', onDisplayChange);
  screen.on('display-removed', onDisplayChange);
  screen.on('display-metrics-changed', onDisplayChange);
}

module.exports = {
  startFollowing,
  stopFollowing,
  updateWindowPosition,
  isFollowing,
  setupDisplayListeners,
  POLL_INTERVAL_MS,
  OFFSET
};
