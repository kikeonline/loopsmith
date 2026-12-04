// Exercise the exact browser bundle in Node without creating audio.
import assert from 'node:assert/strict';
globalThis.window = new EventTarget();
globalThis.document = new EventTarget();
const api = await import('../node_modules/@strudel/web/dist/index.mjs');
const { installPianoShortcut, PIANO_MANIFEST, PIANO_BASE } = await import('../src/lib/runtime-compat.mjs');
assert.equal(typeof api.Pattern.prototype.piano,'undefined');
installPianoShortcut(api);
const pianoHelper=api.Pattern.prototype.piano;
installPianoShortcut(api);
assert.equal(api.Pattern.prototype.piano,pianoHelper);
await api.evalScope(api);
let lastError;
const repl = api.repl({
  defaultOutput: () => {}, getTime: () => 0,
  transpiler: api.transpiler,
  onEvalError: (error) => { lastError = error; }
});
const query = (p, from = 0, to = 1) => p.queryArc(from, to).map(h => h.value.s);
const evaluate = async (code) => {
  lastError = undefined;
  const pattern = await repl.evaluate(code, false);
  assert.equal(lastError, undefined, `evaluation failed: ${code}`);
  return pattern;
};

assert.deepEqual(query(await evaluate('s("bd sd cp hh")')), ['bd', 'sd', 'cp', 'hh']);
assert.deepEqual(query(await evaluate('drums: s("bd"); hats: s("hh")')), ['bd', 'hh']);
assert.deepEqual(query(await evaluate('$: s("bd"); $: s("hh")')), ['bd', 'hh']);
assert.deepEqual(query(await evaluate('_drums: s("bd"); hats: s("hh")')), ['hh']);
assert.deepEqual(query(await evaluate('drums_: s("bd"); hats: s("hh")')), ['hh']);
assert.deepEqual(query(await evaluate('drums: s("bd"); Shats: s("hh")')), ['hh']);
assert.deepEqual(query(await evaluate('Sdrums: s("bd"); Shats: s("hh"); bass: s("sine")')), ['bd', 'hh']);
assert.deepEqual(query(await evaluate('_Sdrums: s("bd"); hats: s("hh")')), ['hh']);
await evaluate('setcps(0.75); s("bd")');
assert.equal(repl.scheduler.cps, 0.75);
await evaluate('setcpm(30); s("bd")');
assert.equal(repl.scheduler.cps, 0.5);
const good = await evaluate('s("bd sd")');
const goodCode = repl.state.activeCode;
await repl.evaluate('s(', false);
assert.ok(lastError);
assert.equal(repl.state.pattern, good);
assert.equal(repl.state.activeCode, goodCode);
await repl.evaluate('s("hh").missingMethod()', false);
assert.ok(lastError);
assert.equal(repl.state.pattern, good);
assert.deepEqual(query(await evaluate('s("cp")')), ['cp']);
assert.equal(repl.scheduler.pattern, repl.state.pattern);

