const test = require('node:test');
const assert = require('node:assert/strict');
const { computePosition } = require('../src/position');

const DEFAULT_SIZE = { width: 440, height: 560 };
const DEFAULT_OFFSET = 16;
const STD_WORK_AREA = { x: 0, y: 0, width: 1920, height: 1080 };

function rectContainsCursor(rect, cursor) {
  return (
    cursor.x >= rect.x &&
    cursor.x <= rect.x + rect.width &&
    cursor.y >= rect.y &&
    cursor.y <= rect.y + rect.height
  );
}

test('centre of workArea with ample height places window at bottom-right of cursor', () => {
  const workArea = { x: 0, y: 0, width: 1920, height: 1200 };
  const cursor = { x: 960, y: 600 };
  const pos = computePosition({
    cursor,
    size: DEFAULT_SIZE,
    workArea,
    offset: DEFAULT_OFFSET
  });

  assert.equal(pos.x, cursor.x + DEFAULT_OFFSET);
  assert.equal(pos.y, cursor.y + DEFAULT_OFFSET);
  assert.equal(rectContainsCursor({ ...pos, ...DEFAULT_SIZE }, cursor), false);
});

test('centre of 1920x1080 flips above due to height and clamps cleanly without containing cursor', () => {
  const cursor = { x: 960, y: 540 };
  const pos = computePosition({
    cursor,
    size: DEFAULT_SIZE,
    workArea: STD_WORK_AREA,
    offset: DEFAULT_OFFSET
  });

  assert.equal(pos.x, cursor.x + DEFAULT_OFFSET);
  assert.ok(pos.y >= STD_WORK_AREA.y);
  assert.ok(pos.y + DEFAULT_SIZE.height <= STD_WORK_AREA.y + STD_WORK_AREA.height);
  assert.equal(rectContainsCursor({ ...pos, ...DEFAULT_SIZE }, cursor), false);
});

test('all four edges position correctly without overlapping cursor', () => {
  // 1. Left edge: cursor at left border
  const leftCursor = { x: 0, y: 540 };
  const leftPos = computePosition({
    cursor: leftCursor,
    size: DEFAULT_SIZE,
    workArea: STD_WORK_AREA,
    offset: DEFAULT_OFFSET
  });
  assert.equal(leftPos.x, DEFAULT_OFFSET);
  assert.equal(rectContainsCursor({ ...leftPos, ...DEFAULT_SIZE }, leftCursor), false);

  // 2. Right edge: cursor near right border forces flip to left
  const rightCursor = { x: 1920, y: 540 };
  const rightPos = computePosition({
    cursor: rightCursor,
    size: DEFAULT_SIZE,
    workArea: STD_WORK_AREA,
    offset: DEFAULT_OFFSET
  });
  assert.equal(rightPos.x, rightCursor.x - DEFAULT_OFFSET - DEFAULT_SIZE.width);
  assert.equal(rectContainsCursor({ ...rightPos, ...DEFAULT_SIZE }, rightCursor), false);

  // 3. Top edge: cursor at top border
  const topCursor = { x: 960, y: 0 };
  const topPos = computePosition({
    cursor: topCursor,
    size: DEFAULT_SIZE,
    workArea: STD_WORK_AREA,
    offset: DEFAULT_OFFSET
  });
  assert.equal(topPos.y, DEFAULT_OFFSET);
  assert.equal(rectContainsCursor({ ...topPos, ...DEFAULT_SIZE }, topCursor), false);

  // 4. Bottom edge: cursor near bottom border forces flip above
  const bottomCursor = { x: 960, y: 1080 };
  const bottomPos = computePosition({
    cursor: bottomCursor,
    size: DEFAULT_SIZE,
    workArea: STD_WORK_AREA,
    offset: DEFAULT_OFFSET
  });
  assert.equal(bottomPos.y, bottomCursor.y - DEFAULT_OFFSET - DEFAULT_SIZE.height);
  assert.equal(rectContainsCursor({ ...bottomPos, ...DEFAULT_SIZE }, bottomCursor), false);
});

test('all four corners position and flip correctly', () => {
  // Top-left: fits bottom-right
  const tlCursor = { x: 0, y: 0 };
  const tlPos = computePosition({
    cursor: tlCursor,
    size: DEFAULT_SIZE,
    workArea: STD_WORK_AREA,
    offset: DEFAULT_OFFSET
  });
  assert.equal(tlPos.x, DEFAULT_OFFSET);
  assert.equal(tlPos.y, DEFAULT_OFFSET);
  assert.equal(rectContainsCursor({ ...tlPos, ...DEFAULT_SIZE }, tlCursor), false);

  // Top-right: flips left, fits below
  const trCursor = { x: 1920, y: 0 };
  const trPos = computePosition({
    cursor: trCursor,
    size: DEFAULT_SIZE,
    workArea: STD_WORK_AREA,
    offset: DEFAULT_OFFSET
  });
  assert.equal(trPos.x, trCursor.x - DEFAULT_OFFSET - DEFAULT_SIZE.width);
  assert.equal(trPos.y, DEFAULT_OFFSET);
  assert.equal(rectContainsCursor({ ...trPos, ...DEFAULT_SIZE }, trCursor), false);

  // Bottom-left: fits right, flips above
  const blCursor = { x: 0, y: 1080 };
  const blPos = computePosition({
    cursor: blCursor,
    size: DEFAULT_SIZE,
    workArea: STD_WORK_AREA,
    offset: DEFAULT_OFFSET
  });
  assert.equal(blPos.x, DEFAULT_OFFSET);
  assert.equal(blPos.y, blCursor.y - DEFAULT_OFFSET - DEFAULT_SIZE.height);
  assert.equal(rectContainsCursor({ ...blPos, ...DEFAULT_SIZE }, blCursor), false);

  // Bottom-right: flips left and flips above
  const brCursor = { x: 1920, y: 1080 };
  const brPos = computePosition({
    cursor: brCursor,
    size: DEFAULT_SIZE,
    workArea: STD_WORK_AREA,
    offset: DEFAULT_OFFSET
  });
  assert.equal(brPos.x, brCursor.x - DEFAULT_OFFSET - DEFAULT_SIZE.width);
  assert.equal(brPos.y, brCursor.y - DEFAULT_OFFSET - DEFAULT_SIZE.height);
  assert.equal(rectContainsCursor({ ...brPos, ...DEFAULT_SIZE }, brCursor), false);
});

