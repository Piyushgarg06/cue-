# Cue

Cue is a Windows utility that renders a frameless, always-on-top, click-through browser pill attached to the mouse cursor. It runs in the background and toggles visibility via a global shortcut.

The pill renders a 340 x 44 px translucent glass AI prompt bar with live system theme detection, dark/light mode toggle with a modern animated moon icon, instant typing upon summon, and an embedded browser supporting direct prompts to **ChatGPT**, **Gemini**, **Claude**, and **Qwen**.

## First Launch & Onboarding

When Cue is first summoned:
- **Zero-Cloud Privacy**: Displays our Gen-Z local assurance: *"no cap fr fr 🔒 we don't own data centers so your data is not being stored anywhere. zero servers, 100% on your machine."*
- **Local Account**: Quick profile creation stored strictly on your local device.
- **Provider Chooser**: Select your default AI provider (**ChatGPT**, **Gemini**, **Claude**, or **Qwen**) with official SVG logos.
- **Live Provider Switcher**: Click the provider icon directly inside the prompt bar anytime to switch LLMs on the fly.

## Running

Requirements: Node.js (>= 22) and npm.

```bash
# Install dependencies
npm install

# Start the application
npm start
```

## Shortcuts and Interaction

- **Alt+C**: Toggles the search pill.
  - **Instant Typing**: When summoned, the input field is automatically focused so you can start typing immediately without needing to click the search bar.
  - **Appear**: Emerges directly out of the cursor position, smoothly expanding toward the right.
  - **Disappear**: Closes toward the left, smoothly shrinking back into the cursor before disappearing.
- **Theme Toggle**: Located on the right side of the search bar; defaults to Windows system theme (`nativeTheme.shouldUseDarkColors`) and switches smoothly between translucent dark glass and light glass.
- **Shortcuts Info (i)**: Located on the right side of the search bar; toggles a glass shortcuts cheat-sheet.
- **Hold Ctrl (~250 ms)**: Freezes the pill in place, stops ignoring mouse events, becomes focusable, and focuses the search input.
  - Releasing Ctrl while the cursor is inside the pill keeps it interactive so the user can type and click.
  - Moving the cursor outside the pill while Ctrl is not held immediately disengages interactive mode and resumes cursor tracking.
- **Enter (in search bar)**: Resolves the input (direct URL, localhost/IPv4, or Google search query) and expands downward into the 440 x 560 page panel with an embedded Chromium browser as one seamless unified window.
- **Esc**: Collapses the browser panel back into the 340 x 44 cursor-attached pill, destroying the active page view to stop media and free memory.
- If Alt+C cannot be registered (e.g. claimed by another application), an error dialog is displayed.

## Browser Navigation Shortcuts

While in browsing mode:

| Shortcut | Action |
|---|---|
| **Esc** | Collapse panel back to pill and resume following cursor |
| **Ctrl+L** | Focus search/address bar and select all |
| **Alt+Left** | Navigate back |
| **Alt+Right** | Navigate forward |
| **F5 / Ctrl+R** | Reload page |
| **Ctrl+Shift+R** | Reload page ignoring cache |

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

- **Google Sign-In**: Google accounts and certain security-hardened identity providers detect embedded Electron/Chromium environments and may refuse web sign-in without external OAuth flows.
- **Blocked Downloads**: Downloads are automatically canceled in `will-download` as no download manager UI is provided in this release.
- **Focus Return on Disengage**: When Hold-Ctrl engages, Windows transfers focus to the pill window. On disengage, Windows does not reliably return focus to the previously active application automatically.
- **Alt Menu Interception**: Applications that use the single `Alt` key to focus their menubar (such as Notepad or File Explorer) may activate their menu bar when `Alt+C` is pressed if the OS emits the `Alt` keydown before the shortcut handler intercepts it.
- **Multi-Monitor Testing**: Verified on Windows 11 Build 26300 with primary 1280x800 display at 150% scaling. Multi-monitor mixed-DPI handling is implemented via `screen.getDisplayNearestPoint` and `screen` event listeners.
