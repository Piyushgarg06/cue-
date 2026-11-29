const { screen } = require('electron');
const koffi = require('koffi');
const { computePosition } = require('./position');
const { PILL_WIDTH, PILL_HEIGHT, CURSOR_OFFSET } = require('./constants');

// Koffi prebuilt FFI for asynchronous virtual key state polling without native compilation tools.
const user32 = koffi.load('user32.dll');
const GetAsyncKeyState = user32.func('short __stdcall GetAsyncKeyState(int vKey)');

const VK_CONTROL = 0x11;
const POLL_INTERVAL_MS = 16;
const GROW_DURATION_MS = 280;
const CTRL_HOLD_THRESHOLD_MS = 250;
const START_WIDTH = PILL_HEIGHT; // Starts as a circle/capsule with width equal to height (44px)
const TARGET_WIDTH = PILL_WIDTH; // Expands rightward to 340px

let timer = null;
let lastX = null;
let lastY = null;
let lastW = null;

let isEngaged = false;
let ctrlHeldStartTime = null;
let animStartTime = null;
let animCompleted = false;
let frozenBounds = null;

function isCursorInside(rect, cursor) {
  if (!rect || !cursor) return false;
  return (
    cursor.x >= rect.x &&
    cursor.x <= rect.x + rect.width &&
    cursor.y >= rect.y &&
    cursor.y <= rect.y + rect.height
  );
}

function updateWindowPosition(win) {
  if (!win || win.isDestroyed()) return;

  const cursor = screen.getCursorScreenPoint();
  // Most significant bit set indicates the key is currently held down.
  const isCtrlDown = (GetAsyncKeyState(VK_CONTROL) & 0x8000) !== 0;

  // 1. Hold Ctrl interaction state machine
  if (!isEngaged) {
    if (isCtrlDown) {
      if (ctrlHeldStartTime === null) {
        ctrlHeldStartTime = Date.now();
      } else if (Date.now() - ctrlHeldStartTime >= CTRL_HOLD_THRESHOLD_MS) {
        engagePill(win);
        return;
      }
    } else {
      ctrlHeldStartTime = null;
    }
  } else {
    // While engaged, freeze in place. Disengage if cursor leaves pill while Ctrl is not held.
    const isInside = isCursorInside(frozenBounds, cursor);
    if (!isCtrlDown && !isInside) {
      disengagePill(win, false);
    }
    return;
  }

  // 2. Compute anchor position based on full pill dimensions so the left edge remains steady
  const display = screen.getDisplayNearestPoint(cursor);
  const workArea = display.workArea;

  const { x, y } = computePosition({
    cursor,
    size: { width: PILL_WIDTH, height: PILL_HEIGHT },
    workArea,
    offset: CURSOR_OFFSET
  });

  // 3. Compute ease-out cubic grow animation progress
  let currentWidth = TARGET_WIDTH;
  if (!animCompleted && animStartTime !== null) {
    const elapsed = Date.now() - animStartTime;
    if (elapsed >= GROW_DURATION_MS) {
      animCompleted = true;
      currentWidth = TARGET_WIDTH;
    } else {
      const t = Math.min(1, elapsed / GROW_DURATION_MS);
      // Ease-out cubic formula: 1 - (1 - t)^3
      const progress = 1 - Math.pow(1 - t, 3);
      currentWidth = Math.round(START_WIDTH + (TARGET_WIDTH - START_WIDTH) * progress);
    }
  }

  if (x !== lastX || y !== lastY || currentWidth !== lastW) {
    lastX = x;
    lastY = y;
    lastW = currentWidth;
    win.setBounds({ x, y, width: currentWidth, height: PILL_HEIGHT });
  }
}

function engagePill(win) {
  if (isEngaged || !win || win.isDestroyed()) return;
  isEngaged = true;
  animCompleted = true;
  lastW = TARGET_WIDTH;

  const bounds = win.getBounds();
  frozenBounds = {
    x: lastX !== null ? lastX : bounds.x,
    y: lastY !== null ? lastY : bounds.y,
    width: TARGET_WIDTH,
    height: PILL_HEIGHT
  };

  win.setBounds(frozenBounds);
  win.setIgnoreMouseEvents(false);
  win.setFocusable(true);
  win.focus();

  if (win.webContents) {
    win.webContents.send('focus-input');
  }
}

function disengagePill(win, clearInput = false) {
  if (!isEngaged || !win || win.isDestroyed()) return;
  isEngaged = false;
  ctrlHeldStartTime = null;
  frozenBounds = null;

  win.setIgnoreMouseEvents(true);
  win.setFocusable(false);

  if (clearInput && win.webContents) {
    win.webContents.send('clear-input');
  }

  updateWindowPosition(win);
}

function startFollowing(win) {
  if (timer) return;
  isEngaged = false;
  ctrlHeldStartTime = null;
  animCompleted = false;
  animStartTime = Date.now();
  lastX = null;
  lastY = null;
  lastW = START_WIDTH;

  updateWindowPosition(win);
  timer = setInterval(() => {
    updateWindowPosition(win);
  }, POLL_INTERVAL_MS);
}

function stopFollowing(win) {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
  if (isEngaged && win && !win.isDestroyed()) {
    win.setIgnoreMouseEvents(true);
    win.setFocusable(false);
  }
  isEngaged = false;
  ctrlHeldStartTime = null;
  animStartTime = null;
  animCompleted = false;
  frozenBounds = null;
  lastX = null;
  lastY = null;
  lastW = null;
}

function isFollowing() {
  return timer !== null;
}

function isEngagedMode() {
  return isEngaged;
}

function setupDisplayListeners(win) {
  const onDisplayChange = () => {
    if (isFollowing() && !isEngaged && win && !win.isDestroyed() && win.isVisible()) {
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
  engagePill,
  disengagePill,
  isFollowing,
  isEngagedMode,
  setupDisplayListeners,
  POLL_INTERVAL_MS,
  GROW_DURATION_MS,
  CTRL_HOLD_THRESHOLD_MS
};