test('second display with different origin and size', () => {
  const secondDisplayWorkArea = { x: 1920, y: -200, width: 2560, height: 1440 };

  // Centre of second display
  const cursor = { x: 1920 + 1280, y: -200 + 720 };
  const pos = computePosition({
    cursor,
    size: DEFAULT_SIZE,
    workArea: secondDisplayWorkArea,
    offset: DEFAULT_OFFSET
  });

  assert.equal(pos.x, cursor.x + DEFAULT_OFFSET);
  assert.equal(pos.y, cursor.y + DEFAULT_OFFSET);
  assert.equal(rectContainsCursor({ ...pos, ...DEFAULT_SIZE }, cursor), false);

  // Bottom right of second display
  const brCursor = { x: 1920 + 2560, y: -200 + 1440 };
  const brPos = computePosition({
    cursor: brCursor,
    size: DEFAULT_SIZE,
    workArea: secondDisplayWorkArea,
    offset: DEFAULT_OFFSET
  });

  assert.equal(brPos.x, brCursor.x - DEFAULT_OFFSET - DEFAULT_SIZE.width);
  assert.equal(brPos.y, brCursor.y - DEFAULT_OFFSET - DEFAULT_SIZE.height);
  assert.ok(brPos.x >= secondDisplayWorkArea.x);
  assert.ok(brPos.y >= secondDisplayWorkArea.y);
  assert.equal(rectContainsCursor({ ...brPos, ...DEFAULT_SIZE }, brCursor), false);
});

test('display smaller than the window clamps to workArea without throwing', () => {
  const smallWorkArea = { x: 50, y: 50, width: 300, height: 400 };
  const cursor = { x: 150, y: 200 };

  const pos = computePosition({
    cursor,
    size: DEFAULT_SIZE,
    workArea: smallWorkArea,
    offset: DEFAULT_OFFSET
  });

  assert.equal(typeof pos.x, 'number');
  assert.equal(typeof pos.y, 'number');
  assert.equal(Number.isInteger(pos.x), true);
  assert.equal(Number.isInteger(pos.y), true);
  assert.equal(pos.x, smallWorkArea.x);
  assert.equal(pos.y, smallWorkArea.y);
});

test('grid property check: result is inside workArea and never contains cursor', () => {
  const stepX = 50;
  const stepY = 50;

  for (let x = STD_WORK_AREA.x; x <= STD_WORK_AREA.x + STD_WORK_AREA.width; x += stepX) {
    for (let y = STD_WORK_AREA.y; y <= STD_WORK_AREA.y + STD_WORK_AREA.height; y += stepY) {
      const cursor = { x, y };
      const pos = computePosition({
        cursor,
        size: DEFAULT_SIZE,
        workArea: STD_WORK_AREA,
        offset: DEFAULT_OFFSET
      });

      // Must return integer values
      assert.equal(Number.isInteger(pos.x), true, `x is not integer at ${x},${y}`);
      assert.equal(Number.isInteger(pos.y), true, `y is not integer at ${x},${y}`);

      // Window must stay strictly within workArea
      assert.ok(
        pos.x >= STD_WORK_AREA.x,
        `pos.x (${pos.x}) < workArea.x (${STD_WORK_AREA.x}) for cursor ${x},${y}`
      );
      assert.ok(
        pos.x + DEFAULT_SIZE.width <= STD_WORK_AREA.x + STD_WORK_AREA.width,
        `pos.x + width (${pos.x + DEFAULT_SIZE.width}) > workArea bounds for cursor ${x},${y}`
      );
      assert.ok(
        pos.y >= STD_WORK_AREA.y,
        `pos.y (${pos.y}) < workArea.y (${STD_WORK_AREA.y}) for cursor ${x},${y}`
      );
      assert.ok(
        pos.y + DEFAULT_SIZE.height <= STD_WORK_AREA.y + STD_WORK_AREA.height,
        `pos.y + height (${pos.y + DEFAULT_SIZE.height}) > workArea bounds for cursor ${x},${y}`
      );

      // Window rectangle must never contain the cursor point
      const contains = rectContainsCursor({ ...pos, ...DEFAULT_SIZE }, cursor);
      assert.equal(
        contains,
        false,
        `Window rect [${pos.x}, ${pos.y}, ${DEFAULT_SIZE.width}, ${DEFAULT_SIZE.height}] contains cursor (${x}, ${y})`
      );
    }
  }
});
