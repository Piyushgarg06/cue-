const { screen } = require('electron');
const { computePosition } = require('./position');
const { isCtrlDown } = require('./ctrl-detector');
const {
  PILL_WIDTH,
  PILL_HEIGHT,
  BAR_HEIGHT,
  PANEL_WIDTH,
  PANEL_HEIGHT,
  CURSOR_OFFSET,
  GROW_DURATION_MS,
  SHRINK_DURATION_MS,
  EXPAND_DURATION_MS,
  COLLAPSE_DURATION_MS,
  CTRL_HOLD_THRESHOLD_MS
} = require('./constants');

const POLL_INTERVAL_MS = 16; // ~60 Hz tick for responsive tracking and 60fps animations

let timer = null;
let windowManager = null;
let currentMode = 'hidden'; // 'hidden' | 'following' | 'engaged' | 'browsing'

let activeAnimation = null; // { type, startTime, duration, startW, targetW, startH, targetH, anchorX, anchorY, onComplete }
let ctrlHoldTime = 0;
let lastBounds = { x: 0, y: 0, width: PILL_WIDTH, height: PILL_HEIGHT };

function setWindowManager(wm) {
  windowManager = wm;
}

function getMode() {
  return currentMode;
}

function setMode(mode) {
  currentMode = mode;
}

// Ease out cubic: f(t) = 1 - (1 - t)^3
function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

// Ease in cubic: f(t) = t^3
function easeInCubic(t) {
  return Math.pow(t, 2.5);
}

function startAppearAnimation(onComplete) {
  const win = windowManager?.win;
  if (!win || win.isDestroyed()) return;

  const cursor = screen.getCursorScreenPoint();
  const display = screen.getDisplayNearestPoint(cursor);
  const fullPos = computePosition({
    cursor,
    size: { width: PILL_WIDTH, height: PILL_HEIGHT },
    workArea: display.workArea,
    offset: CURSOR_OFFSET
  });

  const isFlippedLeft = fullPos.x < cursor.x;

  activeAnimation = {
    type: 'appear',
    startTime: Date.now(),
    duration: GROW_DURATION_MS,
    startW: PILL_HEIGHT, // 44px circle at start
    targetW: PILL_WIDTH, // 340px capsule at end
    isFlippedLeft,
    fullPos,
    onComplete
  };

  win.setIgnoreMouseEvents(true);
  win.setFocusable(false);
  win.showInactive();
  startTimer();
}

function startDisappearAnimation(onComplete) {
  const win = windowManager?.win;
  if (!win || win.isDestroyed()) {
    if (onComplete) onComplete();
    return;
  }

  const cursor = screen.getCursorScreenPoint();
  const currentBounds = win.getBounds();
  const isFlippedLeft = currentBounds.x < cursor.x;

  activeAnimation = {
    type: 'disappear',
    startTime: Date.now(),
    duration: SHRINK_DURATION_MS,
    startW: currentBounds.width || PILL_WIDTH,
    targetW: PILL_HEIGHT, // Shrink back down to 44px at cursor
    isFlippedLeft,
    anchorPos: { x: currentBounds.x, y: currentBounds.y },
    onComplete
  };

  win.setIgnoreMouseEvents(true);
  startTimer();
}

function startExpandAnimation(onComplete) {
  const win = windowManager?.win;
  if (!win || win.isDestroyed()) return;

  const cursor = screen.getCursorScreenPoint();
  const display = screen.getDisplayNearestPoint(cursor);
  const currentBounds = win.getBounds();

  // Compute final panel position to ensure 440x560 fits cleanly in display workArea
  const panelPos = computePosition({
    cursor: { x: currentBounds.x, y: currentBounds.y },
    size: { width: PANEL_WIDTH, height: PANEL_HEIGHT },
    workArea: display.workArea,
    offset: 0
  });

  activeAnimation = {
    type: 'expand',
    startTime: Date.now(),
    duration: EXPAND_DURATION_MS,
    startW: PILL_WIDTH,
    targetW: PANEL_WIDTH,
    startH: PILL_HEIGHT,
    targetH: PANEL_HEIGHT,
    startX: currentBounds.x,
    targetX: panelPos.x,
    startY: currentBounds.y,
    targetY: panelPos.y,
    onComplete
  };

  startTimer();
}

