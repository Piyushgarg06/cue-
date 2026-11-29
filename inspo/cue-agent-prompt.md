# Cue: Agent Build Prompt

## Role

You are a senior desktop engineer building "Cue", a small Windows-only Electron utility. It shows a frameless, always-on-top, click-through browser window attached to the mouse cursor. A global shortcut shows and hides it. Build exactly what is described here. Do not add features, abstractions, or dependencies beyond it.

## Product

- Cue runs in the background. Pressing Alt+C shows a 440x560 browser window at the bottom-right of the mouse cursor. The window follows the cursor. Pressing Alt+C again hides it.
- The window is display-only. The cursor never interacts with it: all mouse events pass through to whatever is underneath, and it never takes focus. No typing, clicking, or scrolling in the window.
- It displays websites only. For now it loads a local test page by default, and the `CUE_URL` environment variable overrides the URL so a real site can be checked. That variable is the only configuration.
- Later versions will add a few specific websites and a hold-Ctrl provider chooser. Do not build any of that now: no provider list, no Ctrl handling, no abstractions for it.

## Not In Scope

AI integrations, site-specific CSS or JS, `insertCSS` or `executeJavaScript` on loaded pages, scraping, screenshots, accounts, sync, backend, telemetry, tabs, extensions, position persistence (the window always follows the cursor, so there is nothing to restore), installers and packaging.

Two small additions are allowed because the app is otherwise unclosable and can launch twice: a tray icon with Show/Hide and Quit, and a single-instance lock. List both as additions in your report. Add nothing else.

## Working Rules

- Plain JavaScript. No TypeScript, no framework, no bundler. About 3 to 4 source files.
- No runtime dependencies beyond Electron. Justify every devDependency in one line.
- Comments explain why, never what. No banners, no decorative logging, no TODOs, no dead code, no speculative configuration.
- README: what Cue is, how to run it, the shortcut, `CUE_URL`, known limitations. No marketing language.
- Check the docs for the installed Electron version before using any API you are not certain about. If unsure, say so in your report instead of guessing.

## Security

`contextIsolation` true, `nodeIntegration` false, `sandbox` true, `webSecurity` on, no preload unless you can justify it. `setWindowOpenHandler` denies all new windows. Block navigation away from the loaded origin. Since the window is click-through, links cannot be clicked anyway, but enforce this regardless.

## Window (Windows)

- Frameless, 440x560, non-resizable, no title bar or window controls, `skipTaskbar` true, menu bar removed.
- `alwaysOnTop` with the `'screen-saver'` level so it stays above fullscreen-windowed apps. Verify this against a fullscreen app and report what you saw.
- `setIgnoreMouseEvents(true)` for click-through, and `focusable: false` so showing it never steals focus from the active app. Use `showInactive`. Verify that clicks and scrolls land on the app underneath.
- Rounded corners: try `WebContentsView` with `setBorderRadius` if the installed Electron supports it (check the docs). If the window has to be transparent to get rounded corners, verify there are no rendering artifacts. If rounded corners cannot be done cleanly, ship square corners and report it. Do not hack around it. Choose between `WebContentsView` and loading directly in the `BrowserWindow`, and justify the choice in one line.

## Cursor Following

- Poll `screen.getCursorScreenPoint` only while the window is visible, at 8 to 16 ms. Stop the timer completely when hidden. Measure and justify the final interval.
- Skip `setBounds` when the computed position has not changed.
- Always call `setBounds` with the fixed width and height, never `setPosition` alone. Windows can alter window size when moving between displays with different DPI scaling. Verify the size stays 440x560 after repeated moves across displays.
- No easing or smoothing. Smoothness comes from update frequency.
- Constant offset from the cursor (start at 16 px) so the cursor stays visible and the window never covers it.

## Positioning (pure function, no Electron imports)

`computePosition({ cursor, size, workArea, offset })` returns integer `{ x, y }`.

- Default: bottom-right of the cursor.
- If it does not fit to the right, flip to the left of the cursor. If it does not fit below, flip above. Near corners both flips apply. Clamp to the `workArea` as a last resort.
- Take the display from `screen.getDisplayNearestPoint(cursor)` and use its `workArea`. Handle `display-added`, `display-removed`, and `display-metrics-changed`.
- The window rectangle must never contain the cursor point, except when the display is too small for that to be possible.

## Shortcut and Lifecycle

- Alt+C toggles show/hide through `globalShortcut`. If `register` returns false, show a visible message (a tray balloon or dialog), not a silent failure.
- Rapid repeated presses must not desync state or leak timers.
- Unregister on quit. Hiding never quits the app. Tray Quit exits the process fully.
- A second launch toggles the existing instance instead of starting another.

## Milestones

Do them in order. Do not start the next until the current one is verified.

**M1. Scaffold.** `package.json`, main process, app launches. Verify: `npm start` runs with no console errors or warnings.

**M2. Window and content.** Frameless always-on-top window showing the local test page, then `CUE_URL=https://example.com`. Verify visually: no controls, page renders, no new windows spawn, and clicks and scrolls pass through to the app underneath.

**M3. Shortcut and lifecycle.** Alt+C toggle, tray, single-instance lock. Verify: toggles while another app is focused, 30+ rapid presses leave state consistent, a shortcut conflict shows a visible message, Quit leaves no process behind.

**M4. Positioning.** `computePosition` plus unit tests with `node:test` (no test framework dependency). Cover: centre, all four edges, all four corners, a second display with a different origin and size, a display smaller than the window, and a grid property check that the result is inside the `workArea` and never contains the cursor.

**M5. Cursor following.** Following loop using `computePosition`. Verify: the window tracks the cursor, the offset stays constant, it flips correctly at every edge, the size does not drift, and the timer is stopped when hidden. Measure CPU while following and while hidden, and report the numbers.

**M6. Final checks.** Always-on-top check against a fullscreen-windowed app, multi-monitor and mixed-DPI check if available, README, final audit.

## Testing Discipline

- After each milestone, run the app and exercise the behavior yourself. Never claim something works because the code looks right.
- Automated tests only where they add value (`computePosition`). No padding.
- If a check cannot be performed in your environment (no second monitor, no mixed-DPI setup, no fullscreen app), say so and give me exact manual steps. Never mark an unrun check as passed.
- State the Windows version and Electron version you tested on.
- Fix root causes. Do not suppress errors or loosen security settings.

## Progress Reporting

After each milestone, post a short note: what was done, what was verified and how, what failed or was skipped, and any deviation from this brief. Facts only.

## Final Deliverable

- Working source, one logical commit per milestone, imperative commit messages.
- A checklist for these criteria, each marked Passed / Failed / Not verifiable here, with evidence: launches; shows a test page; Alt+C works globally; window appears at the cursor; follows smoothly; stays above other apps including fullscreen-windowed; stays inside screen bounds; click-through with no focus theft; no visible window controls; app keeps running when hidden.
- An open-issues list covering rounded corners, the Alt+C behavior in apps that use Alt for menus, the two additions (tray, single-instance), and anything else you found.
- No claims of completeness beyond what you verified.
