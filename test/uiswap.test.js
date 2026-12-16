import { test } from 'node:test';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { website } from '../src/capture.js';
import { library } from '../src/library.js';
import { createApp } from '../src/server.js';
import { format, comparison, report } from '../web/formats.js';

async function listen(t, server) {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  return 'http://127.0.0.1:' + server.address().port;
}

test('website addresses normalize and reject unsupported input', () => {
  assert.equal(website('example.com').href, 'https://example.com/');
  assert.equal(website('http://localhost:3000/page').port, '3000');
  for (const bad of [
    '',
    'not a url',
    'javascript:alert(1)',
    'file:///tmp/a',
    'ftp://example.com',
    'https://user:pass@example.com',
  ]) {
    assert.throws(() => website(bad));
  }
});

test('archive retains original markdown and distinct token scales', async () => {
  const entries = await library();
  assert.equal(entries.length, 8);
  for (const entry of entries) {
    const t = entry.tokens;
    assert.ok(t.typography.length && t.spacing.length && t.colors.length && t.radii.length, t.name);
    assert.equal(format(entry, 'design'), entry.markdown);
    assert.match(format(entry, 'skill'), /^---\nname: uiswap-design/);
    assert.match(format(entry, 'css'), /--type-1-family:/);
    assert.deepEqual(JSON.parse(format(entry, 'json')), t);
  }
  const stripe = entries.find((e) => e.tokens.name === 'Stripe').tokens;
  assert.deepEqual(stripe.spacing, ['4px', '8px', '16px', '24px', '32px']);
  assert.deepEqual(stripe.radii, ['4px', '8px', '100px']);
});

test('only the local app can start browser captures from the web', async (t) => {
  const url = await listen(t, createApp());
  const response = await fetch(url + '/capture', {
    method: 'POST',
    headers: { origin: 'https://example.com', 'content-type': 'application/json' },
    body: '{}',
  });
  assert.equal(response.status, 403);
  assert.equal((await fetch(url + '/package.json')).status, 404);
});

async function start(port) {
  const child = spawn(process.execPath, ['src/start.js'], {
    cwd: new URL('..', import.meta.url),
    env: { ...process.env, PORT: port },
    timeout: 10000,
  });
  let output = '';
  child.stdout.on('data', (chunk) => (output += chunk));
  child.stderr.on('data', (chunk) => (output += chunk));
  const code = await new Promise((resolve) => child.on('close', resolve));
  return { code, output };
}

test('starting on a busy port explains what is using it', async (t) => {
  const running = await listen(t, createApp());
  const again = await start(new URL(running).port);
  assert.equal(again.code, 0);
  assert.match(again.output, new RegExp('already running at ' + running));

  const other = await listen(t, createServer((req, res) => res.end('something else')));
  const blocked = await start(new URL(other).port);
  assert.equal(blocked.code, 1);
  assert.match(blocked.output, /in use by another program.*PORT=/s);
  assert.doesNotMatch(blocked.output, /at Server/);
});

test('comparison identifies shared values and differences', async () => {
  const [{ tokens: stripe }, { tokens: linear }] = await library();
  const spacing = comparison(stripe, linear).find((field) => field.label === 'Spacing');
  assert.deepEqual(spacing.shared, stripe.spacing);
  assert.match(report(stripe, linear), /B only — 12px, 20px/);
});

