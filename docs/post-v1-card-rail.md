# Pattern Workbench: Card Rail experiment

The selected track now offers Try Pattern Workbench. It is an opt-in, reversible experiment: the classic view stays available and reload starts in classic mode. This implements a first source-backed rail slice, not a completed comparison of layouts or a decision to build a canvas. Beginner user tests and listening research remain unreported.

## Interaction and source contract

The first card holds the existing source grid or piano roll. Unsupported timing and raw expressions retain their existing code-only presentation. Following cards project every chained call in source order using its original source range: repeated modifiers remain separate, and custom calls, callbacks, expressions, effects, instruments and scales stay visible in place. Comments between calls remain in the editor and survive edits; the rail does not invent cards for trivia or unrelated top-level code.

Fast, Slow, Reverse and Every reuse the existing modifier controls, validated numeric fields and explicit replacement actions. Every's period and supported transform are inline, with custom callbacks retained until explicitly replaced. Earlier/Later buttons work with pointer and keyboard and cross one neighboring call through the same source-preserving edit operations as classic mode. Sound/effect controls remain available below the rail; this slice does not move each effect control onto its corresponding card.

Show in code selects the exact call range. Show source in code selects the original source literal, or the whole expression for raw sources. It reveals a hidden code pane and focuses the editor after the pane becomes visible. Selecting code highlights intersecting cards in the currently selected track without changing focus, selecting another track or evaluating code. Selection-only transactions do not enter Undo history. Links recheck the complete source version before dispatching a selection.

An invalid or not-yet-parsed draft keeps the last valid parsed rail, labels it and disables code links. Visual edits still use EditorSync's existing debounce, semantic queue and fresh-range/reference reconciliation. Original code remains authoritative; switching views does not generate source, initialize audio or change the project schema. Normal edits share Undo and live playback with classic mode. Export/reload preserve source and project identity; the rail preference itself is temporary UI state.

Arrangements retain their existing section editor and do not flatten into a one-source rail. There is no free wiring, drag-only operation, Patch Board, intermediate-stage query or additional evaluation of user code to draw a preview. Connectors express call order rather than audio routing. The source grid remains the input pattern, not a simulation of transformed events; existing scheduled-event playheads remain available separately.

## Try an order-sensitive experiment

```js
drums: s("bd ~ cp hh").fast(2).every(3, p => p.rev());
```

Opt in, then move Fast later across Every, inspect the changed code and Undo. The pinned runtime probe verifies that these two orders yield different sound-event sequences over cycles 0–3. Every applies on cycle 0 and subsequent multiples of its period. Reverse and Slow alone commute in the simple source example, so swapping those is not evidence that all reorderings sound different. No human listening result is inferred from queried events.

## Verification and remaining research

Type checking, all 242 unit/invariant tests, the static build and all 79 Chromium browser tests pass. Five new browser scenarios cover exact mixed-ending/Unicode and custom-source preservation; source/call links and bidirectional selection without evaluation/history/focus interference; repeated/opaque calls, keyboard reorder and live shared Undo across views; invalid drafts and queued reference reconciliation; and melodic, raw and arranged sources. Exports, reload and desktop/390-pixel layouts are covered. Manual desktop/mobile inspection checked source, Every and code-only cards.

The three existing Lighthouse navigation audits remain 100/100 (starter, modifiers, arrangement). They start in classic mode; these are not accessibility scores for an expanded rail. Rail keyboard, focus and narrow-layout behavior has separate browser/manual coverage.

The next product gate is to compare the rail with alternative concepts using actual participants: time to first sound, unprompted experimentation, ability to explain the changed code and recovery with Undo. No participant results, spatial-layout advantage, default-view change, human v1 listening/release acceptance or physical MIDI verification is claimed.
