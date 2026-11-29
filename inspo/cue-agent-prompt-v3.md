# Cue 0.3: The Browser (Agent Build Prompt)

## Role

You are a senior desktop engineer extending "Cue", a small Windows-only Electron utility. This brief builds on the v2 brief (the glass search-bar pill). Assume v2 is implemented. Read the existing code first and build on it. Do not rewrite what works. Do not add features, abstractions, or dependencies beyond what is described here.

**What v2 already has:** Alt+C toggles a 340 x 44 glass pill that follows the cursor, click-through, with a tray, a single-instance lock, a pure `computePosition` with tests, a local `bar.html` search bar in a Chromium view, a pointer-color tint, a grow animation, and hold-Ctrl to take the cursor inside. In v2, pressing Enter only opened the result in the default browser as a placeholder.

**What this brief adds:** a real embedded browser. Submitting in the search bar loads the page inside Cue. The window expands downward from the pill into a page panel, with the search bar staying on top as the only browser chrome. This replaces the v2 placeholder Enter behavior.

## Product Behavior

1. The collapsed pill behaves exactly as in v2 (follows the cursor, click-through, glass, tint, grow animation, hold Ctrl to engage).
2. In the engaged pill, typing a URL or search text and pressing Enter **loads it inside Cue**. The window then expands downward into a **page panel** and enters browsing mode.
3. Browsing mode is frozen in place, interactive, and focused. The search bar stays at the top of the window and works as the address/search bar. Below it, the page renders.
4. The only browser chrome is the search bar. No back, forward, reload, tab, close, minimize, maximize or split-screen buttons. Navigation controls are keyboard-only (see Keyboard).
5. Esc collapses the panel back to the pill and resumes following the cursor. Alt+C hides Cue entirely.
6. Single view, single page. No tabs, no history UI, no bookmarks.

## Not In Scope

AI integrations, the provider list and provider chooser (later, build no hook for it), site-specific CSS or JS, `insertCSS` or `executeJavaScript` or any script injection into pages, scraping, screenshots or screen capture, tabs, bookmarks, history or download UI, extensions, password manager, autofill, printing, devtools for end users, user-agent spoofing, accounts, sync, backend, telemetry, position persistence, installers and packaging.

Existing allowed additions (tray with Show/Hide and Quit, single-instance lock, the one dependency for Ctrl detection) stay. Add no new runtime dependency. If you believe one is required, stop and justify it in your report instead.

## Working Rules

- Plain JavaScript. No TypeScript, no framework, no bundler.
- Comments explain why, never what. No banners, no decorative logging, no TODOs, no dead code, no speculative configuration.
- Check the docs for the installed Electron version before using any API you are not certain about. If unsure, say so in your report instead of guessing.
- Keep the README current: shortcut, Ctrl behavior, browsing mode, keyboard shortcuts, `CUE_URL`, known limitations. No marketing language.

## Architecture

- The window holds **two views**: a **bar view** (local `bar.html`, the search bar, 44 px high, full window width) and a **page view** (the web page, below the bar). Use `WebContentsView` for both. If the installed Electron version cannot support this cleanly, report what you found and choose the simplest working alternative.
- The page view is **created when browsing starts and destroyed when it ends**. This stops audio and video, frees memory, and avoids leaving a hidden live page. It uses a persistent partition (`persist:cue-browser`) so logins and cookies survive restarts. The bar view needs no persistence.
- Page view security: `contextIsolation` true, `nodeIntegration` false, `sandbox` true, `webSecurity` on, **no preload**, `devTools` false. The preload from v2 is attached only to the bar view and never to a page view.
- Use one small, pure state function `transition(state, event)` for the modes below, with `node:test` unit tests. All mode changes go through it so rapid key presses cannot desync state or leak timers.

### Modes

| State | Window | Mouse | Focus |
|---|---|---|---|
| `hidden` | hidden | n/a | n/a |
| `following` | pill, follows cursor | click-through | no |
| `engaged` | pill, frozen | interactive | yes |
| `browsing` | panel, frozen | interactive | yes |

Events and transitions:

- `hidden` to `following`: Alt+C.
- `following` to `engaged`: Ctrl held for the v2 threshold.
- `engaged` to `following`: v2 disengage rules (cursor leaves with Ctrl released, Esc).
- `engaged` to `browsing`: Enter with a non-empty valid input.
- `browsing` to `following`: Esc. Panel collapses, page view destroyed, bar cleared, following resumes from the current cursor position.
- any state to `hidden`: Alt+C. If browsing, destroy the page view and reset the bar.
- Ctrl polling must be ignored while in `browsing` (Ctrl is used for shortcuts there).
- Alt+C or Esc pressed during an expand or collapse animation cancels it cleanly and goes to the target state immediately.

## Search Bar as Browser Bar

- **Collapsed or engaged:** placeholder "Search", empty input.
- **Browsing:** shows the current page address in a short readable form (host plus path, no scheme, no `www.`). While the input is focused, it shows the full URL and selects all, like a normal address bar. While the page is loading, replace the search icon with a small spinner. No progress bar, no favicon, no title.
- Input interpretation, as a **pure function with unit tests**:
  - Explicit `http://` or `https://` URL: load it.
  - A single token with no spaces that contains a dot, a port, or is `localhost`, or an IPv4 address: prefix `https://` (use `http://` for `localhost` and IPv4 addresses) and load it.
  - Anything else: search with `https://www.google.com/search?q=<encoded text>`. Keep the engine in one constant.
  - Any other scheme (`javascript:`, `file:`, `data:`, `chrome:`, `about:` and so on) is never loaded. Treat the text as a search query.
- The bar must reflect the page after redirects and in-page navigations (`did-navigate`, `did-navigate-in-page`). Update it through the preload IPC only, never by reading page content.

## Expand and Collapse Animation

- Panel size is **440 x 560** (constants in one place, including the 44 px bar). Corner radius stays 22.
- Expand: the window grows **downward** from the pill height to the panel height, and the width widens from 340 to 440 toward the right, about 300 ms, ease-out cubic. The top-left corner is the anchor and does not move during the animation. Collapse is the reverse, about 220 ms.
- Before expanding, compute the final panel position once with `computePosition` (extend its tests for the 440 x 560 size) so the whole panel fits in the display's work area. If the frozen pill position would push the panel off-screen, shift the window once to the clamped position **before** the animation starts, so the bar does not jump during it.
- The glass material or window region must follow the animated bounds. If you use a window region for the pill shape, update it every frame and verify there is no flicker or clipped content. Report what you did.
- Animate with `setBounds` per frame from a single timing source. No second competing timer. After the animation, verify the final size is exactly 440 x 560 (and exactly 340 x 44 after collapse). Resize the two views in the same frame as the window so there is no gap or overlap.
- The page area below the bar is opaque web content. Give the page view a white background so transparent pages do not show the desktop. Round the bottom corners to match the window (try `WebContentsView.setBorderRadius` if the installed Electron supports it, or clip with the window region) and verify there are no square corner artifacts. If the corners cannot be made clean, ship the best clean option and say so.

## Navigation and Security

- Allow only `http:` and `https:` in the page view. Enforce this in `will-navigate`, `will-redirect` and the window open handler. Everything else is blocked silently.
- `setWindowOpenHandler`: for http/https targets (links with `target=_blank` and `window.open`), **navigate the same page view** instead of opening a window (single view, no tabs). Deny everything else.
- Permissions: deny all permission requests by default (camera, microphone, geolocation, notifications, clipboard-read, midi, and so on) with `setPermissionRequestHandler` and `setPermissionCheckHandler`. Do not add a prompt UI.
- Downloads: cancel them in `will-download`. No download UI in this version. Report this as a known limitation.
- Certificate errors keep the default Chromium behavior. Do not override them.
- No user-agent changes, header stripping, or any workaround of a site's security or sign-in checks.
- **Known risk to test, not hide:** Google sign-in and some sites may refuse an embedded Chromium or Electron browser. Test sign-in on one Google site and one non-Google site early (M2). If sign-in is blocked, stop and report exactly what you saw and the options. Do not spoof anything.
- Bar view navigation stays locked to its local file. Never let a page view communicate with the main process.