function startCollapseAnimation(onComplete) {
  const win = windowManager?.win;
  if (!win || win.isDestroyed()) return;

  const currentBounds = win.getBounds();

  activeAnimation = {
    type: 'collapse',
    startTime: Date.now(),
    duration: COLLAPSE_DURATION_MS,
    startW: currentBounds.width,
    targetW: PILL_WIDTH,
    startH: currentBounds.height,
    targetH: PILL_HEIGHT,
    targetX: currentBounds.x,
    targetY: currentBounds.y,
    onComplete
  };

  startTimer();
}

function tick() {
  const win = windowManager?.win;
  if (!win || win.isDestroyed()) {
    stopTimer();
    return;
  }

  const now = Date.now();

  // 1. Handle Active Animations
  if (activeAnimation) {
    const { type, startTime, duration, onComplete } = activeAnimation;
    const elapsed = now - startTime;
    const t = Math.min(1, elapsed / duration);

    if (type === 'appear') {
      const progress = easeOutCubic(t);
      const w = Math.round(activeAnimation.startW + (activeAnimation.targetW - activeAnimation.startW) * progress);

      // Re-evaluate cursor in case cursor moved during appear
      const cursor = screen.getCursorScreenPoint();
      const display = screen.getDisplayNearestPoint(cursor);
      const fullPos = computePosition({
        cursor,
        size: { width: PILL_WIDTH, height: PILL_HEIGHT },
        workArea: display.workArea,
        offset: CURSOR_OFFSET
      });

      const x = fullPos.x > cursor.x
        ? fullPos.x
        : (fullPos.x + PILL_WIDTH - w);

      win.setBounds({ x, y: fullPos.y, width: w, height: PILL_HEIGHT });
      windowManager.updateViewBounds(w, PILL_HEIGHT);
      lastBounds = { x, y: fullPos.y, width: w, height: PILL_HEIGHT };

      if (t >= 1) {
        activeAnimation = null;
        win.setBounds({ x: fullPos.x, y: fullPos.y, width: PILL_WIDTH, height: PILL_HEIGHT });
        windowManager.updateViewBounds(PILL_WIDTH, PILL_HEIGHT);
        lastBounds = { x: fullPos.x, y: fullPos.y, width: PILL_WIDTH, height: PILL_HEIGHT };
        if (onComplete) onComplete();
      }
      return;
    }

    if (type === 'disappear') {
      const progress = easeInCubic(t);
      const w = Math.round(activeAnimation.startW - (activeAnimation.startW - activeAnimation.targetW) * progress);

      const cursor = screen.getCursorScreenPoint();
      const display = screen.getDisplayNearestPoint(cursor);
      const fullPos = computePosition({
        cursor,
        size: { width: PILL_WIDTH, height: PILL_HEIGHT },
        workArea: display.workArea,
        offset: CURSOR_OFFSET
      });

      // Disappear towards the cursor
      const x = fullPos.x > cursor.x
        ? fullPos.x
        : (fullPos.x + PILL_WIDTH - w);

      win.setBounds({ x, y: fullPos.y, width: w, height: PILL_HEIGHT });
      windowManager.updateViewBounds(w, PILL_HEIGHT);

      if (t >= 1) {
        activeAnimation = null;
        win.hide();
        stopTimer();
        if (onComplete) onComplete();
      }
      return;
    }

    if (type === 'expand') {
      const progress = easeOutCubic(t);
      const w = Math.round(activeAnimation.startW + (activeAnimation.targetW - activeAnimation.startW) * progress);
      const h = Math.round(activeAnimation.startH + (activeAnimation.targetH - activeAnimation.startH) * progress);
      const x = Math.round(activeAnimation.startX + (activeAnimation.targetX - activeAnimation.startX) * progress);
      const y = Math.round(activeAnimation.startY + (activeAnimation.targetY - activeAnimation.startY) * progress);

      win.setBounds({ x, y, width: w, height: h });
      windowManager.updateViewBounds(w, h);
      lastBounds = { x, y, width: w, height: h };

      if (t >= 1) {
        const { targetX, targetY, onComplete } = activeAnimation;
        activeAnimation = null;
        win.setBounds({
          x: targetX,
          y: targetY,
          width: PANEL_WIDTH,
          height: PANEL_HEIGHT
        });
        windowManager.updateViewBounds(PANEL_WIDTH, PANEL_HEIGHT);
        lastBounds = { x: targetX, y: targetY, width: PANEL_WIDTH, height: PANEL_HEIGHT };
        if (onComplete) onComplete();
      }
      return;
    }

    if (type === 'collapse') {
      const progress = easeOutCubic(t);
      const w = Math.round(activeAnimation.startW - (activeAnimation.startW - activeAnimation.targetW) * progress);
      const h = Math.round(activeAnimation.startH - (activeAnimation.startH - activeAnimation.targetH) * progress);

      win.setBounds({ x: activeAnimation.targetX, y: activeAnimation.targetY, width: w, height: h });
      windowManager.updateViewBounds(w, h);
      lastBounds = { x: activeAnimation.targetX, y: activeAnimation.targetY, width: w, height: h };

      if (t >= 1) {
        const { targetX, targetY, onComplete } = activeAnimation;
        activeAnimation = null;
        win.setBounds({
          x: targetX,
          y: targetY,
          width: PILL_WIDTH,
          height: PILL_HEIGHT
        });
        windowManager.updateViewBounds(PILL_WIDTH, PILL_HEIGHT);
        lastBounds = { x: targetX, y: targetY, width: PILL_WIDTH, height: PILL_HEIGHT };
        if (onComplete) onComplete();
      }
      return;
    }
  }

  // 2. State-Specific Tracking & Input Polling
  if (currentMode === 'following') {
    const cursor = screen.getCursorScreenPoint();
    const display = screen.getDisplayNearestPoint(cursor);
    const pos = computePosition({
      cursor,
      size: { width: PILL_WIDTH, height: PILL_HEIGHT },
      workArea: display.workArea,
      offset: CURSOR_OFFSET
    });

    if (pos.x !== lastBounds.x || pos.y !== lastBounds.y) {
      lastBounds.x = pos.x;
      lastBounds.y = pos.y;
      win.setBounds({ x: pos.x, y: pos.y, width: PILL_WIDTH, height: PILL_HEIGHT });
    }

    // Hold Ctrl Detection
    if (isCtrlDown()) {
      ctrlHoldTime += POLL_INTERVAL_MS;
      if (ctrlHoldTime >= CTRL_HOLD_THRESHOLD_MS) {
        ctrlHoldTime = 0;
        if (typeof onHoldCtrlEngage === 'function') {
          onHoldCtrlEngage();
        }
      }
    } else {
      ctrlHoldTime = 0;
    }
  } else if (currentMode === 'engaged') {
    // While engaged, if Ctrl is released and cursor leaves pill -> disengage
    if (!isCtrlDown()) {
      const cursor = screen.getCursorScreenPoint();
      const bounds = win.getBounds();
      const isInside = (
        cursor.x >= bounds.x && cursor.x <= bounds.x + bounds.width &&
        cursor.y >= bounds.y && cursor.y <= bounds.y + bounds.height
      );
      if (!isInside) {
        if (typeof onHoldCtrlDisengage === 'function') {
          onHoldCtrlDisengage();
        }
      }
    }
  }
}

