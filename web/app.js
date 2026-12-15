import { files, format, comparison, report } from './formats.js';

const find = (selector) => document.querySelector(selector);
function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

const paths = {
  updates: 'M3 10h4l13-6v16l-13-6H3zM7 10v4M5 14l2 6h3l-2-5',
  compare: 'M3 4h18v16H3zM12 4v16',
  terminal: 'M4 5l7 7-7 7M13 19h8',
  github:
    'M9 22v-4c-4 1-4-2-6-2m12 6v-3.5c0-1-.2-1.8-.8-2.3 3-.4 6.3-1.5 6.3-6.5 0-1.4-.5-2.5-1.3-3.4.2-.8.3-2.1-.2-3.5-1.4-.1-2.7.6-3.9 1.3a13 13 0 0 0-6.2 0C7.7 3.4 6.4 2.7 5 2.8c-.5 1.4-.4 2.7-.2 3.5a5 5 0 0 0-1.3 3.4c0 5 3.3 6.1 6.3 6.5-.6.5-.8 1.3-.8 2.3',
  moon: 'M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z',
  sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  globe: 'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M2.5 12h19M12 2.5q-8 9.5 0 19 8-9.5 0-19',
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  list: 'M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5',
  close: 'M6 6l12 12M6 18 18 6',
  copy: 'M9 9h12v12H9zM15 6V3H3v12h3',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
};
function icon(node, name = node.dataset.icon) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', paths[name]);
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.8');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.append(path);
  node.prepend(svg);
}
for (const node of document.querySelectorAll('[data-icon]')) icon(node);

// A field of square swatches, drawn at the hero's actual width.
function paint() {
  const canvas = find('canvas');
  const { width, height } = canvas.getBoundingClientRect();
  const scale = Math.min(devicePixelRatio, 2);
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  const unit = width > 680 ? 10 : 7;
  const breadth = Math.min(470, width * (width > 680 ? 0.32 : 0.22));
  for (let side = 0; side < 2; side++) {
    for (let i = 0; i * unit < breadth; i++) {
      for (let j = 0; j * unit < height; j++) {
        const x = (i * unit) / breadth;
        const y = (j * unit) / height;
        const noise = (Math.sin(13 * i + j * 93 + side) * 43758.5453) % 1;
        const wave = 0.67 + 0.23 * Math.sin(5 * x + (side ? 2.5 : -1));
        const distance = (y - wave) / 0.36;
        const strength = Math.max(0, 1 - x * 1.15 + noise * 0.17) * Math.exp(-(distance ** 2));
        const hue = side ? 260 + y * 85 - x * 49 : 200 + y * 49 + x * 32;
        ctx.fillStyle = 'hsla(' + hue + ',93%,66%,' + strength * (width < 920 ? 0.39 : 0.82) + ')';
        const size = unit * Math.min(0.89, 0.34 + strength);
        ctx.fillRect(side ? width - (i + 1) * unit : i * unit, j * unit, size, size);
      }
    }
  }
}
new ResizeObserver(paint).observe(find('.hero'));