## Keyboard (browsing mode only, handled in the main process)

Use `before-input-event` on the page view and the bar view. Do not inject scripts into pages.

| Keys | Action |
|---|---|
| Esc | Collapse to the pill (state transition above) |
| Ctrl+L | Focus the bar, select all |
| Alt+Left, Alt+Right | Back, forward |
| F5, Ctrl+R | Reload |
| Ctrl+Shift+R | Reload ignoring cache |

Pages keep their own handling of every other key. Make sure Esc and these keys are not swallowed when a page has focus, and that Esc does not break fullscreen requests from a page (deny HTML fullscreen requests in this version and report it).

## Milestones

Do them in order. Do not start the next until the current one is verified.

**M0. Baseline.** Read the existing v2 code, run its tests and the app, record what works and what does not, including the current Enter placeholder behavior. Report before changing anything.

**M1. Two-view architecture and state function.** Bar view plus page view creation and destruction, the `transition` function with tests, no visible change to the pill. Verify: all v2 behavior still works, tests pass, no leaked views after repeated create and destroy (check memory and process count).

**M2. Navigation and input parsing.** Input interpretation function with tests, page loading in the page view, bar updates after redirects, permissions, downloads, same-view link handling, scheme blocking. Verify with real sites: a plain site, a site with redirects, a `target=_blank` link, a blocked `javascript:` input, and a sign-in attempt on a Google site and a non-Google site (report the result honestly).

**M3. Expand and collapse.** Animation, anchor, display clamping, corner clipping, glass or region following the bounds. Verify smoothness, exact final sizes, behavior near every screen edge and corner, on a second monitor if available, and cancel behavior under rapid Esc and Alt+C.

**M4. Browsing mode integration.** The full state machine wired to the real window: engage with Ctrl, submit with Enter, browse, Esc to collapse, Alt+C to hide from every state. Verify: Ctrl polling is ignored while browsing, following resumes at the cursor after Esc, 30+ rapid Alt+C and Esc presses leave state consistent, no stray timers.

**M5. Keyboard.** All shortcuts in the table, with a page that has focus and with the bar focused. Verify Esc is not swallowed and HTML fullscreen is denied.

**M6. Persistence and lifecycle.** Verify cookies and logins persist across a full quit and relaunch, that the page view is destroyed on collapse and on hide (media stops playing), and that Quit from the tray leaves no process behind.

**M7. Final audit.** README, checklist below, CPU and memory while following, while browsing a heavy page, and while hidden.

## Testing Discipline

- After each milestone, run the app and exercise the behavior yourself. Never claim something works because the code looks right.
- Automated tests only where they add value (`transition`, input parsing, `computePosition`, URL display formatting). No padding.
- If a check cannot be performed in your environment (no second monitor, no mixed-DPI setup, no Google account), say so and give exact manual steps. Never mark an unrun check as passed.
- State the Windows build number and Electron version you tested on.
- Fix root causes. Do not suppress errors or loosen security settings.

## Progress Reporting

After each milestone post a short note: what was done, what was verified and how, what failed or was skipped, and any deviation from this brief. Facts only.

## Final Deliverable

- Working source, one logical commit per milestone, imperative commit messages.
- A checklist, each item marked Passed / Failed / Not verifiable here, with evidence: Enter loads pages inside Cue; panel expands downward from the pill and collapses back; the search bar is the only chrome; the bar shows the current address and follows redirects; typed URLs and search text are interpreted correctly; non-http schemes are blocked; `target=_blank` stays in the same view; permissions denied; downloads blocked; logins persist across restarts; Esc collapses; Alt+C hides from every state; keyboard shortcuts work; following resumes after collapse; page view is destroyed on collapse; no size drift; all v2 behavior still passes.
- An open-issues list: the Google sign-in outcome, blocked downloads, denied fullscreen, focus return after collapse, page state lost on collapse or hide, Ctrl hold conflicts, Alt+C conflicts in apps that use Alt for menus, and anything else you found.
- No claims of completeness beyond what you verified.
