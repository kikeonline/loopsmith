# Manual acceptance: listening and physical MIDI

The software milestones and original stretch features are implemented. The unchecked items in [M2 #13](https://github.com/kikeonline/loopsmith/issues/13), [M3 #18](https://github.com/kikeonline/loopsmith/issues/18), [v1 #22](https://github.com/kikeonline/loopsmith/issues/22), and [MIDI #27](https://github.com/kikeonline/loopsmith/issues/27) need a person or a physical device. A green automated test or a scope trace does not count as listening. A test message sent by the browser does not prove the device played it.

Use a fresh browser profile or export your workspace first. Run `npm ci` and `npm run dev`, then open <http://127.0.0.1:5173/> in a browser that supports Web MIDI (for the hardware checks). Use a network connection for the sample bank and start with the device volume low. Record the exact revision tested.

## Physical MIDI: verify the device before playing a loop

1. Connect a physical synth or MIDI interface and a receiving instrument. Set the receiver to channel **3** and use an audible patch that stops when a note is released. If available, put a MIDI monitor on the receiving side to inspect bytes and timestamps. In **Runtime output → MIDI note mirror**, choose **Connect MIDI**, select the output, set channel **3** and velocity **88**, then **Enable MIDI mirror**.
2. Leave the loop stopped and click **Test MIDI output**. Expect two C4 attacks and one longer E4, then silence (allow for the patch's release). The test uses the same port, channel, velocity, scheduler and retrigger logic as live mirroring. With the monitor, check the following sequence. Times are relative to the first note-on, not to the click. Browser and hardware jitter are expected; report observed timing rather than treating these values as a tolerance requirement.

   | Target time | Expected message (decimal bytes on channel 3) |
   | --- | --- |
   | 0 ms | Note On C4 (60), velocity 88 (`146, 60, 88`) |
   | 300 ms | Note Off C4, then Note On C4 (`130, 60, 0` then `146, 60, 88`) |
   | 600 ms | Note Off C4 (`130, 60, 0`); no stale off at 500 ms |
   | 800 ms | Note On E4 (64), velocity 88 (`146, 64, 88`) |
   | 2800 ms | Note Off E4 (`130, 64, 0`) |

3. Repeat the test, click **MIDI panic** during the held E4, and check immediate release and no further test notes. Mirroring should remain enabled. Repeat while hiding the page (switch browser tabs), then while changing the output selection; notes should release and mirroring should turn off. Re-enable it explicitly to continue.
4. With the test stopped and mirroring enabled, play a pitched loop in Loopsmith (for example, `setcps(0.5);` on one line, then `$: note("c4").s("sine")` on the next). Check that the loop reaches the device and **Stop** releases the active note with no later note-on. Also try a drum-only loop; it must not send pitched MIDI.
5. Test disconnect during a held note. Confirm that Loopsmith reports the disconnect and that reconnecting does not resume output automatically. A cable removed mid-note may prevent the receiver from getting Note Off at all. Keep the receiver's local panic/all-notes-off control handy and report any stuck note or manual reset; don't mark physical release as passed just because the panel disabled mirroring.

The test does not initialize browser audio, send SysEx, modify the project, or persist a result. The app reports when it has sent the sequence; only the receiving setup can confirm receipt. A virtual loopback or a mocked device can diagnose routing but does not close physical-device acceptance.

## Human listening: M2, M3 and v1

- **M2 live edits** ([details](m2-live-editor.md)): Load Basic beat and start playback. Toggle a rest on and off, checking that both changes become audible without stopping the loop. Edit the code, introduce a syntax error and verify that the previous rhythm continues, then fix it and listen for recovery. Try undo/redo across code and grid edits. Stop and allow any tails to finish.
- **M3 composition** ([details](m3-composition.md)): Build two drum tracks, a pitched melody, and a scale-degree melody in the UI and listen for all four. Change notes, scale, instrument and mixer settings while playing. Check mute/solo, sound preview isolation and Stop. Add a call such as `.jux(rev)` to a pitched track; edit a visual effect and verify that the call stays unchanged in source and its behavior still plays.
- **v1 release** ([details](m4-persistence.md)): Listen to all four templates and the UI-built composition. Export/import the composition as project JSON, reload with an invalid draft, confirm the app restores stopped, then fix the draft and listen again. Export Basic beat as plain code, paste it into <https://strudel.cc/>, and confirm it sounds as expected and stops. Only run source you trust.

## Report on the relevant issue

```text
Date / Loopsmith revision:
OS, browser and version:
Audio device, MIDI interface and receiver (if used):
Steps passed / failed / not run:
What you heard or observed (including pitch, gates and cleanup):
MIDI monitor timestamps/bytes or limitations, if applicable:
```

Use **not run** for missing equipment or incomplete steps. Keep those acceptance items open until the corresponding evidence is available.
