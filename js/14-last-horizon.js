"use strict";

/* =========================================================================
   24. THE LAST HORIZON — a one-time, contemplative Starwing ending.
   The poem is original player-provided text. The presentation borrows only
   the broad idea of a slow, quiet endgame text crawl: no copied game text.
   ========================================================================= */
const LAST_HORIZON_PARAGRAPHS = Object.freeze([
  'And so you have arrived.',
  'After all the roads that wound beneath your feet, all the mountains that stood between you and the morning, all the nights in which the stars seemed farther away than they had ever been before.',
  'You have arrived.',
  'Tell me, traveler. Did you find what you were looking for?',
  'Was it beyond the mountains? Beneath the waters? Hidden in the forgotten places where even the sunlight seemed reluctant to go?',
  'Or was it something you carried with you all along?',
  'Perhaps you thought the world was made of destinations. That every road existed to lead somewhere, every door to be opened, every question to be answered.',
  'But look behind you.',
  'There are places where the grass has grown over your footprints. There are fires that have long since become ash. There are shores upon which the waves have continued to break, though you are no longer there to see them.',
  'Did those places cease to matter when you left?',
  'Did the flowers become less beautiful because you did not stop to admire them?',
  'No, traveler.',
  'The world was not waiting for you to finish it.',
  'It was here before you came, and it will remain when your footsteps have faded. Rivers will find their way to the sea. The wind will wander through the trees. The stars will keep their ancient appointments with the night.',
  'And yet, something has changed.',
  'You were here.',
  'You saw things that no one else saw in quite the same way. You stood where no one else stood. You made choices, however small, that shaped the little corner of the world entrusted to you.',
  'And perhaps that is what it means to live.',
  'Not to conquer every horizon, nor to know every secret, nor to hold the whole of creation in your hands.',
  'But to witness it.',
  'To wonder at the things you cannot understand. To care for the things that cannot repay you. To find beauty in things that will not last.',
  'Tell me, traveler, when you looked upon the stars, did you ever wonder why there was something rather than nothing?',
  'Why the darkness was not empty? Why the silence was filled with distant worlds, each turning beneath the same heavens?',
  'Why there should be light at all?',
  'There are questions that the world cannot answer merely by being measured.',
  'And there are truths that do not become less true because we have yet to understand them.',
  'Perhaps the greatest discovery was never a place, nor a treasure, nor the end of some distant road.',
  'Perhaps it was the realization that the world is not made smaller by our understanding of it.',
  'It grows.',
  'And so do we.',
  'You have reached the end of this journey.',
  'But do not mistake an ending for an absence of purpose. The sun sets, and still the day was good. A book closes, and still its story remains. A life passes, and still the love it gave is not undone.',
  'There is something wonderful about a thing that does not last forever.',
  'It reminds us to look.',
  'To listen.',
  'To be grateful.',
  'And when at last you turn away from this place, when the last of the light falls behind the distant hills, remember this:',
  'You were never promised that the road would be easy.',
  'You were never promised that every question would have an answer.',
  'You were never promised that you would see the end of every thing you began.',
  'But you were given a world to explore.',
  'A mind with which to wonder.',
  'A heart with which to care.',
  'And a little time beneath the stars.',
  'What more could a journey ask?',
  'So go, traveler.',
  'Not because there is nothing left to find.',
  'But because there is still so much left to see.',
  'And somewhere, beyond the edge of everything you know, the horizon is waiting.',
  'It always was.'
]);

let lastHorizonUi = null;
let lastHorizonActive = false;
let lastHorizonPaused = false;
let lastHorizonFast = false;
let lastHorizonCompleted = false;
let lastHorizonRaf = 0;
let lastHorizonLastFrame = 0;
let lastHorizonElapsed = 0;
let lastHorizonScrollMax = 0;
const LAST_HORIZON_INTRO_SECONDS = 3.8;
const LAST_HORIZON_DURATION_SECONDS = 220;

function lastHorizonNode(tag, className, parent, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  if (parent) parent.appendChild(node);
  return node;
}