const homeTitle = document.title;
function showPage() {
  const news = location.hash === '#whats-new';
  find('#workspace').hidden = news;
  find('#updates').hidden = !news;
  if (news) find('#news').setAttribute('aria-current', 'page');
  else find('#news').removeAttribute('aria-current');
  document.title = news ? 'What’s New — UISwap' : homeTitle;
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', showPage);
showPage();

function theme(dark) {
  document.documentElement.classList.toggle('dark', dark);
  find('#theme').setAttribute('aria-pressed', dark);
  find('#theme').replaceChildren();
  icon(find('#theme'), dark ? 'sun' : 'moon');
  localStorage.setItem('theme', dark ? 'dark' : 'light');
}
theme(localStorage.getItem('theme') === 'dark');
find('#theme').onclick = () => theme(!document.documentElement.classList.contains('dark'));
find('#guide').onclick = () => find('#help').showModal();
for (const button of document.querySelectorAll('.close'))
  button.onclick = () => button.closest('dialog').close();

const cards = find('#cards'),
  search = find('#search'),
  entries = [];
function render() {
  const query = search.value.toLowerCase().trim();
  const matches = entries.filter(({ tokens: t }) =>
    [t.name, t.source, ...t.typography.map((x) => x.family), ...t.colors.map((c) => c.hex)].some(
      (value) => value.toLowerCase().includes(query),
    ),
  );
  find('#count').textContent = matches.length;
  find('#empty').hidden = !!matches.length;
  cards.replaceChildren();
  for (const entry of matches) {
    const { tokens: t, image } = entry;
    const card = element('button', '', 'card');
    const shot = element(image ? 'img' : 'span', '', 'shot');
    if (image) {
      shot.alt = '';
      shot.src = image;
    } else shot.style.backgroundColor = t.colors[0].hex;
    const info = element('span', '', 'info');
    const name = element('span');
    name.append(
      element('b', t.name),
      element('small', t.kind === 'example' ? new URL(t.source).hostname : 'Local capture'),
    );
    const palette = element('span', '', 'palette');
    for (const color of t.colors.slice(0, 5)) {
      const dot = element('i');
      dot.style.backgroundColor = color.hex;
      palette.append(dot);
    }
    info.append(name, palette);
    card.append(shot, info);
    card.onclick = () => open(entry);
    cards.append(card);
  }
}
search.oninput = render;
find('#clear').onclick = () => {
  search.value = '';
  render();
  search.focus();
};
for (const mode of ['grid', 'list']) {
  find('#' + mode).onclick = () => {
    cards.classList.toggle('rows', mode === 'list');
    find('#grid').setAttribute('aria-pressed', mode === 'grid');
    find('#list').setAttribute('aria-pressed', mode === 'list');
  };
}

const detail = find('#detail'),
  content = find('#content');
let current, selected, feedback;
async function copy(value, message) {
  clearTimeout(feedback);
  try {
    await navigator.clipboard.writeText(value);
    find('#feedback').textContent = message;
  } catch {
    find('#feedback').textContent = 'Clipboard blocked. Download the file instead.';
  }
  feedback = setTimeout(() => {
    find('#feedback').textContent = '';
  }, 2100);
}

function inspect(t) {
  const colors = element('div', '', 'colors');
  for (const { hex, role } of t.colors) {
    const button = element('button', hex);
    const swatch = element('i');
    swatch.style.backgroundColor = hex;
    button.prepend(swatch);
    button.title = role + ' · Copy ' + hex;
    button.onclick = () => copy(hex, hex + ' copied');
    colors.append(button);
  }
  content.append(element('h3', 'Colors'), colors, element('h3', 'Typography'));
  if (!t.typography.length) content.append(element('p', 'No text styles observed.'));
  for (const type of t.typography) {
    const row = element('div', '', 'type');
    const label = element('span', type.family);
    label.style.fontWeight = type.weight;
    row.append(
      label,
      element(
        'small',
        [type.role, type.size, type.weight, 'Line height ' + type.lineHeight]
          .filter(Boolean)
          .join('  ·  '),
      ),
    );
    content.append(row);
  }
  for (const [heading, values] of [
    ['Spacing', t.spacing],
    ['Corner radii', t.radii],
  ]) {
    content.append(element('h3', heading), element('p', values.join('  ·  ') || 'None observed'));
  }
}

let other;
function compare() {
  const options = entries.filter((entry) => entry !== current);
  const pick = element('select');
  pick.setAttribute('aria-label', 'Compare with');
  options.forEach(({ tokens: t }, index) => {
    const option = element('option', t.name + (t.kind === 'capture' ? ' (local)' : ''));
    option.value = index;
    pick.append(option);
  });
  const header = element('div', '', 'pair');
  header.append(element('strong', current.tokens.name), pick);
  const summary = element('div');
  content.append(header, summary);
  pick.onchange = () => {
    other = options[pick.value];
    summary.replaceChildren();
    for (const { label, a, b, shared } of comparison(current.tokens, other.tokens)) {
      const row = element('div', '', 'pair');
      for (const values of [a, b]) {
        const cell = element('div', values.length ? '' : 'None');
        for (const value of values) {
          const item = element('span', value, shared.includes(value) ? 'shared' : '');
          if (label === 'Colors') {
            const dot = element('i');
            dot.style.backgroundColor = value;
            item.prepend(dot);
          }
          cell.append(item);
        }
        row.append(cell);
      }
      summary.append(element('h3', label + ' · ' + shared.length + ' shared'), row);
    }
  };
  pick.onchange();
}

const filename = () => (selected === 'compare' ? 'comparison.md' : files[selected]);
const output = () =>
  selected === 'compare' ? report(current.tokens, other.tokens) : format(current, selected);

function select(tab) {
  selected = tab === 'Overview' ? 'design' : tab;
  for (const button of find('#tabs').children)
    button.setAttribute('aria-pressed', button.dataset.tab === tab);
  content.replaceChildren();
  if (tab === 'Overview') inspect(current.tokens);
  else if (tab === 'compare') compare();
  else content.append(element('pre', output()));
  content.scrollTop = 0;
  find('#download').textContent = 'Download ' + filename();
  icon(find('#download'));
  find('#copy').title = 'Copy ' + filename();
}
for (const tab of ['Overview', 'compare', ...Object.keys(files)]) {
  const button = element('button', tab === 'compare' ? 'Compare' : (files[tab] ?? tab));
  button.dataset.tab = tab;
  button.onclick = () => select(tab);
  find('#tabs').append(button);
}
function open(entry) {
  current = entry;
  find('[data-tab="compare"]').disabled = entries.length < 2;
  const { tokens: t } = entry;
  find('#title').textContent = t.name;
  find('#meta').textContent =
    t.kind === 'example'
      ? 'Archived example from DesignMD'
      : 'Local capture · ' +
        t.visible +
        ' elements · ' +
        t.viewport.width +
        ' px wide' +
        (t.truncated ? ' · Sampled' : '');
  find('#feedback').textContent = '';
  select('Overview');
  detail.showModal();
}
find('#copy').onclick = () => copy(output(), filename() + ' copied');
find('#download').onclick = () => {
  const a = element('a');
  a.href = URL.createObjectURL(new Blob([output()], { type: 'text/plain;charset=utf-8' }));
  a.download = filename();
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
};

const status = find('#status');
find('#url').oninput = () => {
  if (!find('form button').disabled) status.textContent = '';
};
function error(message) {
  status.className = 'error';
  status.textContent = message;
}
find('#capture').onsubmit = async (event) => {
  event.preventDefault();
  const submit = find('form button');
  if (submit.disabled) return;
  submit.disabled = true;
  find('#url').readOnly = true;
  submit.textContent = 'Extracting…';
  status.className = '';
  status.textContent = 'Measuring styles in local Chrome…';
  try {
    const response = await fetch('/capture', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: find('#url').value }),
    });
    const result = await response.json();
    if (!response.ok) return error(result.error);
    entries.unshift(result);
    search.value = '';
    render();
    status.textContent = 'Saved in this tab. Download a file to keep it.';
    if (!find('#workspace').hidden) open(result);
  } catch {
    error('Could not reach UISwap. Check that the local server is running.');
  } finally {
    find('#url').readOnly = false;
    submit.disabled = false;
    submit.textContent = 'Extract';
    icon(submit);
  }
};
try {
  const response = await fetch('/library');
  entries.push(...(await response.json()));
  render();
} catch {
  error('Could not load examples. Restart the local server and refresh.');
}