const controls = { gain: 0.5, pan: 0.25, lpf: 800, hpf: 200, room: 0.3, delay: 0.2, delaytime: 0.125, delayfeedback: 0.3, attack: 0.01, release: 0.2, speed: 0.8 };
for (const [name, value] of Object.entries(controls)) {
  const pattern = await evaluate(`s("bd").${name}(${value})`);
  assert.equal(pattern.queryArc(0, 1)[0].value[({ lpf: 'cutoff', hpf: 'hcutoff' })[name] || name], value, name);
}
for (const name of ['fast', 'slow', 'rev', 'every', 'scale', 'note', 'n', 'onTrigger']) {
  assert.equal(typeof api.Pattern.prototype[name], 'function', name);
}
const arranged = await evaluate('arrange([2, s("bd")], [1, s("hh")])');
assert.deepEqual(query(arranged, 0, 3), ['bd', 'bd', 'hh']);
assert.deepEqual(query(arranged, 3, 6), ['bd', 'bd', 'hh']);
const alternating = await evaluate('s("<bd hh>")');
assert.deepEqual(query(alternating, 0, 2), ['bd', 'hh']);
const located = await evaluate('s("bd sd")');
assert.ok(repl.state.miniLocations.length >= 2);
assert.ok(located.queryArc(0, 1)[0].context.locations.length);
assert.equal(typeof api.soundMap.get, 'function');
assert.equal(typeof api.samples, 'function');
assert.equal(typeof api.superdough, 'function');
assert.equal(typeof api.getSampleBuffer, 'function');
const song = await evaluate('drums:s("bd ~ bd ~"); hats:s("hh hh hh hh"); bass:note("c3 ~ eb3 ~").s("sawtooth"); lead:n("0 5 2 ~").scale("D:dorian").s("sine");');
const events = song.queryArc(0, 1).map(h => h.value);
assert.equal(events.filter(h => h.s === 'bd').length, 2);
assert.equal(events.filter(h => h.s === 'hh').length, 4);
assert.deepEqual(events.filter(h => h.s === 'sawtooth').map(h => h.note), ['c3', 'eb3']);
assert.deepEqual(events.filter(h => h.s === 'sine').map(h => h.note), ['D3', 'B3', 'F3']);
console.log('PASS: sources, labels, mute, solo, tempo, error recovery, controls, arrangement, locations, registry APIs');

// Optional caller-supplied template programs are queried without audio or network.
if (process.argv[2]) {
  const templates = JSON.parse(process.argv[2]);
  for (const { id, code } of templates) {
    const pattern = await evaluate(code);
    assert.ok(pattern.queryArc(0, 2).length > 0, `${id}: template must emit events`);
  }
  console.log(`PASS: ${templates.length} exported starter templates evaluate in the pinned Strudel bundle`);
}

// Modifier timing/order probes use the exact installed web bundle and eight cycles.
const onsets = (pattern, cycle) => pattern.queryArc(cycle, cycle + 1).filter(h => h.hasOnset()).sort((a, b) => Number(a.whole.begin) - Number(b.whole.begin)).map(h => h.value.s);
const baseSounds = ['bd', 'sd', 'cp', 'hh'];
const fastPattern = await evaluate('s("bd sd cp hh").fast(2)');
const slowPattern = await evaluate('s("bd sd cp hh").slow(2)');
const reversePattern = await evaluate('s("bd sd cp hh").rev()');
const everyReverse = await evaluate('s("bd sd cp hh").every(3, p => p.rev())');
const everyFast = await evaluate('s("bd sd cp hh").every(3, p => p.fast(2))');
const everySlow = await evaluate('s("bd sd cp hh").every(3, p => p.slow(2))');
for (let cycle = 0; cycle < 8; cycle++) {
  assert.deepEqual(onsets(fastPattern, cycle), [...baseSounds, ...baseSounds]);
  const timed = fastPattern.queryArc(cycle, cycle + 1).filter(h => h.hasOnset()).sort((a, b) => Number(a.whole.begin) - Number(b.whole.begin));
  assert.deepEqual(timed.map(h => Number(h.whole.begin)), Array.from({ length: 8 }, (_, i) => cycle + i / 8));
  assert.ok(timed.every(h => Number(h.whole.end.sub(h.whole.begin)) === 1 / 8));
  assert.deepEqual(onsets(slowPattern, cycle), cycle % 2 === 0 ? ['bd', 'sd'] : ['cp', 'hh']);
  assert.deepEqual(onsets(reversePattern, cycle), [...baseSounds].reverse());
  assert.deepEqual(onsets(everyReverse, cycle), cycle % 3 === 0 ? [...baseSounds].reverse() : baseSounds);
  assert.deepEqual(onsets(everyFast, cycle), cycle % 3 === 0 ? [...baseSounds, ...baseSounds] : baseSounds);
  assert.deepEqual(onsets(everySlow, cycle), cycle % 3 === 0 ? cycle % 2 === 0 ? ['bd', 'sd'] : ['cp', 'hh'] : baseSounds);
}
const slowThenReverse = await evaluate('s("bd sd cp hh").slow(2).rev()');
const reverseThenSlow = await evaluate('s("bd sd cp hh").rev().slow(2)');
assert.notDeepEqual(onsets(slowThenReverse, 0), onsets(reverseThenSlow, 0));
console.log('PASS: fast/slow/rev/every timing, first-cycle behavior, and noncommuting call order');

