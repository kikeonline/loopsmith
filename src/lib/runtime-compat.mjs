/** @typedef {Record<string, unknown>} PianoValue */
/** @typedef {{fmap:(fn:(value:PianoValue)=>PianoValue)=>PianoPattern;s:(name:string)=>PianoPattern;release:(value:number)=>PianoPattern}} PianoPattern */

export const PIANO_MANIFEST = 'https://strudel.b-cdn.net/piano.json';
export const PIANO_BASE = 'https://strudel.b-cdn.net/piano/';

/**
 * Website-only shortcut missing from @strudel/web@1.3.0. Matches the upstream
 * REPL prebake: preserve clip, select piano, release, and pitch-dependent pan.
 * @param {{Pattern:{prototype:PianoPattern & {piano?:()=>PianoPattern}};valueToMidi:(value:PianoValue)=>number}} api
 */
export function installPianoShortcut(api) {
  if (typeof api.Pattern.prototype.piano === 'function') return;
  /** @this {PianoPattern} */
  api.Pattern.prototype.piano = function () {
    return this.fmap(value => ({...value,clip:value.clip ?? 1})).s('piano').release(0.1).fmap(value => {
      const position = Math.min(Math.round(api.valueToMidi(value)) / 108, 1) * 0.5 + 0.25;
      return {...value,pan:Number(value.pan || 1) * position};
    });
  };
}
