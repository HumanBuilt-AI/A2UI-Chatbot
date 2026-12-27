import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { readFile, mkdir } from 'node:fs/promises';

const saved = JSON.parse(await readFile(new URL('../src/saved.json', import.meta.url), 'utf8'));
const fixture = async (name) =>
  saved.find((item) => item.id === name)?.plan ??
  JSON.parse(await readFile(new URL('./fixtures/' + name + '.json', import.meta.url), 'utf8'));
const out = process.env.OUTPUT_DIR || '/tmp/say-play-mixes';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome' });
const page = await browser.newPage({ viewport: { width: 1366, height: 1000 } });
page.setDefaultTimeout(5000);
const errors = [];
page.on('pageerror', (err) => {
  errors.push(err.message);
  console.error(err.message.slice(0, 500));
});
page.on('console', (m) => {
  if (m.type() === 'error') console.error(m.text().slice(0, 300));
});
let plan;
let request;
await page.route('**/api/compose', (route) => {
  const get = route.request().method() === 'GET';
  if (!get) request = route.request().postDataJSON();
  return route.fulfill({ json: get ? { available: true } : plan });
});
const button = (name) => page.getByRole('button', { name, exact: true }).last();
const click = (name) => button(name).click();
const card = page.locator('article').last();
const send = async (prompt, response) => {
  plan = response;
  const box = page.getByRole('textbox', { name: 'Message' });
  await box.fill(prompt);
  await box.press('Enter');
  await card.getByRole('heading', { name: response.name, exact: true }).waitFor();
  await card.locator('.assembling').waitFor({ state: 'detached' });
};
const shot = async (name) => {
  await page.waitForTimeout(1100);
  await page.mouse.move(1, 1);
  await page.screenshot({ path: out + '/' + name + '.png' });
  assert.ok(await card.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), name + ' overflow');
};
const spin = async () => {
  await card.locator('.picking .primary').click();
  await card.locator('.picking .primary').getByText('Spin again').waitFor();
  return card.locator('.picking .title').innerText();
};
try {
  await page.goto(process.env.URL || 'http://127.0.0.1:5178/', {
    waitUntil: 'networkidle',
    timeout: 20000,
  });
  await click('New chat');
  await click('Use GPT-6 Luna');
  const draw = await fixture('draw');
  await send(
    'Give me a five-minute drawing challenge. Spin a wheel of unusual subjects and put the winner on my countdown.',
    draw,
  );
  const subject = await spin();
  assert.equal(await card.locator('.dial span').innerText(), subject);
  await click('One minute more');
  await shot('drawing');
  const edit = {
    ...draw,
    mode: 'edit',
    name: 'Sketch & print',
    parts: [...draw.parts, 'Artwork', 'TypeSampler'],
    links: ['wheelLabel', 'wheelTitle'],
    changes: [{ field: 'title', value: 'Sketch' }],
  };
  await send('Add a poster for the winner. Keep my timer.', edit);
  assert.equal(request.data.seconds, 360);
  assert.deepEqual(request.recipe.parts, draw.parts);
  assert.equal(await card.locator('.dial strong').innerText(), '06:00');
  assert.equal(await card.locator('.sampler input').inputValue(), subject);
  await click('Previous version');
  await card.locator('.print').waitFor({ state: 'detached' });
  await click('Next version');
  await card.locator('.print').waitFor();
  assert.equal(await card.locator('.dial span').innerText(), subject);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await click('New chat');
  await send(
    'Design gig poster roulette. Invent six strange band names, spin to headline the poster, and let me compare fonts.',
    await fixture('gig'),
  );
  const band = await spin();
  await page.waitForFunction((b) => document.querySelector('.sampler input')?.value === b, band);
  await click('How it works');
  const state = Object.values(JSON.parse(await page.locator('pre').first().textContent())).at(-1);
  assert.equal(state.until, 'TIL LATE');
  assert.equal(state.title, band);
  await page.keyboard.press('Escape');
  await shot('gig');
  await click('Close poster fonts');
  await card.locator('.sampler').waitFor({ state: 'detached' });
  await click('Previous version');
  await card.locator('.sampler').waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await shot('mobile-gig');
  const gauges = await card
    .locator('.gauge')
    .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().y));
  assert.equal(gauges[0], gauges[1]);
  await click('New chat');
  plan = await fixture('surprise');
  await click('Surprise me');
  await card.locator('.dial').waitFor();
  const role = await spin();
  await card.locator('.dial').getByText(role, { exact: true }).waitFor();
  await shot('mobile-surprise');
  await page.setViewportSize({ width: 1366, height: 1000 });
  await shot('surprise');
  await click('Start');
  await card.getByText('RUNNING').waitFor();
  await click('Pause');
  await click('New chat');
  await send('Match a city, visit it and print it.', {
    mode: 'create',
    name: 'Choose a city',
    reply: 'Drag the dot.',
    parts: ['CompassPad', 'Ranking', 'Timeline', 'Stops', 'Artwork', 'TypeSampler'],
    links: ['cityDay', 'cityTitle'],
    changes: [{ field: 'priority', value: 'nature' }],
  });
  await card.getByText('A day in Marquette', { exact: true }).waitFor();
  await click('Prioritize Value');
  await card.getByText('A day in Milwaukee', { exact: true }).waitFor();
  assert.equal(await card.locator('.sampler input').inputValue(), 'Milwaukee');
  await shot('cities');
  await click('New chat');
  await send('Pick how long to draw.', {
    mode: 'create',
    name: 'Mystery timer',
    reply: 'Spin to set the time.',
    parts: ['Wheel', 'TimeDial'],
    links: ['wheelMinutes'],
    changes: [{ field: 'choices', value: '3|5|10' }],
  });
  await card.locator('.picking input').fill('99');
  assert.ok(await button('Add option').isDisabled());
  await card.locator('.picking input').fill('20');
  await click('Add option');
  const picked = await spin();
  await card.getByText(picked.padStart(2, '0') + ':00').waitFor();
  await click('How it works');
  await click('Spin Reels of Fate');
  await card.locator('.playback').waitFor();
  assert.equal(await card.locator('.dial strong').innerText(), '03:00');
  const base = process.env.URL || 'http://127.0.0.1:5178/';
  await page.setViewportSize({ width: 1440, height: 1860 });
  await page.goto(new URL('?mix=movie', base).href, { waitUntil: 'networkidle', timeout: 20000 });
  await card.locator('.print').waitFor();
  await shot('saved-movie');
  assert.equal(await card.locator('.dial span').innerText(), 'Disco Dentist');
  assert.equal(await page.locator('article').count(), 1);
  await click('Use GPT-6 Luna');
  plan = { ...draw, links: ['cityTitle'] };
  const box = page.getByRole('textbox', { name: 'Message' });
  await box.fill('A broken link');
  await box.press('Enter');
  await page.getByText(/invalid combination/).waitFor();
  assert.equal(await page.locator('article').count(), 1);
  assert.equal(errors.length, 0);
  console.log(
    'Passed linked timer, poster, manual changes, layout edits, history, mobile and reduced motion.',
  );
} catch (e) {
  console.error((await page.locator('body').innerText()).slice(-690));
  await page.screenshot({ path: out + '/error.png' });
  throw e;
} finally {
  await browser.close();
}