test('What’s New supports direct links, browser history and mobile navigation', async (t) => {
  const url = await listen(t, createApp());
  const browser = await chromium.launch({ channel: 'chrome', chromiumSandbox: true });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.setDefaultTimeout(5000);
  const news = page.getByRole('link', { name: 'What’s New' });
  const heading = page.getByRole('heading', { name: 'What’s New' });
  await page.goto(url + '/#whats-new');
  await heading.waitFor();
  assert.equal(await news.getAttribute('aria-current'), 'page');
  assert.equal(await page.locator('#updates li').count(), 4);
  if (process.env.SNAPSHOTS) await page.screenshot({ path: '.tmp/news.png' });
  await page.getByRole('link', { name: 'Back to library' }).click();
  await page.getByRole('searchbox').fill('Stripe');
  await page.setViewportSize({ width: 320, height: 740 });
  await news.click();
  await heading.waitFor();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.getByRole('button', { name: 'Toggle dark mode' }).click();
  if (process.env.SNAPSHOTS) await page.screenshot({ path: '.tmp/news-mobile.png', fullPage: true });
  await page.goBack();
  await page.getByRole('searchbox').waitFor();
  assert.equal(await page.getByRole('searchbox').inputValue(), 'Stripe');
  assert.equal(await news.getAttribute('aria-current'), null);
});

test('Chrome renders the library, filters, measures a fixture and downloads its JSON', async (t) => {
  const url = await listen(t, createApp());
  const site = await listen(
    t,
    createServer((req, res) => {
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(
        '<style>p{background:#123456;color:#abcdef;padding:13px;border-radius:7px;font:600 23px/30px Arial}</style><p>Private page text</p><div hidden style="color:red">hidden</div>',
      );
    }),
  );
  const browser = await chromium.launch({ channel: 'chrome', chromiumSandbox: true });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  const button = (name) => page.getByRole('button', { name, exact: true });
  const screenshot = async (name) => {
    if (process.env.SNAPSHOTS) await page.screenshot({ path: '.tmp/' + name + '.png' });
  };
  await page.goto(url);
  await page.locator('.card').last().waitFor();
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.locator('.card').count(), 8);
  await screenshot('desktop');
  await page.setViewportSize({ width: 390, height: 844 });
  await screenshot('mobile');
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  assert.ok(await fits());
  await page.getByRole('searchbox').fill('sohne');
  assert.equal(await page.locator('.card').count(), 1);
  await button('List view').click();
  await page.locator('.card').click();
  await screenshot('inspector');
  await button('Compare').click();
  await page.getByLabel('Compare with').selectOption({ label: 'Figma' });
  assert.match(await page.locator('#content').innerText(), /figmaSans/);
  await screenshot('compare');
  const reportDownload = page.waitForEvent('download');
  await button('Download comparison.md').click();
  assert.match(await readFile(await (await reportDownload).path(), 'utf8'), /Stripe vs Figma/);
  await button('tokens.css').click();
  assert.match(await page.locator('#content').innerText(), /--color-1: #533afd/);
  await page.keyboard.press('Escape');
  await button('Toggle dark mode').click();
  await page.getByRole('searchbox').fill('');
  await button('Grid view').click();
  await screenshot('dark');
  await page.getByLabel('Website URL').fill('invalid address');
  await button('Extract').click();
  await page.locator('#status.error').waitFor();
  await page.getByLabel('Website URL').fill(site + '/?private=secret');
  await button('Extract').click();
  await page.getByText(/Local capture ·/).waitFor({ timeout: 20000 });
  await button('DESIGN.md').click();
  assert.match(await page.locator('#content').innerText(), /#abcdef — Text/);
  await button('SKILL.md').click();
  assert.match(await page.locator('#content').innerText(), /Arial \| 23px \| 600/);
  await button('tokens.json').click();
  const pending = page.waitForEvent('download');
  await button('Download tokens.json').click();
  const download = await pending;
  assert.equal(download.suggestedFilename(), 'tokens.json');
  const raw = await readFile(await download.path(), 'utf8');
  assert.doesNotMatch(raw, /secret|Private page text|#ff0000/);
  const data = JSON.parse(raw);
  assert.equal(data.source, site);
  assert.ok(data.colors.some((c) => c.hex === '#123456'));
  assert.ok(data.colors.some((c) => c.hex === '#abcdef'));
  assert.equal(data.typography[0].size, '23px');
  assert.ok(data.spacing.includes('13px'));
  assert.deepEqual(data.radii, ['7px']);
  assert.deepEqual(errors, []);
});
