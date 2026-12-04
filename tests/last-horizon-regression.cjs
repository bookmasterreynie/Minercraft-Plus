const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

class FakeClassList {
  constructor() { this.values = new Set(); }
  add(v) { this.values.add(v); }
  remove(v) { this.values.delete(v); }
  toggle(v, force) { if (force === undefined ? !this.values.has(v) : force) this.values.add(v); else this.values.delete(v); }
}
class FakeElement {
  constructor(tag) {
    this.tagName = tag.toUpperCase(); this.children = []; this.style = { setProperty() {} };
    this.classList = new FakeClassList(); this.listeners = {}; this.attributes = {};
    this.hidden = false; this.scrollTop = 0; this.scrollHeight = 4200; this.clientHeight = 720;
    this.textContent = ''; this.className = ''; this.parentNode = null;
  }
  appendChild(el) { this.children.push(el); el.parentNode = this; return el; }
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  setAttribute(name, value) { this.attributes[name] = value; }
  focus() { this.focused = true; }
}

const raf = [];
const body = new FakeElement('body');
const document = {
  body,
  createElement: tag => new FakeElement(tag),
  addEventListener() {},
  exitPointerLock() { this.pointerLockExited = true; }
};
const world = { endBoss: { defeated: false, hp: 200 } };
let gameState = 'playing';
let saves = 0;
let originalDefeats = 0;
let locks = 0;
let context;
context = {
  document,
  window: { innerHeight: 720 },
  world,
  gameState,
  requestAnimationFrame(fn) { raf.push(fn); return raf.length; },
  cancelAnimationFrame() {},
  setState(state) { context.gameState = state; gameState = state; if (typeof context.onStateChange === 'function') context.onStateChange(state); },
  onStateChange() {},
  onBossDefeated() { originalDefeats++; context.world.endBoss = { defeated: true, hp: 0 }; if (typeof context.showLastHorizon === 'function') context.showLastHorizon(); },
  saveWorld() { saves++; return true; },
  requestLock() { locks++; },
  sfx: { hold() {} },
  console
};
vm.createContext(context);
const source = fs.readFileSync('js/14-last-horizon.js', 'utf8');
const bossSource = fs.readFileSync('js/06-simulation-entities.js', 'utf8');
assert.match(bossSource, /saveWorld\(\);if\(typeof showLastHorizon==='function'\)showLastHorizon\(\);/, 'Starwing defeat calls the ending sequence');
vm.runInContext(source, context, { filename: 'js/14-last-horizon.js' });

const paragraphs = vm.runInContext('LAST_HORIZON_PARAGRAPHS', context);
assert.equal(paragraphs.length, 50, 'all poem paragraphs are present');
assert.equal(paragraphs[0], 'And so you have arrived.');
assert.equal(paragraphs.at(-1), 'It always was.');
assert.ok(paragraphs.includes('Tell me, traveler, when you looked upon the stars, did you ever wonder why there was something rather than nothing?'));

context.onBossDefeated({});
assert.equal(originalDefeats, 1, 'original Starwing reward/portal handler still runs');
assert.equal(typeof context.showLastHorizon, 'function', 'ending controller is available to the Starwing defeat handler');
assert.equal(context.world.endBoss.poemStarted, true, 'poem progress is persisted as started');
assert.equal(context.world.endBoss.poemShown, undefined, 'poem is not marked seen before the player finishes');
assert.equal(context.gameState, 'last_horizon', 'game enters the dedicated frozen ending state');
assert.equal(body.children.length, 1, 'one full-screen ending overlay is created');
assert.equal(body.children[0].hidden, false, 'ending overlay is visible');
assert.ok(saves >= 1, 'poem-in-progress state is saved');

context.closeLastHorizon();
assert.equal(context.world.endBoss.poemStarted, false);
assert.equal(context.world.endBoss.poemShown, true, 'leaving the poem marks it as seen');
assert.equal(context.gameState, 'playing', 'return action restores gameplay');
assert.equal(locks, 1, 'return action requests pointer lock from its click gesture');

// A save reloaded partway through the scroll should reopen when play resumes.
context.world.endBoss.poemStarted = true;
context.world.endBoss.poemShown = false;
context.onStateChange('playing');
assert.equal(raf.length, 2, 'reload-resume path schedules the poem after play starts');
raf.at(-1)();
assert.equal(context.gameState, 'last_horizon', 'a reloaded in-progress poem resumes automatically');
assert.equal(body.children[0].hidden, false, 'resumed poem overlay becomes visible again');
context.closeLastHorizon();
context.world.endBoss = { defeated: true, hp: 0 }; // a pre-v31 save with no poem flags
context.onStateChange('playing');
raf.at(-1)();
assert.equal(context.gameState, 'last_horizon', 'already-defeated legacy saves receive the new ending');
console.log('PASS: Starwing defeat launches the complete Last Horizon poem, preserves progress, resumes after reload, and returns to gameplay cleanly.');
