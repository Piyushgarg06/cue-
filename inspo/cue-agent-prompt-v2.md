# Cue 0.2: Browser Pill (Agent Build Prompt)

## Role

You are a senior desktop engineer extending "Cue", a small Windows-only Electron utility. The existing app already works: Alt+C toggles a frameless, always-on-top, click-through window that follows the mouse cursor, with a tray icon, a single-instance lock, a pure `computePosition` function with `node:test` tests, and display-change handling. This task replaces the large page window with a compact glass search-bar pill and adds the browser content, a pointer-color theme, a grow animation, and a hold-Ctrl interaction mode.

Read the existing code first. Build on it. Do not rewrite what works. Do not add features, abstractions, or dependencies beyond what is described here.

## Reference

The pill should be about the size and shape of the highlighted action bar in the provided screenshot (the like / dislike / share pill at the bottom-right of a video): a wide, short, fully rounded capsule, roughly 8:1. Use **340 x 44 px**, corner radius 22 (half the height), as named constants in one place. Compare your result to the screenshot and report any visible difference.

## Product Behavior

1. Alt+C shows the pill at the bottom-right of the mouse cursor. It follows the cursor, click-through, exactly as the existing app does.
2. The pill shows **only a search bar**: a search icon and a text input. No title bar, no minimize, maximize, close or split-screen controls, no tabs, no address-bar chrome, no other UI.
3. The pill has a crystal, iOS-style glass look (see Glass Look).
4. The pill tint follows the Windows mouse pointer color (see Pointer Color Theme).
5. The pill does not pop into existence. It grows out toward the right (see Grow Animation).
6. Holding Ctrl lets the user take the cursor inside the pill and use the search bar (see Hold Ctrl).
7. Alt+C hides the pill. Hiding is immediate (no hide animation).

## Not In Scope

AI integrations, provider lists or the provider chooser (that comes later, do not build any hook for it), site-specific CSS or JS, `insertCSS` or `executeJavaScript` on third-party pages, scraping, screenshots or screen capture, any pixel sampling of the screen, accounts, sync, backend, telemetry, tabs, extensions, position persistence, installers and packaging.

Existing allowed additions (tray with Show/Hide and Quit, single-instance lock) stay. One new runtime dependency is allowed, for Ctrl detection only (see Hold Ctrl). Anything else new must be justified in one line and listed in your report.

## Working Rules

- Plain JavaScript. No TypeScript, no framework, no bundler.
- Comments explain why, never what. No banners, no decorative logging, no TODOs, no dead code, no speculative configuration.
- Check the docs for the installed Electron version before using any API you are not certain about. If unsure, say so in your report instead of guessing.
- Keep the README current: shortcut, Ctrl behavior, `CUE_URL`, known limitations. No marketing language.

## Browser Content

- The pill hosts a real Chromium web view (`WebContentsView`, or direct `BrowserWindow` content if the installed Electron version makes that simpler; justify the choice in one line). It is sized to the pill and clipped to the rounded shape.
- By default it loads a **local page** (`bar.html`) that contains only the search bar: icon, input, placeholder text "Search". The page background is transparent so the glass shows through. Use `Segoe UI Variable` with a `system-ui` fallback, 15 px, no visible focus ring beyond a subtle one that fits the glass look.
- `CUE_URL` still overrides the loaded URL so a real website can be checked inside the pill. It is cropped to the pill with no scrollbars. This is for rendering verification only; do not try to extract or restyle a site's search bar.
- Pressing Enter in the local page sends the text to the main process through IPC. As a **placeholder until providers exist**: if the text parses as a URL (explicit http/https scheme, or a single token containing a dot and no spaces, in which case prefix `https://`), open it; otherwise open `https://www.google.com/search?q=<encoded text>`. Open via `shell.openExternal` only after validating the final URL is http or https. Flag this behavior in your report as a placeholder expected to change.
- Security baseline unchanged: `contextIsolation` true, `nodeIntegration` false, `sandbox` true, `webSecurity` on, `setWindowOpenHandler` denies all new windows, navigation away from the loaded origin is blocked. A preload is allowed only for the local `bar.html`, exposing the minimum needed (theme updates in, submitted text out). Never attach it to a `CUE_URL` page.

