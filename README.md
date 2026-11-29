# Cue

Cue is a small Windows utility that displays a frameless, always-on-top, click-through browser pill attached to the mouse cursor. It runs in the background and toggles visibility via a global shortcut.

The pill renders a 340 x 44 px crystal iOS-style glass search bar with a live pointer-color theme, an ease-out cubic grow animation on show, and an interactive hold-Ctrl mode.

## Running

Requirements: Node.js (>= 22) and npm.

```bash
# Install dependencies
npm install

# Start the application
npm start
```

## Shortcuts and Interaction

- **Alt+C**: Toggles the search pill between visible and hidden immediately.
- **Hold Ctrl (~250 ms)**: Freezes the pill in place, stops ignoring mouse events, becomes focusable, and focuses the search input. The user can type, edit text, press Enter to submit, or press Esc to cancel and clear.
  - Releasing Ctrl while the cursor is inside the pill keeps it interactive.
  - Moving the cursor outside the pill while Ctrl is not held immediately disengages interactive mode and resumes cursor tracking.
- If Alt+C cannot be registered (e.g. claimed by another application), an error dialog is displayed.

## Configuration

Cue accepts a single environment variable:

- `CUE_URL`: Overrides the default local search bar page (`src/bar.html`) with a custom URL for rendering verification.
  ```bash
  # PowerShell
  $env:CUE_URL = "https://example.com"; npm start

  # Command Prompt
  set CUE_URL=https://example.com && npm start
  ```
  When `CUE_URL` is active, the preload script is disabled.

## Dependencies

- **Runtime**:
  - `koffi`: Prebuilt FFI library used to query `GetAsyncKeyState(VK_CONTROL)` for Ctrl hold detection with zero native compilation toolchain requirements.
- **Dev**:
  - `electron`: Desktop runtime binary and application framework.

## Known Limitations

- **Focus Return on Disengage**: When Hold-Ctrl engages, Windows transfers focus to the pill window. On disengage, Windows does not reliably return focus to the previously active application automatically.
- **Ctrl Key Hold Collisions**: Holding the Ctrl key for more than 250 ms while the pill is visible will trigger engagement.
- **Glass Look Implementation**: Windows 11 DWM `backgroundMaterial: 'acrylic'` cannot natively clip to arbitrary 22px capsule radius curves without rectangular bounding boxes or 1-bit jagged mask aliasing. Option 2 (a transparent window with subpixel-antialiased CSS glass styling, translucent fill, light border, and top specular highlight) is shipped for clean visual rendering.
- **Display Scaling (DPI)**: On Windows displays with non-integer scaling factors (such as 150%), reported window bounds may round by 1 DIP due to DWM compositor metrics, while the content dimensions remain fixed at 340 x 44 px.
- **Single Monitor Tested**: Verified on Windows 11 Build 26300 with primary 1280x800 display at 150% scaling. Multi-monitor mixed-DPI handling is implemented via `screen.getDisplayNearestPoint` and `screen` event listeners, but requires external hardware to test live.
