/**
 * Pure function to compute the window position attached to the cursor.
 * Contains no Electron dependencies.
 *
 * @param {Object} params
 * @param {{ x: number, y: number }} params.cursor - Current cursor screen point.
 * @param {{ width: number, height: number }} params.size - Window dimensions.
 * @param {{ x: number, y: number, width: number, height: number }} params.workArea - Available display work area.
 * @param {number} [params.offset=16] - Distance in pixels between cursor and window.
 * @returns {{ x: number, y: number }} Integer coordinates for window placement.
 */
function computePosition({ cursor, size, workArea, offset = 16 }) {
  const width = size.width;
  const height = size.height;

  // 1. Horizontal placement: default to right, flip to left if overflowing workArea.
  let x = cursor.x + offset;
  if (x + width > workArea.x + workArea.width) {
    x = cursor.x - offset - width;
  }

  // 2. Vertical placement: default below, flip above if overflowing workArea.
  let y = cursor.y + offset;
  if (y + height > workArea.y + workArea.height) {
    y = cursor.y - offset - height;
  }

  // 3. Clamp to workArea bounds as a last resort.
  const minX = workArea.x;
  const maxX = workArea.x + workArea.width - width;
  if (maxX >= minX) {
    x = Math.max(minX, Math.min(x, maxX));
  } else {
    // WorkArea is narrower than the window.
    x = minX;
  }

  const minY = workArea.y;
  const maxY = workArea.y + workArea.height - height;
  if (maxY >= minY) {
    y = Math.max(minY, Math.min(y, maxY));
  } else {
    // WorkArea is shorter than the window.
    y = minY;
  }

  // 4. Ensure window rectangle does not contain the cursor point, except when display is too small.
  const containsCursor = (
    cursor.x >= x && cursor.x <= x + width &&
    cursor.y >= y && cursor.y <= y + height
  );

  if (containsCursor) {
    const canFitRight = cursor.x + offset + width <= workArea.x + workArea.width;
    const canFitLeft = cursor.x - offset - width >= workArea.x;
    const canFitBelow = cursor.y + offset + height <= workArea.y + workArea.height;
    const canFitAbove = cursor.y - offset - height >= workArea.y;

    if (canFitRight) {
      x = cursor.x + offset;
    } else if (canFitLeft) {
      x = cursor.x - offset - width;
    } else if (canFitBelow) {
      y = cursor.y + offset;
    } else if (canFitAbove) {
      y = cursor.y - offset - height;
    }
  }

  return {
    x: Math.round(x),
    y: Math.round(y)
  };
}

module.exports = {
  computePosition
};