let onHoldCtrlEngage = null;
let onHoldCtrlDisengage = null;

function setHoldCtrlCallbacks(onEngage, onDisengage) {
  onHoldCtrlEngage = onEngage;
  onHoldCtrlDisengage = onDisengage;
}

function startTimer() {
  if (timer) return;
  timer = setInterval(tick, POLL_INTERVAL_MS);
}

function stopTimer() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
  ctrlHoldTime = 0;
}

function isTimerRunning() {
  return timer !== null;
}

function cancelAnimations() {
  activeAnimation = null;
}

function setupDisplayListeners() {
  const onDisplayChange = () => {
    if (currentMode === 'following' && windowManager?.win && !windowManager.win.isDestroyed()) {
      const cursor = screen.getCursorScreenPoint();
      const display = screen.getDisplayNearestPoint(cursor);
      const pos = computePosition({
        cursor,
        size: { width: PILL_WIDTH, height: PILL_HEIGHT },
        workArea: display.workArea,
        offset: CURSOR_OFFSET
      });
      lastBounds.x = pos.x;
      lastBounds.y = pos.y;
      windowManager.win.setBounds({ x: pos.x, y: pos.y, width: PILL_WIDTH, height: PILL_HEIGHT });
    }
  };

  screen.on('display-added', onDisplayChange);
  screen.on('display-removed', onDisplayChange);
  screen.on('display-metrics-changed', onDisplayChange);
}

module.exports = {
  setWindowManager,
  getMode,
  setMode,
  startAppearAnimation,
  startDisappearAnimation,
  startExpandAnimation,
  startCollapseAnimation,
  cancelAnimations,
  startTimer,
  stopTimer,
  isTimerRunning,
  setHoldCtrlCallbacks,
  setupDisplayListeners,
  POLL_INTERVAL_MS
};
