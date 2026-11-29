# Audio startup recovery

Audio initialization failures now say “Couldn’t start audio” and offer explicit recovery. Evaluation failures continue to say “Couldn’t play that edit”; the last successfully playing loop remains available. Typing after failed initialization does not silently retry audio: Play or Retry audio startup evaluates the latest valid draft after another explicit gesture. Stop invalidates a pending startup attempt, including its eventual error.

Save workspace and reload validates, writes and reads back the complete current project before reloading: title, exact draft (including syntax errors), last-good source and model. Reload returns stopped. Undo history is not persisted. Existing library entries are not modified by this action. A failed write, verification read or mismatched readback cancels reload and leaves the editor available. A paused autosave blocks this action to preserve retained recovery data. Download current project JSON provides an independent copy; existing plain-code export remains available if project limits prevent JSON export.

Readback is a best-effort browser-storage check, not an atomic cross-tab lock or a disk durability guarantee. A later write in another tab or browser eviction can still replace data. Reload does not repair a stopped server or unavailable network.

The Vite development server pre-bundles the lazily imported Strudel runtime before first playback. Optimizer caches are separated by mode so development and browser-test servers do not replace each other's cached dependencies. Existing stale module URLs can require reload after the server restarts. Runtime initialization also supplies the website-only piano helper and its bank; see [piano compatibility](piano-compatibility.md). External manifests and sample recordings still require network access.

## Verification

- All 236 unit/invariant tests and 69 Chromium browser tests pass, along with type checking and the static build.
- Startup retry uses the latest source; typing does not initialize audio; cancelled startup errors are ignored; evaluation failures keep existing behavior.
- Storage tests cover exact invalid-draft preservation without execution, validation before writing, quota/read failures, paused recovery and concurrent readback replacement.
- Browser tests cover reload with an invalid draft, title/model preservation, stopped transport, a failed save with intact JSON download, retained corrupt recovery data and 390/1280-pixel layouts.
- Lighthouse accessibility is 100/100 for the main, modifier and arrangement screens. Manual browser inspection checked the startup panel at desktop/mobile sizes; automated browser coverage verifies saved reload returns stopped with zero runtime initializations.
- Native piano compatibility includes pinned-runtime probes and real-runtime browser output verification. Human listening and physical MIDI acceptance gates remain unreported.