function buildLastHorizonUi() {
  if (lastHorizonUi) return lastHorizonUi;
  const root = lastHorizonNode('section', 'lh-overlay');
  root.id = 'lastHorizon';
  root.hidden = true;
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', 'The Last Horizon');

  lastHorizonNode('div', 'lh-stars', root);
  lastHorizonNode('div', 'lh-vignette', root);
  const top = lastHorizonNode('div', 'lh-topline', root, 'MINERCRAFT  ·  THE STARWING HAS FALLEN');
  top.setAttribute('aria-hidden', 'true');

  const viewport = lastHorizonNode('div', 'lh-viewport', root);
  const credits = lastHorizonNode('div', 'lh-credits', viewport);
  lastHorizonNode('h1', 'lh-title', credits, 'The Last Horizon');
  const rule = lastHorizonNode('div', 'lh-rule', credits);
  rule.setAttribute('aria-hidden', 'true');
  for (const paragraph of LAST_HORIZON_PARAGRAPHS) {
    const cls = /^(You were here\.|It grows\.|And so do we\.|It always was\.)$/.test(paragraph) ? 'lh-line lh-emphasis' : 'lh-line';
    lastHorizonNode('p', cls, credits, paragraph);
  }
  lastHorizonNode('div', 'lh-bottom-space', credits);

  const progress = lastHorizonNode('div', 'lh-progress', root);
  const progressFill = lastHorizonNode('div', 'lh-progress-fill', progress);
  const controls = lastHorizonNode('div', 'lh-controls', root);
  const hint = lastHorizonNode('div', 'lh-hint', controls, 'A quiet moment at the end of the world');
  const buttons = lastHorizonNode('div', 'lh-buttons', controls);
  const pause = lastHorizonNode('button', 'lh-button', buttons, 'Pause');
  pause.type = 'button';
  pause.addEventListener('click', toggleLastHorizonPause);
  const speed = lastHorizonNode('button', 'lh-button lh-button-subtle', buttons, '2× speed');
  speed.type = 'button';
  speed.addEventListener('click', toggleLastHorizonSpeed);
  const skip = lastHorizonNode('button', 'lh-button lh-button-subtle', buttons, 'Skip');
  skip.type = 'button';
  skip.addEventListener('click', completeLastHorizonScroll);
  const finish = lastHorizonNode('button', 'lh-button lh-return', controls, 'Return to your world');
  finish.type = 'button';
  finish.hidden = true;
  finish.addEventListener('click', closeLastHorizon);
  const finishNote = lastHorizonNode('div', 'lh-finish-note', controls, 'The journey continues.');
  finishNote.hidden = true;

  lastHorizonUi = { root, viewport, credits, progressFill, pause, speed, skip, finish, finishNote, hint };
  document.body.appendChild(root);
  return lastHorizonUi;
}

function showLastHorizon() {
  if (lastHorizonActive || !world?.endBoss?.defeated || world.endBoss.poemShown) return false;
  const ui = buildLastHorizonUi();
  lastHorizonActive = true;
  lastHorizonPaused = false;
  lastHorizonFast = false;
  lastHorizonCompleted = false;
  lastHorizonElapsed = 0;
  lastHorizonLastFrame = 0;
  world.endBoss.poemStarted = true;
  if (typeof saveWorld === 'function') saveWorld();
  ui.root.hidden = false;
  ui.root.classList.add('lh-active');
  ui.viewport.scrollTop = 0;
  ui.progressFill.style.width = '0%';
  ui.pause.textContent = 'Pause';
  ui.speed.textContent = '2× speed';
  ui.skip.hidden = false;
  ui.finish.hidden = true;
  ui.finishNote.hidden = true;
  ui.hint.textContent = 'A quiet moment at the end of the world';
  setState('last_horizon');
  if (typeof sfx !== 'undefined' && sfx && typeof sfx.hold === 'function') sfx.hold(true);
  if (document.exitPointerLock) document.exitPointerLock();
  lastHorizonRaf = requestAnimationFrame(lastHorizonFrame);
  return true;
}

