# Workspace conflict protection

Each tab remembers the exact saved workspace text it restored or last successfully wrote. Every autosave compares the current stored text with that baseline before writing, then verifies the write by reading it back. Changes from another tab also trigger a storage-event check, including workspace removal and storage clear. Unrelated library/layout/device changes are ignored.

A conflict pauses autosave while preserving this tab's title, exact draft, last-good document, queued visual edits and playback. Editing and exporting remain available. No external code is opened or evaluated automatically.

The conflict panel provides:

- A validated saved-project name and bounded draft preview (first 2,000 characters), or an explanation that saved data was removed or damaged.
- Download this tab's complete project JSON, including invalid draft and last-good document; existing plain-code export remains available if JSON limits are exceeded.
- Download other saved data exactly as stored, including damaged JSON.
- Refresh saved version to review the current stored data.
- Open reviewed saved version: validate and recheck its saved text, replace the editor through the existing stopped, undoable project-load transaction, then resume autosave. Valid project files may contain an unfinished draft. Undo restores the previous source and identity anchor; the project title remains separate from source history.
- Replace saved version with this tab: recheck the reviewed saved text, explicitly accept it as the baseline, and write this tab's project. Playback stays as it is. This intentionally replaces the other saved data; download it first if it is needed.

Both decisions reject an intervening saved-text change before accepting the baseline. A rejected decision exposes the newer data for review and requires another explicit action. Damaged or removed data cannot be opened; it can be deliberately replaced. No project merge occurs. Library copies are independent and are not modified by conflict resolution. Normal imports/template loads while paused can still replace this tab's editor, but cannot bypass the autosave guard.

Audio startup's Save workspace and reload uses the same guarded store. A detected conflict cancels reload; paused recovery cannot be bypassed by this route or the generic Resume autosave control. Corrupt initial recovery data retains its existing download/resume flow, with the same guard against later external changes. Failed initial storage access pauses autosave until an explicit successful resume.

## Limits

This is best-effort compare-before-write/readback protection. Browser localStorage has no atomic compare-and-swap or cross-tab transaction: an external write between the comparison and write can still be overwritten, and later writes or browser eviction can replace data after verification. Storage quota/read failures remain visible; editing and exports stay available. A failed verification can leave an unconfirmed write in storage. No rollback is attempted because it could overwrite another tab's work. Browser storage is per origin; different ports/domains do not share workspaces. Undo history and pending visual intentions are not saved across reloads.

## Verification

- Type checking, static build and all 242 unit/invariant tests pass. Six store tests cover verified baseline advancement, event-independent stale writes, deleted/damaged data, stale acceptance, quota/read failures and replacement during write verification.
- All 74 Chromium browser tests pass, including five new scenarios: real two-tab preservation and stopped/undoable loading; stale replacement without storage events; deletion/corruption/downloads and keyboard/mobile controls; guarded audio reload; and loading an invalid external draft without runtime initialization while preserving its last-good model.
- Lighthouse accessibility remains 100/100 for starter, populated-modifier and populated-arrangement screens. These standard audits do not trigger the conflict panel; keyboard/layout behavior there has separate browser coverage and manual desktop/390-pixel inspection.
- Human listening, v1 release and physical MIDI acceptance gates remain unreported.