// Native arrange advances each section by its own duration on every repeat.
const phaseArrangement = await evaluate('arrange([1,s("<bd hh>")],[2,s("<cp sd>")])');
assert.deepEqual(Array.from({length:9},(_,cycle) => onsets(phaseArrangement,cycle)), [['bd'],['cp'],['sd'],['hh'],['cp'],['sd'],['bd'],['cp'],['sd']]);
const longFirst = await evaluate('arrange([2,s("<bd hh>")],[1,s("<cp sd>")])');
assert.deepEqual(Array.from({length:9},(_,cycle) => onsets(longFirst,cycle)), [['bd'],['hh'],['cp'],['bd'],['hh'],['sd'],['bd'],['hh'],['cp']]);
const innerTiming = await evaluate('arrange([1,s("bd sd").slow(2)],[2,s("cp hh").fast(2)])');
assert.deepEqual(Array.from({length:6},(_,cycle) => onsets(innerTiming,cycle)), [['bd'],['cp','hh','cp','hh'],['cp','hh','cp','hh'],['sd'],['cp','hh','cp','hh'],['cp','hh','cp','hh']]);
const restArrangement = await evaluate('arrange([1,s("bd")],[2,s("~")]).gain(0.25)');
assert.deepEqual(Array.from({length:6},(_,cycle) => onsets(restArrangement,cycle)), [['bd'],[],[],['bd'],[],[]]);
assert.equal(restArrangement.queryArc(0,1)[0].value.gain,0.25);
console.log('PASS: arrangement section boundaries, advancing alternation phase, inner modifiers, rests, and shared effects');

// Observe the actual scheduler default-output boundary; custom dominant callbacks bypass it.
for (const name of ['valueToMidi','webaudioOutput','getSuperdoughAudioController','getTrigger']) assert.equal(typeof api[name],'function',name);
assert.equal(api.valueToMidi({note:'c3'}),48);
assert.equal(api.valueToMidi({note:0}),0);
assert.equal(api.valueToMidi({freq:440}),69);
assert.throws(() => api.valueToMidi({s:'bd',n:2}));
const outputProgram = await evaluate('arrange([1,n("0 2").scale("C:minor").s("sine")],[1,note("<c4 eb4>").s("triangle")]).fast(2)');
const scheduled = [];
const trigger = api.getTrigger({getTime:() => 10,defaultOutput:(hap,deadline,duration,cps,time) => { hap.ensureObjectValue(); scheduled.push({note:api.valueToMidi(hap.value),deadline,duration,cps,time}); }});
const outputHaps = outputProgram.queryArc(0,2).filter(hap => hap.hasOnset()).sort((a,b) => Number(a.whole.begin)-Number(b.whole.begin));
for (const hap of outputHaps) await trigger(hap,0.1,Number(hap.duration)/0.5,0.5,10+Number(hap.whole.begin)/0.5);
assert.deepEqual(scheduled.map(event => event.note),[48,51,60,48,51,63]);
assert.ok(scheduled.every(event => event.deadline===0.1 && event.duration>0 && Number.isFinite(event.time)));
const observedCount = scheduled.length;
let customCalls = 0;
const customHap = (await evaluate('note("c3").s("sine")')).queryArc(0,1)[0];
customHap.context.onTrigger = () => customCalls++;
customHap.context.dominantTrigger = true;
await trigger(customHap,0.1,2,0.5,12);
assert.equal(customCalls,1); assert.equal(scheduled.length,observedCount);
console.log('PASS: resolved MIDI pitches, scaled/arranged/modified output events, scheduler timestamps, and custom-output bypass');