function lastHorizonFrame(now) {
  if (!lastHorizonActive) return;
  if (!lastHorizonLastFrame) lastHorizonLastFrame = now;
  const dt = Math.min(.1, Math.max(0, (now - lastHorizonLastFrame) / 1000));
  lastHorizonLastFrame = now;
  if (!lastHorizonPaused && !lastHorizonCompleted) lastHorizonElapsed += dt * (lastHorizonFast ? 2 : 1);

  const ui = lastHorizonUi;
  const viewportHeight = ui.viewport.clientHeight || window.innerHeight || 720;
  lastHorizonScrollMax = Math.max(0, ui.viewport.scrollHeight - viewportHeight);
  const scrollDelay = Math.min(1, lastHorizonElapsed / LAST_HORIZON_INTRO_SECONDS);
  const travel = Math.max(0, lastHorizonElapsed - LAST_HORIZON_INTRO_SECONDS);
  const progress = Math.max(0, Math.min(1, travel / LAST_HORIZON_DURATION_SECONDS));
  ui.viewport.scrollTop = lastHorizonScrollMax * progress;
  ui.progressFill.style.width = (progress * 100).toFixed(2) + '%';
  ui.root.style.setProperty('--lh-intro', String(scrollDelay));
  if (progress >= 1) completeLastHorizonScroll();
  else lastHorizonRaf = requestAnimationFrame(lastHorizonFrame);
}

function toggleLastHorizonPause() {
  if (!lastHorizonActive || lastHorizonCompleted) return;
  lastHorizonPaused = !lastHorizonPaused;
  lastHorizonUi.pause.textContent = lastHorizonPaused ? 'Resume' : 'Pause';
  lastHorizonUi.hint.textContent = lastHorizonPaused ? 'The stars can wait.' : 'A quiet moment at the end of the world';
}

function toggleLastHorizonSpeed() {
  if (!lastHorizonActive || lastHorizonCompleted) return;
  lastHorizonFast = !lastHorizonFast;
  lastHorizonUi.speed.textContent = lastHorizonFast ? '1× speed' : '2× speed';
}

function completeLastHorizonScroll() {
  if (!lastHorizonActive || lastHorizonCompleted) return;
  lastHorizonCompleted = true;
  lastHorizonPaused = false;
  lastHorizonUi.viewport.scrollTop = Math.max(0, lastHorizonUi.viewport.scrollHeight - lastHorizonUi.viewport.clientHeight);
  lastHorizonUi.progressFill.style.width = '100%';
  lastHorizonUi.pause.hidden = true;
  lastHorizonUi.speed.hidden = true;
  lastHorizonUi.skip.hidden = true;
  lastHorizonUi.hint.textContent = '';
  lastHorizonUi.finish.hidden = false;
  lastHorizonUi.finishNote.hidden = false;
  lastHorizonUi.finish.focus();
}

function closeLastHorizon() {
  if (!lastHorizonActive) return;
  lastHorizonActive = false;
  if (lastHorizonRaf) cancelAnimationFrame(lastHorizonRaf);
  lastHorizonRaf = 0;
  world.endBoss.poemStarted = false;
  world.endBoss.poemShown = true;
  if (typeof saveWorld === 'function') saveWorld();
  lastHorizonUi.root.classList.remove('lh-active');
  lastHorizonUi.root.hidden = true;
  if (typeof sfx !== 'undefined' && sfx && typeof sfx.hold === 'function') sfx.hold(false);
  setState('playing');
  if (typeof requestLock === 'function') requestLock(true);
}

// Keep game controls from leaking through the credits overlay. Space pauses;
// Enter returns to the world once the final line has arrived.
document.addEventListener('keydown', event => {
  if (!lastHorizonActive) return;
  if (event.code === 'Space') {
    event.preventDefault();
    toggleLastHorizonPause();
  } else if (event.code === 'Enter' && lastHorizonCompleted) {
    event.preventDefault();
    closeLastHorizon();
  }
  if (event.code !== 'Tab') event.stopImmediatePropagation();
}, true);
document.addEventListener('keyup', event => {
  if (lastHorizonActive && event.code !== 'Tab') event.stopImmediatePropagation();
}, true);

// If the browser reloads in the middle of the poem, resume it when the saved
// world returns to play. It is marked as seen only when the player leaves it.
const _lastHorizonStateChange = onStateChange;
onStateChange = function(state) {
  _lastHorizonStateChange(state);
  if (state === 'playing' && world?.endBoss?.defeated && !world.endBoss.poemShown) {
    requestAnimationFrame(() => {
      if (gameState === 'playing' && world?.endBoss?.defeated && !world.endBoss.poemShown) showLastHorizon();
    });
  }
};
