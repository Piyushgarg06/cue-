# Cue 0.4: Provider Prompt Launcher

Cue is a Windows desktop utility that renders a frameless, always-on-top, click-through AI launcher attached to the mouse cursor.

Instead of a generic mini-browser or a mock lookalike search bar, Cue hosts your default LLM provider (**Google Gemini**) directly in the background. Pressing `Alt+C` brings up only the provider's **own authentic prompt area** (the wide, dark rounded capsule with the `+` button, the "Ask Gemini" placeholder, and the microphone button).

## Architecture

- **Single Background View**: Cue loads `https://gemini.google.com/app` in a persistent session partition (`persist:cue-provider`) at startup so summoning via `Alt+C` is instantaneous.
- **Prompt-Area-Only Restyling**: Injected stylesheet (`providers/gemini.css`) hides application chrome, navigation bars, headers, and zero-state banners, pinning the provider's prompt area to the top (440 x 72 px).
- **Fail-Safe Fallback**: A read-only health check detects if the prompt area is present. If the user is signed out or on a Google Accounts login page, Cue switches automatically to full-page mode (440 x 560 px) so the user can sign in.
- **Native Interaction**: Cue never automates typing, clicking, or submitting. Holding `Ctrl` engages the window so you can type directly into Gemini's input, attach files via the native file picker (`+`), and submit.
- **Downward Expansion**: Submitting a prompt (`Enter` without `Shift`) expands the window downward into a 440 x 560 panel. The prompt area stays pinned at the top while Gemini's streaming response appears below it.

## Shortcuts

| Shortcut | Mode | Action |
|---|---|---|
| **Alt+C** | Any | Toggle show / hide |
| **Ctrl** (hold / tap) | `following` | Engage window, freeze position, focus prompt area |
| **Enter** (no Shift) | `engaged` | Submit prompt and expand window into answering panel |
| **Esc** | `answering` | Collapse conversation back to prompt-only pill |
| **Esc** | `engaged` | Disengage and resume following cursor |
| **Ctrl+Shift+N** | Any active | Start a fresh chat on Gemini |

## Running

Requirements: Node.js (>= 22) and npm.

```bash
# Install dependencies
npm install

# Start the application
npm start

# Run unit tests
npm test
```

## Disclaimer & Non-Affiliation

- **Non-Affiliation**: Cue is an independent open-source project and is not affiliated with, endorsed by, or sponsored by Google LLC or Alphabet Inc.
- **User-Side Restyling**: The prompt-area presentation is achieved through user-side CSS layout adjustment (`providers/gemini.css`) of the web interface. Because third-party web interfaces may change over time, Cue includes a health-check mechanism to fall back to the standard web page if selectors change.
- **Terms of Service**: Users are responsible for complying with Google's applicable Terms of Service and Privacy Policy.

## Known Limitations

- **Microphone**: In accordance with the sandboxed permission security policy, all background media permissions (including microphone capture) are denied by default. Voice input via the web button is therefore inactive.
- **Downloads**: Web downloads are cancelled automatically; file uploads via the native file chooser (`+` button) are fully supported.
