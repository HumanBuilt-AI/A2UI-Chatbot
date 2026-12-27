import { chromium } from 'playwright';
import { strict as assert } from 'node:assert';
import { mkdir, readFile } from 'node:fs/promises';
const out = process.env.OUTPUT_DIR || '/tmp/genui-preview';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 860 } });
  page.setDefaultTimeout(5000);
  page.setDefaultNavigationTimeout(20000);
  const errors = [];
  page.on('pageerror', (e) => {
    console.log(String(e).slice(0, 1200));
    errors.push(String(e));
  });
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type())) console.log(m.type(), m.text().slice(0, 500));
  });
  const plan = process.env.SAMPLE_PLAN
    ? JSON.parse(await readFile(process.env.SAMPLE_PLAN, 'utf8'))
    : {
        mode: 'create',
        name: 'A day in Kyoto',
        parts: ['Timeline', 'Stops'],
        links: [],
        reply: 'A day in Kyoto.',
        changes: [
          { field: 'place', value: 'Kyoto' },
          { field: 'stops', value: 'Tea|Gardens|Lunch|Shopping' },
        ],
      };
  await page.route('**/api/compose', (route) =>
    route.fulfill({ json: route.request().method() === 'GET' ? { available: true } : plan }),
  );
  await page.goto(process.env.URL || 'http://127.0.0.1:5178/', { waitUntil: 'networkidle' });
  const shot = async (name) => {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1120);
    await page.evaluate(() => document.activeElement?.blur());
    await page.screenshot({ path: out + '/' + name + '.png' });
  };
  console.log((await page.locator('body').innerText()).slice(0, 500));
  await shot('poster');
  const face = await page.evaluate(async () => {
    const heading = document.querySelector('h1');
    const font = getComputedStyle(heading);
    const loaded = await document.fonts.load(font.fontWeight + ' 16px "Inter Variable"', 'Poster mixer');
    return { family: font.fontFamily, loaded: loaded.some(f => f.status === 'loaded') };
  });
  assert.match(face.family, /Inter Variable/);
  assert.ok(face.loaded, 'Inter must load for the heading');
  const button = (name) => page.getByRole('button', { name, exact: true }).last();
  const click = (name) => button(name).click();
  const type = async (q) => {
    const f = page.getByRole('textbox', { name: 'Message' });
    await f.fill(q);
    await f.press('Enter');
  };
  const verify = async (selector) => page.locator(selector).last().waitFor();
  const live = async () => {
    await click('How it works');
    const state = JSON.parse(await page.locator('pre').first().textContent());
    await page.keyboard.press('Escape');
    return Object.values(state).at(-1);
  };
  const drag = async (locator, fx, fy, tx, ty) => {
    const b = await locator.boundingBox();
    await page.mouse.move(b.x + fx * b.width, b.y + fy * b.height);
    await page.mouse.down();
    await page.mouse.move(b.x + tx * b.width, b.y + ty * b.height, { steps: 8 });
    await page.mouse.up();
  };
  assert.equal((await live()).title, 'After Hours');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => document.activeElement.blur());
  await shot('mobile');
  assert.ok(await page.locator('.actions').first().evaluate((actions) =>
    actions.getBoundingClientRect().bottom <= document.querySelector('footer').getBoundingClientRect().top));
  await page.setViewportSize({ width: 1366, height: 860 });
  await click('Replay build');
  await verify('.assembling');
  await verify('.tools');
  await page.waitForTimeout(650);
  await drag(page.locator('canvas'), 0.6, 0.5, 0.35, 0.6);
  const dragged = await live();
  assert.equal(dragged.twist, 35);
  await type('Make it blue');
  assert.deepEqual(await live(), { ...dragged, palette: 1 });
  await type('undo');
  assert.deepEqual(await live(), dragged);
  await click('Next version');
  assert.equal((await live()).palette, 1);
  await click('Animate it');
  await verify('.playback');
  await shot('animated');
  const frame = () =>
    page
      .locator('canvas')
      .last()
      .evaluate((el) => el.toDataURL());
  const first = await frame();
  await page.waitForTimeout(170);
  assert.ok(first !== (await frame()), 'Playback should change the picture');
  await click('Pause');
  const paused = await frame();
  await page.waitForTimeout(150);
  assert.ok(paused === (await frame()), 'Pause should freeze the picture');
  await click('2×');
  assert.equal((await live()).speed, 2);
  await click('Make it still');
  await page.locator('.playback').waitFor({ state: 'detached' });
  await click('Previous version');
  await verify('.playback');
  await click('Next version');
  await page.locator('.playback').waitFor({ state: 'detached' });
  await click('Bloom');
  await click('Citrus palette');
  assert.equal((await live()).shape, 2);
  const [download] = await Promise.all([page.waitForEvent('download'), click('Save poster')]);
  await download.saveAs(out + '/export.png');
  await click('Shuffle poster');
  assert.notEqual((await live()).shape, 2);
  await click('Pick a getaway');
  await verify('.trip');
  await shot('trip');
  await click('Prioritize Outdoors');
  assert.equal((await live()).w0, 80);
  await click('Plan a day in Marquette');
  await verify('.day');
  await shot('day');
  assert.ok(
    await page
      .locator('.day')
      .evaluate(
        (e) =>
          e.getBoundingClientRect().bottom <=
          document.querySelector('footer').getBoundingClientRect().top,
      ),
  );
  await type('give me another hour outside');
  assert.equal((await live()).b, 210);
  await click('Make a trip poster');
  await verify('article:last-of-type .poster');
  assert.equal((await live()).title, 'Marquette');

  await shot('transfer');
  await type('call it North Shore');
  assert.equal((await live()).title, 'North Shore');
  await click('New chat');
  await shot('start');
  await type('Who won the game?');
  await verify('.miss');
  await type('/trip');
  await verify('.trip');
  await drag(page.locator('.pad svg'), 0.5, 0.55, 0.85, 0.81);
  assert.ok((await live()).w2 > 80);
  await type('I want more culture');
  assert.equal((await live()).w1, 80);
  await type('put nature first');
  assert.equal((await live()).w0, 80);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => document.activeElement.blur());
  await shot('mobile-trip');
  await click('Plan my day');
  await verify('.day');
  await shot('mobile-day');
  assert.equal((await live()).city, 1);
  await click('Extend Presque Isle Park');
  assert.equal((await live()).b, 165);
  await page.getByRole('slider').first().press('ArrowRight');
  assert.equal((await live()).a, 75);
  await drag(page.getByRole('slider').first(), 0.5, 0.5, 1.3, 0.5);
  const day = await live();
  assert.ok(day.a > 75);
  assert.equal(day.a + day.b + day.c + day.d, 480);
  await type('Start at 11 am');
  assert.equal((await live()).start, 660);
  await click('Make a trip poster');
  assert.equal((await live()).from, '11:00');
  await type('animate it');
  assert.equal((await live()).playing, 0);
  await verify('.playback');
  for (const width of [320, 375, 430, 600, 650, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    const overflowing = await page
      .locator('.instrument, main, .dock, #root, .composer')
      .evaluateAll((els) =>
        els
          .filter((e) => e.scrollWidth > e.clientWidth + 1)
          .map((e) => [e.className, e.scrollWidth, e.clientWidth]),
      );
    assert.deepEqual(
      overflowing,
      [],
      String(width) + 'px overflow: ' + JSON.stringify(overflowing),
    );
  }
  await click('New chat');
  await click('Restore last chat');
  await verify('.poster');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 1366, height: 940 });
  await click('New chat');
  await type('Show fonts for Velvet Radio');
  await verify('.sampler');
  await click('Fraunces');
  assert.equal((await live()).face, 1);
  await shot('sampler');
  await click('Interface fonts');
  await click('Space Grotesk');
  await shot('fonts');
  await page.keyboard.press('Escape');
  await click('Interface fonts');
  await click('Inter');
  await page.keyboard.press('Escape');
  await click('Close poster fonts');
  await page.locator('.sampler').waitFor({ state: 'detached' });
  await type('I have 17 minutes to focus');
  await verify('.timing');
  assert.equal((await live()).seconds, 1020);
  await shot('timer');
  await click('Start');
  await page.waitForTimeout(1100);
  await click('Pause');
  assert.ok((await live()).left < 1020);
  await type('Choose between Paris, Rome and Lisbon');
  await verify('.picking');
  assert.equal((await live()).choices, 'Paris|Rome|Lisbon');
  await shot('wheel');
  await click('Spin the wheel');
  await verify('button:has-text("Spin again"):enabled');
  await page.waitForTimeout(2000);
  assert.ok((await live()).angle > 0);
  await page.setViewportSize({ width: 390, height: 844 });
  await shot('mobile-wheel');
  assert.ok((await page.locator('.wheel-graphic').last().boundingBox()).width >= 200);
  await type('A 7 minute stretch timer');
  await shot('mobile-timer');
  await type('Show fonts for Night Swim');
  await shot('mobile-sampler');
  await click('New chat');
  await click('Use GPT-6 Luna');
  await type('Give me a relaxed day in Kyoto with an emphasis on gardens and lunch.');
  await verify('.day');
  assert.equal((await live()).place, 'Kyoto');
  await shot('kyoto');
  await page.route('**/api/compose', (route) => route.fulfill({ status: 429, json: {} }));
  await type('Make a timer for 7 minutes');
  await verify('.timing');
  assert.equal((await live()).seconds, 420);
  assert.ok((await page.locator('.note').innerText()).includes('local matching'));
  assert.equal(errors.length, 0);
  await click('Use GPT-6 Luna');
  await click('New chat');
  await page.setViewportSize({ width: 320, height: 740 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await type('Make a poster called ' + 'W'.repeat(375));
  await verify('.tools');
  await shot('long-prompt');
  const fits = () => page.evaluate(() =>
    [...document.querySelectorAll('header, main, .thread, article, .instrument, .tools, .dock, .turn-heading, .ask')]
      .every((el) => el.scrollWidth <= el.clientWidth + 1));
  assert.ok(await fits(), 'Long prompt must wrap');
  await button('Orbit').focus();
  for (let i = 0; i < 8; i++) await page.keyboard.press('Tab');
  const gauge = page.getByRole('slider', { name: 'twist' });
  assert.ok(await gauge.evaluate((el) => el.matches(':focus-visible')));
  const initial = Number(await gauge.inputValue());
  await page.keyboard.press('ArrowRight');
  assert.equal(Number(await gauge.inputValue()), initial + 1);
  await page.keyboard.press('Tab');
  await page.keyboard.press('End');
  assert.equal((await live()).density, 100);
  await button('Interface fonts').focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Escape');
  assert.ok(await button('Interface fonts').evaluate((el) => el === document.activeElement));
  await button('How it works').focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  assert.ok(await button('How it works').evaluate((el) => el === document.activeElement));
  assert.equal(errors.length, 0);
  console.log('All tests passed');
} finally {
  await browser.close();
}