// Native share links are percent-encoded UTF-8 Base64 fragments, without compression.
for (const code of ['s("bd")','// café 🌊\r\ndrums: arrange([2,s("bd ~")],[1,note("c3").s("sine")]);\r\n']) {
  const expected = encodeURIComponent(Buffer.from(code,'utf8').toString('base64'));
  assert.equal(api.code2hash(code),expected);
  assert.equal(api.hash2code(expected),code);
}
assert.equal(api.code2hash('s("bd")'),'cygiYmQiKQ%3D%3D');
console.log('PASS: native Strudel share-link encoding and UTF-8/mixed-newline decoding');

// Default-output source locations retain original bytes through timing transforms.
for (const code of ['// 🌊\r\ndrums:s("bd sd").rev().fast(2)','drums:arrange([1,s("bd sd")],[2,s("cp hh")]).every(2,p=>p.rev())']) {
  const pattern = await evaluate(code);
  assert.equal(repl.state.activeCode,code);
  const haps = pattern.queryArc(0,3).filter(hap => hap.hasOnset());
  assert.ok(haps.length>0);
  for (const hap of haps) assert.ok(hap.context.locations.some(location => code.slice(location.start,location.end)===hap.value.s));
}
const escapedCode = 's("b\\u0064 sd")';
const escapedHap = (await evaluate(escapedCode)).queryArc(0,1).find(hap => hap.value.s==='bd');
assert.ok(escapedHap.context.locations.some(location => escapedCode.slice(location.start,location.end)!=='bd'));
console.log('PASS: source-version and event-location contracts for Unicode/CRLF, modifiers/arrangements, and escaped-string exclusion');

const piano=(await evaluate('note("c4").piano()')).queryArc(0,1)[0].value;
assert.equal(piano.s,'piano');assert.equal(piano.clip,1);assert.equal(piano.release,.1);
const clippedPiano=(await evaluate('note("c4").clip(.25).pan(.2).piano()')).queryArc(0,1)[0].value;
assert.equal(clippedPiano.clip,.25);assert.equal(clippedPiano.pan,piano.pan*.2);
const echoedPiano=await evaluate('n("0 2 4").echoWith(2,1/8,(p,i)=>p.add(n(i*7)).gain(1/(i+1)).clip(1/(i+1))).mul(gain(.6)).stack(n("5")).scale("C:major").slow(2).piano()');
const pianoEvents=echoedPiano.queryArc(0,2);assert.ok(pianoEvents.length>4);assert.ok(pianoEvents.every(hap=>hap.value.s==='piano'));assert.ok(pianoEvents.some(hap=>hap.value.clip<1));
console.log('PASS: website piano shortcut, preserved clip/pan and echoed/scaled/stacked imported pattern');
const originalFetch=globalThis.fetch;
try {
  globalThis.fetch=async url=>{assert.equal(url,PIANO_MANIFEST);return new Response(JSON.stringify({_base:'https://unused.example/',piano:{C4:'C4v8.mp3'}}));};
  await api.samples(PIANO_MANIFEST,PIANO_BASE);
  assert.equal(api.soundMap.get().piano.data.samples.C4[0],PIANO_BASE+'C4v8.mp3');
}finally{globalThis.fetch=originalFetch;}
console.log('PASS: piano manifest registration and explicit sample base through the pinned sampler');
// An order-sensitive rail experiment: reverse/slow alone commute and are not evidence of order effects.
const fastThenEvery = query(await evaluate('s("bd ~ cp hh").fast(2).every(3,p=>p.rev())'),0,3);
const everyThenFast = query(await evaluate('s("bd ~ cp hh").every(3,p=>p.rev()).fast(2)'),0,3);
assert.notDeepEqual(fastThenEvery,everyThenFast);
console.log('PASS: asymmetric Fast/Every workbench fixture changes event order when reordered');
