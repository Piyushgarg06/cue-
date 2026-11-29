/**
 * Pure state transition function for Cue v0.4.
 * Modes: 'hidden', 'following', 'engaged', 'answering'
 *
 * @param {string} state - Current mode.
 * @param {string} event - Action event ('ALT_C', 'CTRL_HOLD', 'CTRL_RELEASE_INSIDE', 'CTRL_RELEASE_OUTSIDE', 'SUBMIT', 'ESC', 'DISENGAGE')
 * @returns {string} New state mode.
 */
function transition(state, event) {
  if (event === 'ALT_C') {
    // Alt+C toggles between hidden and following, or immediately hides from any active mode.
    return state === 'hidden' ? 'following' : 'hidden';
  }

  switch (state) {
    case 'hidden':
      return 'hidden';

    case 'following':
      if (event === 'CTRL_HOLD') return 'engaged';
      return 'following';

    case 'engaged':
      if (event === 'ESC' || event === 'CTRL_RELEASE_OUTSIDE' || event === 'DISENGAGE') {
        return 'following';
      }
      if (event === 'SUBMIT') {
        return 'answering';
      }
      return 'engaged';

    case 'answering':
      if (event === 'ESC') {
        return 'following';
      }
      return 'answering';

    default:
      return 'hidden';
  }
}

module.exports = {
  transition
};