## Glass Look (crystal, iOS style)

- Goal: frosted translucent glass with real blur of what is behind the pill, a thin light border, and a soft top-edge specular highlight. Elegant and minimal, no heavy shadows, no gradients that look like a button.
- Real behind-window blur needs OS support. Try in this order, verify each visually on the test machine, and keep the first that gives a clean pill:
  1. `backgroundMaterial: 'acrylic'` (Windows 11 22H2 and later). Check whether the window can be given a full pill shape. The native window corner rounding is small, so also evaluate clipping the window to a rounded region, and check the edges for aliasing and artifacts.
  2. A transparent window with CSS only (tinted fill, `backdrop-filter`, border, highlight). Note that `backdrop-filter` only blurs content inside the window, not the desktop behind it, so this is a convincing imitation rather than real glass.
- If the pill shape cannot be achieved cleanly with real blur, ship the best clean option, say plainly which one you shipped, why, and what the trade-off is. Do not ship visual artifacts (black corners, jagged edges, flicker). State the Windows build number you tested on; on Windows 10 use option 2.
- Text and icon colors are chosen for contrast with the tint (see below).

## Pointer Color Theme

- Interpretation: the **Windows mouse pointer color setting** (Settings > Accessibility > Mouse pointer and touch: white, black, inverted, or custom color). It is not the pixel color under the cursor, and no screen capture or pixel sampling is allowed.
- White pointer: white translucent tint (start at about `rgba(255,255,255,0.45)`) with dark text and icon. Any other pointer setting (black, inverted, custom): black translucent tint (start at about `rgba(18,18,18,0.55)`) with light text and icon.
- Read the setting from the registry (`HKCU\Software\Microsoft\Accessibility`, values `CursorType` and, for custom, `CursorColor`) with `child_process.execFile('reg', ...)`. No dependency. Do not rely on memory for what the values mean: change the setting on the test machine, read the registry, and record the actual mapping in a code comment. If the key is missing, treat it as the default white pointer.
- Read it once at each show, asynchronously, before the grow animation starts. If the read takes more than about 100 ms, use the cached value and update the theme once the read returns. Never poll the registry.
- Apply the theme without reloading the page (for example a CSS variable set through the preload IPC).

## Grow Animation

- The pill grows from its left edge toward the right: start at a width equal to its height (a small circle/capsule) and expand to 340 px.
- Duration about 280 ms with ease-out cubic. Not slow, not instant. Put the duration in one constant.
- Animate at the **window level** with `setBounds` per frame (the blur is window-level, so clipping inside the page would not clip the material). Keep the web view fixed at full width and left-anchored, clipped by the window.
- The left edge is the anchor: its position is the final left edge computed by `computePosition` for the full-size pill. If the pill flipped to the left of the cursor, it still grows rightward from that left edge. Height never changes.
- The animation must coexist with cursor following: during the animation the window keeps tracking the cursor, and the left edge follows `computePosition` every frame. No jitter, no size drift after the animation ends (verify the final size is exactly 340 x 44).
- Pressing Alt+C during the animation hides immediately and cancels the animation cleanly with no leaked timers. Rapid repeated presses must not desync state.
- Use a single timing source per frame (the existing follow loop is fine). Do not run a second competing timer.

## Hold Ctrl (take the cursor inside)

The pill is click-through by default, so the cursor passes over it. Holding Ctrl lets the user work in it.

