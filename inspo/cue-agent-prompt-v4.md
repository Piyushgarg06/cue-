# Cue 0.4: Provider Prompt Area (Agent Build Prompt)

## Role

You are a senior desktop engineer extending "Cue", a small Windows-only Electron utility. This brief builds on the v2 and v3 briefs. Assume both are implemented. Read the existing code first and build on it. Do not rewrite what works. Do not add features, abstractions, or dependencies beyond what is described here.

**What exists:** Alt+C shows a glass pill that follows the cursor, click-through, with a tray, single-instance lock, pointer-color tint, grow animation, hold-Ctrl to take the cursor inside, a pure `computePosition`, a mode state function, and (from v3) a page view that expands into a 440 x 560 panel.

**What changes:** Cue stops being a generic mini-browser with its own search bar. It becomes a launcher for the user's **default LLM provider**. Alt+C shows only that provider's **own prompt area**, fixed at the top of the window, exactly as the provider's website draws it (for Gemini: the dark rounded bar with the "+" button, the "Ask Gemini" placeholder, and the microphone button). When the user submits a prompt, the window expands downward and the **response appears below the prompt area**.

The provider's page is loaded **in the background** so Alt+C is instant.

## Reference

The target look of the collapsed state is the Gemini prompt area shown in the provided screenshot: a wide, dark, fully rounded bar with a "+" at the left, the text "Ask Gemini", and a microphone at the right. The prompt area is the provider's own element, not a Cue-made lookalike. Do not replace it with a custom input. Compare your result to the screenshot and report any visible difference.

## Product Behavior

