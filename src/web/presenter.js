// Reveal adapter: turns a validated lesson into slides, appends the "The End" slide, and moves
// between slides on request. Reveal's own keyboard, touch, hash and transitions are off;
// main.js owns all input. Text is set with textContent only (lessons carry no HTML).
import Reveal from './vendor/reveal/reveal.mjs';
import { createVideoElement, enterSlide, leaveSlide, releaseAll, toggle } from './media.js';

var REVEAL_CONFIG = {
  width: 1920,
  height: 1080,
  margin: 0,
  minScale: 0.1,
  maxScale: 4,
  center: true,
  embedded: false,
  controls: false,
  progress: true,
  slideNumber: false,
  keyboard: false,
  touch: false,
  mouseWheel: false,
  overview: false,
  help: false,
  pause: false,
  jumpToSlide: false,
  hash: false,
  history: false,
  respondToHashChanges: false,
  loop: false,
  transition: 'none',
  backgroundTransition: 'none',
  autoPlayMedia: false,
  scrollActivationWidth: 0,
  hideInactiveCursor: true,
  viewDistance: 2
};

function el(tag, className, text) {
  var node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function buildSlide(slide, base) {
  var section = el('section', 'slide slide-' + slide.type);
  if (slide.title) section.appendChild(el('h2', 'slide-title', slide.title));
  if (slide.type === 'text' && slide.body) section.appendChild(el('p', 'slide-body', slide.body));
  if (slide.type === 'image') {
    var frame = el('div', 'media-frame');
    var img = el('img');
    img.src = base + slide.src;
    img.alt = slide.alt;
    frame.appendChild(img);
    section.appendChild(frame);
  }
  if (slide.type === 'video') {
    var videoFrame = el('div', 'media-frame');
    videoFrame.appendChild(createVideoElement(base + slide.src));
    section.appendChild(videoFrame);
  }
  if (slide.caption) section.appendChild(el('p', 'slide-caption', slide.caption));
  return section;
}

function buildEndSlide(lesson) {
  var section = el('section', 'slide slide-end');
  section.appendChild(el('h2', 'end-title', 'The End'));
  section.appendChild(el('p', 'slide-body', 'Great job finishing ' + lesson.title + '!'));
  section.appendChild(el('p', 'end-hint', 'Press OK for more lessons'));
  return section;
}

// Shrinks the slide's type and media (via --fit) until its content fits the 1080px stage minus the
// cue strip. Measured from offsets because a centred flex overflow is not reported by scrollHeight.
var FIT_AVAILABLE = 900;
function extent(section) {
  var top = 1e9, bottom = -1e9;
  for (var i = 0; i < section.children.length; i++) {
    var c = section.children[i];
    top = Math.min(top, c.offsetTop);
    bottom = Math.max(bottom, c.offsetTop + c.offsetHeight);
  }
  return bottom - top;
}
function fitSlide(section) {
  if (!section) return;
  var fit = 1;
  section.style.setProperty('--fit', 1);
  while (extent(section) > FIT_AVAILABLE && fit > 0.3) {
    fit = fit * 0.94;
    section.style.setProperty('--fit', fit);
  }
}

function buildCue(container) {
  var cue = el('div', 'cue');
  var prev = el('span', 'cue-arrow', '◀');
  var count = el('span', 'cue-count');
  var next = el('span', 'cue-arrow', '▶');
  cue.appendChild(prev);
  cue.appendChild(count);
  cue.appendChild(next);
  container.appendChild(cue);
  return {
    node: cue,
    update: function (index, total) {
      count.textContent = 'Slide ' + (index + 1) + ' of ' + total;
      prev.style.visibility = index > 0 ? 'visible' : 'hidden';
      next.style.visibility = index < total - 1 ? 'visible' : 'hidden';
    }
  };
}

// Resolves to a presenter for the lesson; call destroy() before showing the picker again.
export function openLesson(container, lesson, base) {
  var slidesEl = container.querySelector('.slides');
  slidesEl.textContent = '';
  var types = lesson.slides.map(function (s) { return s.type; });
  lesson.slides.forEach(function (slide) { slidesEl.appendChild(buildSlide(slide, base)); });
  slidesEl.appendChild(buildEndSlide(lesson));
  types.push('end');

  container.hidden = false;
  var deck = new Reveal(container, REVEAL_CONFIG);
  var index = 0;
  var cue = buildCue(container);
  cue.update(0, types.length);

  function current() {
    return deck.getCurrentSlide();
  }

  return deck.initialize().then(function () {
    fitSlide(current());
    enterSlide(current());
    return {
      count: types.length,
      index: function () { return index; },
      fit: function () { return current().style.getPropertyValue('--fit') || 1; },
      isVideo: function () { return types[index] === 'video'; },
      go: function (next) {
        if (next === index) return;
        leaveSlide(current());
        index = next;
        deck.slide(index);
        fitSlide(current());
        cue.update(index, types.length);
        enterSlide(current());
      },
      toggleVideo: function () { toggle(current()); },
      destroy: function () {
        releaseAll(container);
        deck.destroy();
        container.removeChild(cue.node);
        slidesEl.textContent = '';
        container.hidden = true;
      }
    };
  });
}
