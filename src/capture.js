import { chromium } from 'playwright-core';

export function website(input) {
  const value = String(input ?? '').trim();
  if (value && !/\s/.test(value)) {
    try {
      const url = new URL(value.includes('://') ? value : 'https://' + value);
      if (
        ['http:', 'https:'].includes(url.protocol) &&
        !url.username &&
        !url.password &&
        !/^(?:data|file|javascript|mailto|https?):(?!\/\/)/i.test(value)
      )
        return url;
    } catch {
      /* use the same message for all invalid URLs */
    }
  }
  throw new Error('Enter an HTTP or HTTPS website address without credentials.');
}

// Runs inside the inspected page. Collect style values only, never page copy or form contents.
function measure() {
  const colors = new Map(),
    types = new Map(),
    spaces = new Map(),
    radii = new Map();
  const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const converted = new Map();
  function color(value, role) {
    if (!converted.has(value)) {
      canvas.clearRect(0, 0, 1, 1);
      canvas.fillStyle = value;
      canvas.fillRect(0, 0, 1, 1);
      const rgba = [...canvas.getImageData(0, 0, 1, 1).data];
      if (rgba[3] === 255) rgba.pop();
      converted.set(
        value,
        rgba[3] === 0 ? null : '#' + rgba.map((n) => n.toString(16).padStart(2, '0')).join(''),
      );
    }
    const hex = converted.get(value);
    if (!hex) return;
    if (!colors.has(hex)) colors.set(hex, { hex, count: 0, roles: new Set() });
    const entry = colors.get(hex);
    entry.count++;
    entry.roles.add(role);
  }
  function length(map, value) {
    if (/^\d+(\.\d+)?px$/.test(value) && parseFloat(value) > 0) {
      map.set(value, (map.get(value) || 0) + 1);
    }
  }
  let scanned = 0,
    visible = 0;
  for (const el of document.querySelectorAll('html, body, body *')) {
    if (++scanned > 5000) break;
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const box = el.getBoundingClientRect();
    if (!box.width || !box.height) continue;
    visible++;
    const s = getComputedStyle(el);
    color(s.backgroundColor, 'Surface');
    for (const edge of ['Top', 'Right', 'Bottom', 'Left']) {
      if (parseFloat(s['border' + edge + 'Width'])) color(s['border' + edge + 'Color'], 'Border');
      length(spaces, s['padding' + edge]);
      length(spaces, s['margin' + edge]);
    }
    for (const corner of ['TopLeft', 'TopRight', 'BottomLeft', 'BottomRight']) {
      length(radii, s['border' + corner + 'Radius']);
    }
    length(spaces, s.rowGap);
    length(spaces, s.columnGap);
    if (
      ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) &&
      !el.matches('input, textarea, select')
    )
      continue;
    color(s.color, 'Text');
    const type = {
      family: s.fontFamily.split(',')[0].replace(/["']/g, '').trim(),
      size: s.fontSize,
      weight: s.fontWeight,
      lineHeight: s.lineHeight,
      tracking: s.letterSpacing,
    };
    const key = JSON.stringify(type);
    if (!types.has(key)) types.set(key, { ...type, count: 0 });
    types.get(key).count++;
  }
  const top = (map, limit) => [...map.values()].sort((a, b) => b.count - a.count).slice(0, limit);
  const scale = (map) =>
    [...map]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 16)
      .map(([value]) => value)
      .sort((a, b) => parseFloat(a) - parseFloat(b));
  return {
    visible,
    truncated: scanned > 5000,
    colors: top(colors, 24).map((c) => ({
      hex: c.hex,
      role: [...c.roles].join(' / '),
      count: c.count,
    })),
    typography: top(types, 16),
    spacing: scale(spaces),
    radii: scale(radii),
  };
}

export async function capture(input, { preview = false } = {}) {
  const url = website(input);
  const browser = await chromium
    .launch({ channel: 'chrome', chromiumSandbox: true, timeout: 10000 })
    .catch(() => {
      throw new Error('Could not start Chrome. Install Google Chrome and try again.');
    });
  const timer = setTimeout(() => browser.close().catch(() => {}), 30000);
  try {
    const viewport = { width: 1440, height: 912 };
    const page = await browser.newPage({
      viewport,
      acceptDownloads: false,
      serviceWorkers: 'block',
    });
    const response = await page
      .goto(url.href, { waitUntil: 'domcontentloaded', timeout: 20000 })
      .catch(() => {
        throw new Error('Could not load the site. Check its address and connection.');
      });
    if (!response?.ok())
      throw new Error('Site returned HTTP ' + (response?.status() ?? 'error') + '.');
    if (
      !/^(text\/html|application\/xhtml\+xml)\b/i.test(response.headers()['content-type'] ?? '')
    ) {
      throw new Error('This URL did not return an HTML page.');
    }
    await page.waitForLoadState('load', { timeout: 4000 }).catch(() => {});
    await page.waitForTimeout(450);
    const tokens = await page.evaluate(measure);
    if (!tokens.visible || !tokens.colors.length)
      throw new Error('No visible styles found on this page.');
    const target = website(page.url());
    const image = preview
      ? await page
          .screenshot({ type: 'jpeg', quality: 75, timeout: 4000 })
          .then((bytes) => 'data:image/jpeg;base64,' + bytes.toString('base64'))
          .catch(() => null)
      : null;
    return {
      tokens: {
        name: target.hostname.replace(/^www\./, ''),
        source: target.origin,
        kind: 'capture',
        viewport,
        ...tokens,
      },
      image,
    };
  } finally {
    clearTimeout(timer);
    await browser.close();
  }
}
