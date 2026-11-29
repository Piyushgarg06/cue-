# Cue

Cue is a Windows utility that renders a frameless, always-on-top, click-through browser window attached to the mouse cursor. It runs in the background and toggles visibility via a global shortcut.

The window is strictly display-only: all cursor events pass through to whatever application is beneath it, and the window never takes focus.

## Running

Requirements: Node.js (>= 22) and npm.

```bash
# Install dependencies
npm install

# Start the application
npm start
```

## Shortcut

- **Alt+C**: Toggles the overlay window between visible and hidden.
- If Alt+C cannot be registered (e.g. claimed by another application), an error dialog is displayed.

## Configuration

Cue accepts a single environment variable:

- `CUE_URL`: Overrides the default local test page with a custom URL.
  ```bash
  # PowerShell
  $env:CUE_URL = "https://example.com"; npm start

  # Command Prompt
  set CUE_URL=https://example.com && npm start
  ```
  If unset or invalid, Cue loads the bundled local test page (`src/test-page.html`).

## Dev Dependencies

- `electron`: Runtime binary and desktop framework for Cue.

## Known Limitations

- **Display Scaling (DPI)**: On Windows displays with non-integer scaling factors (e.g. 150%), the window metrics report 441x561 physical device-independent pixels due to DWM compositor rounding, while internal content size remains fixed at 440x560.
- **Alt Menu Interception**: Applications that use the single `Alt` key to focus their menubar (such as Notepad or File Explorer) may activate their menu bar when `Alt+C` is pressed if the OS emits the `Alt` keydown before the shortcut handler intercepts it.
- **Square Corners**: The overlay uses square corners. While `WebContentsView.setBorderRadius` is supported in Electron, applying rounded corners over an opaque window reveals rectangle boundary artifacts, and transparent windows on Windows introduce compositor drag artifacts during high-frequency cursor tracking.
- **Single Monitor Tested**: Verified on Windows 11 Build 26300 with primary 1280x800 display at 150% scaling. Multi-monitor mixed-DPI handling is implemented via `screen.getDisplayNearestPoint` and `screen` event listeners, but requires external hardware to test live.