- Detection: Ctrl cannot be a global shortcut by itself. Poll `GetAsyncKeyState(VK_CONTROL)` from the existing follow-loop tick using `koffi` (prebuilt FFI, no compiler needed), or use `uiohook-napi` if you can show it is better. Pick one, justify it in one line, and add it as the single new runtime dependency. Poll only while the pill is visible. Check that the dependency installs and runs in the packaged-free dev setup with no build tools.
- Engage: when Ctrl has been held continuously for about 250 ms (one constant, to avoid triggering on quick Ctrl+key shortcuts in other apps), the pill **freezes in place**, stops ignoring mouse events, becomes focusable, and takes focus. The user can then move the cursor into the pill, click the input, and type. The grow animation, if still running, completes instantly.
- While engaged, the pill is a normal interactive window: the input works, Enter submits, text selection and the system text-editing shortcuts work.
- Release Ctrl: if the cursor is inside the pill, stay engaged so the user can type. If the cursor is outside the pill, disengage immediately.
- Disengage (any of: cursor leaves the pill while Ctrl is not held, Esc pressed, Alt+C pressed, submit completed): restore click-through, non-focusable, and resume following from the current cursor position. Esc and submit clear the input; Alt+C hides.
- Known limitation to report: engaging takes focus from the active app, and Windows may not return focus to it automatically on disengage. Test what actually happens and report it. Do not hack around it with simulated input.
- Known limitation to report: holding Ctrl for another purpose while the pill is visible will engage it. The hold threshold reduces but does not remove this.

## Positioning

- `computePosition` stays pure with no Electron imports. Update its tests and constants for the new 340 x 44 size (same behavior: bottom-right of the cursor, 16 px offset, flip left and up when it does not fit, clamp to the work area, never contain the cursor point unless the display is too small).
- Keep all existing display handling. Confirm the size stays exactly 340 x 44 after repeated moves across displays with different DPI scaling.

## Milestones

Do them in order. Do not start the next until the current one is verified.

**M0. Baseline.** Read the existing code, run its tests and the app, record what works and what does not. Report before changing anything.

**M1. Geometry.** Pill size and radius constants, `computePosition` tests updated for 340 x 44. Verify the tests pass and the pill follows the cursor and flips at edges.

**M2. Glass look.** Try the options in order, verify visually, choose, report. Verify no artifacts on a light wallpaper, a dark wallpaper, and over a video.

**M3. Browser content.** `bar.html` with the search bar only, preload scoped to it, Enter handling with URL validation, `CUE_URL` rendering check with a real site. Verify: no window controls, input renders at the right size, Enter opens the expected URL in the default browser, no new windows spawn.

**M4. Pointer theme.** Registry read, mapping recorded from real tests of white, black, inverted and custom pointer settings, theme applied at show. Verify each setting produces the expected tint and readable text.

**M5. Grow animation.** Verify smoothness by recording or stepping frames, no size drift, correct anchor when the pill flipped left, correct cancel on rapid Alt+C. Report frame timing.

**M6. Hold Ctrl.** Verify engage threshold, freeze, typing in the input, release inside vs outside, Esc, Alt+C while engaged, focus behavior afterwards, and that quick Ctrl+C in another app does not engage.

**M7. Final audit.** README, checklist below, CPU measurement while following, while engaged, and while hidden.

## Testing Discipline

- After each milestone, run the app and exercise the behavior yourself. Never claim something works because the code looks right.
- Automated tests only where they add value (`computePosition`, URL parsing, pointer-setting mapping as a pure function). No padding.
- If a check cannot be performed in your environment (no second monitor, no mixed-DPI setup, no Windows 11, no fullscreen app), say so and give exact manual steps. Never mark an unrun check as passed.
- State the Windows build number and Electron version you tested on.
- Fix root causes. Do not suppress errors or loosen security settings.

## Progress Reporting

After each milestone post a short note: what was done, what was verified and how, what failed or was skipped, and any deviation from this brief. Facts only.

## Final Deliverable

- Working source, one logical commit per milestone, imperative commit messages.
- A checklist, each item marked Passed / Failed / Not verifiable here, with evidence: pill matches the reference size and shape; only the search bar is visible; no window controls; glass look without artifacts; white pointer gives white tint; other pointer settings give black tint; grows rightward and is neither instant nor slow; follows the cursor and flips at edges; click-through when not engaged; holding Ctrl lets the cursor inside and the input works; Alt+C hides immediately; app keeps running when hidden; no size drift.
- An open-issues list: which glass option shipped and its trade-off, the placeholder Enter behavior, pointer-color interpretation, focus return after disengage, Ctrl hold conflicts, Alt+C conflicts in apps that use Alt for menus, and anything else you found.
- No claims of completeness beyond what you verified.
