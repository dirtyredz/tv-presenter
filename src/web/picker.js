// Home screen: titled rows of lesson cards (one per catalog section) plus an Exit button on a last row.
// Visible focus, focus remembered between lessons, focused card scrolled into view.
import { pickerStep } from './shared/commands.js';
import { sectionsOf } from './shared/lesson.js';

export function createPicker(root, handlers) {
  var tilesEl = root.querySelector('#tiles');
  var exitEl = root.querySelector('#exit');
  var titleEl = root.querySelector('#picker-title');
  var messageEl = root.querySelector('#picker-message');
  var rows = [];      // rows[r] = array of card elements; the last row is [exitEl]
  var sections = [];  // section entries, parallel to rows (without the Exit row)
  var sectionEls = [];
  var row = 0;
  var col = 0;

  function render() {
    rows.forEach(function (cards, r) {
      cards.forEach(function (el, c) { el.classList.toggle('focused', r === row && c === col); });
    });
    var card = rows[row][col];
    if (sectionEls[row]) {
      tilesEl.scrollTop = sectionEls[row].offsetTop;  // snap: the focused row always sits whole at the top
      scrollCardIntoRow(card);
    }
    updateCues();
  }

  // Keep the focused card whole inside its row; 16px is the row padding that holds the focus zoom.
  function scrollCardIntoRow(card) {
    var box = card.parentNode;
    var left = card.offsetLeft - 16;
    var right = card.offsetLeft + card.offsetWidth + 16;
    if (left < box.scrollLeft) box.scrollLeft = left;
    else if (right > box.scrollLeft + box.clientWidth) box.scrollLeft = right - box.clientWidth;
  }

  // Left/right chevrons only on rows with more cards off-screen that way.
  function updateCues() {
    sectionEls.forEach(function (wrap) {
      var box = wrap.querySelector('.section-row');
      var cards = box.children;
      var edge = box.getBoundingClientRect();
      wrap.querySelector('.pcue-left').hidden = cards[0].getBoundingClientRect().left >= edge.left - 1;
      wrap.querySelector('.pcue-right').hidden = cards[cards.length - 1].getBoundingClientRect().right <= edge.right + 1;
    });
  }

  function cueEl(className, glyph) {
    var node = document.createElement('div');
    node.className = 'pcue ' + className;
    node.textContent = glyph;
    node.hidden = true;
    return node;
  }

  function makeCard(entry) {
    var tile = document.createElement('div');
    tile.className = 'tile';
    if (entry.cover) {
      var img = document.createElement('img');
      img.src = 'lessons/' + entry.id + '/' + entry.cover;
      img.alt = '';
      tile.appendChild(img);
    }
    var name = document.createElement('div');
    name.className = 'tile-title';
    name.textContent = entry.title;
    var ages = document.createElement('div');
    ages.className = 'tile-ages';
    ages.textContent = 'Ages ' + entry.ages;
    tile.appendChild(name);
    tile.appendChild(ages);
    return tile;
  }

  function setCatalog(catalog) {
    sections = sectionsOf(catalog);
    titleEl.textContent = catalog.title;
    tilesEl.textContent = '';
    sectionEls = [];
    rows = sections.map(function (section) {
      var wrap = document.createElement('section');
      wrap.className = 'section';
      var heading = document.createElement('h2');
      heading.className = 'section-title';
      heading.textContent = section.title;
      var strip = document.createElement('div');
      strip.className = 'section-row';
      wrap.appendChild(heading);
      wrap.appendChild(strip);
      wrap.appendChild(cueEl('pcue-left', '◀'));
      wrap.appendChild(cueEl('pcue-right', '▶'));
      tilesEl.appendChild(wrap);
      sectionEls.push(wrap);
      return section.lessons.map(function (entry) {
        var card = makeCard(entry);
        strip.appendChild(card);
        return card;
      });
    });
    rows.push([exitEl]);
    row = 0;
    col = 0;
    render();
  }

  function command(cmd) {
    var lengths = rows.map(function (cards) { return cards.length; });
    var result = pickerStep({ row: row, col: col, rows: lengths }, cmd);
    row = result.row;
    col = result.col;
    render();
    if (!result.action) return;
    if (result.action.type === 'exit') handlers.onExit();
    else handlers.onOpen(sections[result.action.row].lessons[result.action.col]);
  }

  function showMessage(text) {
    messageEl.textContent = text || '';
    messageEl.hidden = !text;
  }

  // Re-apply focus and scroll after the picker was hidden (display:none resets scroll offsets).
  function show() {
    render();
  }

  // Before the catalog loads only Exit is selectable.
  rows = [[exitEl]];
  render();

  return { setCatalog: setCatalog, command: command, showMessage: showMessage, show: show };
}
