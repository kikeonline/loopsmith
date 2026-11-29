# Strudel website piano compatibility

The reported share-link pattern failed with `.piano is not a function`. Its source imported correctly; `@strudel/web@1.3.0` does not provide the `.piano()` method installed by the Strudel website's prebake script. Loopsmith also lacked the website's default piano sample bank.

`src/lib/runtime-compat.mjs` installs the missing shortcut at the runtime boundary, preserving an existing function if present. It follows the final piano definition in the current [official prebake bundle](https://strudel.cc/_astro/prebake.BzWNP6w7.js), inspected on 2026-11-28:

- Retain existing event clip values, defaulting to 1.
- Select the `piano` sound and set release to 0.1 seconds.
- Apply the website's pitch-dependent pan calculation using resolved MIDI pitch and C8 (108), including its existing-pan multiplication behavior.

The helper runs only when audio is explicitly initialized; importing a URL does not initialize audio or evaluate it. Runtime prebake awaits the Dirt manifest and the [official piano manifest](https://strudel.b-cdn.net/piano.json) with explicit `https://strudel.b-cdn.net/piano/` recording base. This matches the website's bank selection. Metadata and recordings stay external; no samples are bundled or relicensed. Manifest failures are surfaced through existing initialization errors, and source/downloads remain available. Other website-only extensions and sample banks are not implied supported.

The fix changes runtime initialization only. It does not rewrite `.piano()` to other source, regenerate imported projects, relax URL validation or change the pinned Strudel dependency. Reload an already initialized Loopsmith tab before replaying the imported project.

## Verification

- Pinned-bundle probes install the actual helper, check idempotence, default clip/release, preservation of explicit clip/pan and an original echo/stack/scale/slow synthetic pattern using `.piano()`.
- Runtime initialization tests verify both manifest calls and that loading remains lazy until runtime creation.
- Type checking, all 236 unit/invariant tests and the static build pass.
- In an isolated real-runtime browser origin, the exact reported share URL imported without source edits, evaluated successfully, loaded piano recordings and produced nonzero audio output (nonzero analyser output observed), with no displayed playback error. Playback was subsequently stopped. The user's working origin was left untouched. This is browser output verification, not a human listening report.

The user-supplied composition and its CC BY-NC-SA attribution were used only for local verification; the regression probe uses a separate original test pattern.
