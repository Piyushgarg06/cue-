let GetAsyncKeyState = null;

try {
  const koffi = require('koffi');
  const user32 = koffi.load('user32.dll');
  GetAsyncKeyState = user32.func('short __stdcall GetAsyncKeyState(int vKey)');
} catch (err) {
  // Graceful fallback if FFI fails
  GetAsyncKeyState = null;
}

const VK_CONTROL = 0x11;

/**
 * Checks if the Ctrl key is physically pressed down.
 * @returns {boolean}
 */
function isCtrlDown() {
  if (!GetAsyncKeyState) return false;
  try {
    const state = GetAsyncKeyState(VK_CONTROL);
    // Highest bit set means key is currently down
    return (state & 0x8000) !== 0;
  } catch {
    return false;
  }
}

module.exports = {
  isCtrlDown
};