1. A default provider is stored in settings. Gemini (`https://gemini.google.com/app`) is the only provider implemented. A provider chooser UI is out of scope; only the setting and a single-entry provider definition exist.
2. At app start, Cue loads the default provider's page in a hidden background view with a persistent session. The user signs in once; the login survives restarts.
3. Alt+C shows the window at the bottom-right of the cursor, following it, click-through, with the v2 grow animation. The window shows **only the provider's prompt area**: nothing else of the website is visible (no sidebar, header, banners, suggestion chips, footer, or disclaimers).
4. Holding Ctrl engages the window (v2 behavior). The user can then type into the provider's own input, attach files with the provider's own "+" button, and submit natively. Cue never types, clicks or submits for the user.
5. When the user submits (Enter without Shift, or the provider's send button), the window expands downward (v3 animation). The **prompt area stays fixed at the top**; the conversation and response appear **below** it and scroll independently.
6. Esc collapses back to the prompt-only pill and resumes following. The conversation stays alive in the background view, so the next Alt+C shows the same conversation (collapsed until the next submit).
7. Ctrl+Shift+N starts a new chat (navigates the view to the provider's new-chat URL). Alt+C hides Cue from any state.

## Not In Scope

AI APIs or models, any provider other than Gemini, a provider chooser UI, reading or storing prompts or responses, scraping, screenshots or screen capture, automated typing, clicking or submission, user-agent spoofing, extensions, tabs, history or download UI, accounts, sync, backend, telemetry, position persistence, installers and packaging.

Existing allowed additions (tray with Show/Hide and Quit, single-instance lock, the one Ctrl-detection dependency) stay. Add no new runtime dependency.

## The Page Restyling Exception (read carefully)

Earlier briefs forbade any injection into third-party pages. Showing only the prompt area, pinned at the top with the response below it, cannot be done without restyling Gemini's page. This brief allows exactly the following, and nothing more:

- **CSS only**, applied with `webContents.insertCSS`, kept in one file (`providers/gemini.css`). It may hide elements, reorder the layout, and pin the prompt area. It may not change text, placeholders, behavior or colors of the provider's own prompt area.
- **One read-only health check** with `webContents.executeJavaScript` that returns a **boolean** saying whether the prompt area element is present. It must not read, return or log any user content, conversation content, account data or prompt text.
- **No other script execution** in the page. No preload, no event listeners, no mutation observers, no clicking or typing, no reading of the DOM beyond that boolean.

Rules for this exception:

- Inspect the live Gemini page (dev only, DevTools allowed in dev builds) and choose the **most stable anchors available**: custom element tag names and semantic attributes over generated class names. Never use auto-generated or minified class names if any alternative exists. Record each selector and what it does in comments at the top of `gemini.css`, with the date and the Gemini UI state you observed.
- Apply the CSS on every `did-finish-load` and `did-navigate-in-page`, and avoid duplicates by tracking the key returned by `insertCSS` and calling `removeInsertedCSS` before re-inserting.
- Fail safe. If the health check returns false (Gemini changed its layout, or the user is signed out, or the page is an error or sign-in page), Cue switches to **full-page mode**: remove the restyling and show the unmodified page in the 440 x 560 panel so the user can still sign in and use Gemini. Never show a half-broken layout.
- State clearly in the README that this is a user-side display change of a third-party site that may break when Google changes its page, that Cue is an independent app and not an official Google product, and that the user is responsible for reviewing Google's applicable terms.

## Architecture

- **Provider definition** in one small module: `{ id, name, url, newChatUrl, partition, allowedNavigationHosts, css }`. One entry (Gemini). The default provider id is stored in a JSON settings file in `app.getPath('userData')`, written atomically, treated as default Gemini when missing or corrupt.
- **One provider view** (`WebContentsView`) created at startup, hidden (not attached or zero-sized), loaded with the provider URL, using the persistent partition from the provider definition. It lives for the whole app lifetime. Remove the v3 local `bar.html` view, the omnibox input parsing, and the generic-browsing keyboard shortcuts that this brief replaces. List removals in your report. Leave no dead code.
- Provider view security: `contextIsolation` true, `nodeIntegration` false, `sandbox` true, `webSecurity` on, **no preload**, `devTools` false in packaged builds (allowed in dev).
- Update the mode state function and its tests. Modes: `hidden`, `following` (prompt-only pill, click-through), `engaged` (prompt-only pill, frozen, interactive), `answering` (expanded panel, frozen, interactive). Transitions:
  - `hidden` to `following`: Alt+C.
  - `following` to `engaged`: Ctrl held for the v2 threshold.
  - `engaged` to `following`: v2 disengage rules.
  - `engaged` to `answering`: submit detected.
  - `answering` to `following`: Esc (collapse, resume following).
  - any state to `hidden`: Alt+C. The provider view is kept alive.
  - Ctrl polling is ignored in `answering`.
  - Alt+C or Esc during an animation cancels it cleanly into the target state.
- **Full-page fallback mode** is a flag on the same machine: when set, `following` and `engaged` show the 440 x 560 panel instead of the pill, and no submit detection is needed.

## Window Layout

- Collapsed (prompt-only) size: **440 wide, height equal to the provider's measured prompt area height** (the target from the screenshot is about 72 px; measure the real element at this width and set one constant). Corner radius matches the prompt area's own radius so the window edge and the provider's rounded bar line up. Expanded size: **440 x 560**.
- At 440 px wide Gemini uses its narrow layout. Verify the prompt area looks like the screenshot at this width.
- **Fixed prompt area, results below.** The CSS pins the prompt area to the top of the view and makes the conversation area occupy the space below it, scrolling independently. Gemini normally draws the input at the bottom with the answer above it, so the CSS must reverse that arrangement. Verify with short and long answers, code blocks, images, and a response that streams while it is being drawn.
- In the collapsed state the conversation area is outside the window and must not be visible, flash, or leave a sliver below the bar.
- The glass or window-region approach from v2 stays. The provider's prompt area is opaque and dark; do not try to recolor it. The pointer-color tint only affects the window backing. If it causes a visible edge or halo around the provider's bar, remove the tint in provider mode and report it.
- Expand and collapse use the v3 animation (downward growth, top-left anchored, clamped to the display before it starts, single timing source, exact final sizes). Resize the window and the view in the same frame.

## Submit Detection (no reading of page content)

- Detect the submit **from input only**, never from the page: use `before-input-event` on the provider view to see Enter without Shift while engaged. If the installed Electron version supports mouse input observation for the view (check the docs, for example a `before-mouse-event`), use it to also detect a click on the send button area; if it does not, document that clicking send expands only when Enter was used and offer the best workaround that does not read page content.
- Do not delay or block the keystroke. Cue observes, it never intercepts or re-sends it.
- If the user presses Enter on an empty prompt and nothing is submitted, the window may expand to an empty conversation area. Accept this and report it; do not read the prompt to prevent it.

## Navigation, Permissions, Security

- Navigate only to an allowlist of hosts defined in the provider definition (start from `gemini.google.com` and `accounts.google.com`; find the minimum extra Google hosts needed for sign-in by testing and list them). Enforce in `will-navigate` and `will-redirect`.
- `setWindowOpenHandler`: allowlisted https targets navigate the same view; any other http/https link opens in the user's default browser through `shell.openExternal` after validating the protocol; everything else is denied. Links inside answers (citations, sources) therefore open in the default browser.
- Permissions: deny all by default with `setPermissionRequestHandler` and `setPermissionCheckHandler`. This means the microphone button will not work; report it as a known limitation. Do not add a prompt UI.
- Downloads: cancel in `will-download`. Report it. File uploads through the provider's own "+" button use the native file dialog and must work; verify.
- No user-agent changes, header stripping, or workaround of Google's sign-in or security checks.
- **Known risk to test, not hide:** Google may refuse sign-in inside an embedded Chromium or Electron browser. Test sign-in early (M3). If sign-in is blocked, stop and report exactly what you saw and the options. Do not spoof anything.

## Keyboard

| Keys | Mode | Action |
|---|---|---|
| Alt+C | any | Toggle show/hide |
| Esc | `engaged`, `answering` | Disengage, or collapse to the pill |
| Ctrl+Shift+N | `answering`, `engaged` | New chat |
| Ctrl+L | none | Not used in this version |

Handle these in the main process with `before-input-event`. Pages keep their own handling of all other keys. Make sure Esc does not break the provider's own use of Esc (for example closing its own dialogs): when the input is engaged and no panel is open, Esc disengages; report any conflict you find.

## Resilience

- Handle `render-process-gone` and `unresponsive` for the provider view: recreate it and reload, without crashing Cue.
- If the network is down or the load fails, enter full-page fallback mode so the user sees the error rather than a broken pill, and retry the load on the next Alt+C.
- The background view keeps one live page for the whole session. Measure and report its memory and CPU cost while idle in the background. Do not add keep-alive tricks or timers beyond what is needed.

## Milestones

Do them in order. Do not start the next until the current one is verified.

**M0. Baseline and removal plan.** Read the v2 and v3 code, run its tests and the app, record what works. List what you will remove (bar view, omnibox parsing, generic browsing shortcuts) before changing anything.

**M1. Provider module and background view.** Provider definition, settings file (corrupt and missing cases tested), hidden background view loaded at startup with a persistent partition, v3 bar view removed, state function updated with tests. Verify: Gemini loads in the background, no visible window until Alt+C, app starts with no console errors.

**M2. Prompt-area-only layout.** Inspect the live page and write `gemini.css`: only the prompt area visible, pinned at the top, conversation below and scrolling independently, correct at 440 px wide. Verify against the reference screenshot, then with long answers, code blocks and streaming. Record every selector and the observed Gemini state in the file header.

**M3. Sign-in, health check, fallback.** Persistent login test across a full quit and relaunch. Sign-in test result reported honestly. Boolean health check, full-page fallback when it returns false (signed out, layout changed, network error). Verify by simulating each case.

**M4. Submit detection and expand.** Detect submit from input events only, expand downward, collapse on Esc, conversation persists in the background, new chat works. Verify exact final sizes, no sliver or flash of the conversation area when collapsed, and behavior near every screen edge and corner.

**M5. Interaction.** Engage with Ctrl, type, attach a file with the native dialog, submit, read a streamed answer, scroll results, open a link inside an answer (must open in the default browser), Esc, Alt+C from every state. Verify 30+ rapid Alt+C and Esc presses leave state consistent with no stray timers.

**M6. Resilience.** Kill the provider view's renderer, go offline, and confirm recovery. Measure idle background memory and CPU, CPU while following and while answering.

**M7. Final audit.** README (including the restyling disclaimer and the non-affiliation statement), checklist below.

## Testing Discipline

- After each milestone, run the app and exercise the behavior yourself. Never claim something works because the code looks right.
- Automated tests only where they add value (the mode function, settings read and write, the navigation allowlist check, `computePosition`). No padding.
- If a check cannot be performed in your environment (no Google account, no second monitor, no mixed-DPI setup), say so and give exact manual steps. Never mark an unrun check as passed.
- State the Windows build number, Electron version, and the date and visible Gemini UI state you tested against.
- Fix root causes. Do not suppress errors or loosen security settings.

## Progress Reporting

After each milestone post a short note: what was done, what was verified and how, what failed or was skipped, and any deviation from this brief. Facts only.

## Final Deliverable

- Working source, one logical commit per milestone, imperative commit messages.
- A checklist, each item marked Passed / Failed / Not verifiable here, with evidence: Alt+C shows only the provider's prompt area; it matches the reference; the provider loads in the background and Alt+C is instant; the prompt area is fixed at the top; responses appear below it and scroll independently; submitting expands the window; Esc collapses it; the conversation persists across collapse and hide; new chat works; native input, file attach and send work; login persists across restarts; the full-page fallback works when the layout check fails; links in answers open in the default browser; permissions denied; downloads blocked; no keystrokes or clicks are automated; no page content is read; no size drift; the v2 behaviors still pass.
- An open-issues list: the Google sign-in outcome, selector fragility and how likely it is to break, submit detection by mouse click, the microphone limitation, blocked downloads, empty-submit expansion, tint versus the provider's bar, focus return after collapse, Ctrl and Alt conflicts, and anything else you found.
- No claims of completeness beyond what you verified.
