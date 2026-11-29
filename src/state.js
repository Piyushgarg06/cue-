/**
 * Pure state transition function for Cue.
 * States: 'hidden', 'following', 'engaged', 'browsing'
 *
 * @param {string} state - Current mode.
 * @param {string} event - Action event ('ALT_C', 'CTRL_HOLD', 'CTRL_RELEASE_INSIDE', 'CTRL_RELEASE_OUTSIDE', 'SUBMIT', 'ESC')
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
        return 'browsing';
      }
      return 'engaged';

    case 'browsing':
      if (event === 'ESC') {
        return 'following';
      }
      return 'browsing';

    default:
      return 'hidden';
  }
}

module.exports = {
  transition
};
