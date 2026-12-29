import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { fixture } from './fixture.mjs';
test('CampusSync public pages and account workflow', async (t) => {
  const { base, stop, password } = await fixture();
  t.after(stop);
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || 'chrome',
    headless: true,
  });
  t.after(() => browser.close());
  // Keep the browser test independent of the publication dates of real events.
  const api = await browser.newContext();
  const auth = await api.request.post(base + '/api/login', {
    data: { admin: true, email: 'admin@campussync.local', password },
  });
  const { today } = await auth.json();
  const future = String(Number(today.slice(0, 4)) + 1) + '-01-09';
  let sample;
  for (const title of [
    'Sample Hackathon',
    'Sample Build Day',
    'Sample Team Challenge',
    'Sample Code Festival',
  ]) {
    const res = await api.request.post(base + '/api/external', {
      data: {
        title,
        host: 'Test University',
        city: 'Test City',
        date: today.slice(0, 4) + '-12-31',
        end: future,
        image: 'team',
        category: 'Hackathon',
        url: 'https://example.org/',
        closed: false,
        description: 'Test listing',
      },
    });
    sample = (await res.json()).events.find((e) => e.title === title);
  }
  await api.request.post(base + '/api/external', {
    data: {
      title: 'Student Showcase',
      host: 'Test College',
      city: 'Online',
      date: today,
      end: today,
      image: 'team',
      category: 'Hackathon',
      url: 'https://example.org/',
      closed: false,
      description: 'Build a project.',
    },
  });
  await api.close();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.stack));
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text());
  });
  page.setDefaultTimeout(6000);
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click();
  const fill = (name, value) => page.locator('[name="' + name + '"]').fill(value);
  await page.goto(base);
  await page.locator('.hero h1').waitFor();
  await page.evaluate(() => document.fonts.ready);

  for (const [width, height] of [
    [1440, 1000],
    [390, 844],
    [320, 700],
    [768, 1024],
  ]) {
    await page.setViewportSize({ width, height });
    await page.screenshot({ path: 'test-results/home-' + width + '.png' });
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'page overflow ' + width,
    );
  }
  await click('Next event');
  await click('View event');
  await page.getByRole('link', { name: 'Official website' }).waitFor();
  await click('Close modal');
  await click('Hackathons');
  await page.getByRole('searchbox').fill(sample.title);
  await page
    .getByText('Dec 31, ' + today.slice(0, 4) + ' – Jan 9, ' + future.slice(0, 4), { exact: true })
    .waitFor();
  await click(sample.title);
  const download = page.waitForEvent('download');
  await click('Add to calendar');
  assert.equal((await download).suggestedFilename(), sample.id + '.ics');
  await click('Close modal');
  await click('Save ' + sample.title);

  await page.getByRole('link', { name: 'Create account' }).click();
  await fill('fullName', 'Demo Student');
  await fill('collegeName', 'Test College');
  await fill('department', 'Design');
  await fill('studentId', 'CS44');
  await fill('email', 'student@example.org');
  await fill('password', 'test-password');
  await click('Create account');
  await page.getByRole('dialog').waitFor();
  await click('Close modal');
  await page.goto(base + '/saved');
  await page.getByText(sample.title, { exact: true }).waitFor();
  await page.goto(base + '/clubs');
  await click('Robotics Lab');
  await click('Join club');
  await page.getByText('You joined Robotics Lab').waitFor();
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(base + '/dashboard?tab=My+clubs');
  await page.getByText('Robotics Lab', { exact: true }).waitFor();
  await click('Log out');
  await page.waitForURL(base + '/');
  await page.goto(base + '/admin/login');
  await fill('email', 'admin@campussync.local');
  await fill('password', password);
  await click('Log in');
  await click('Accounts');
  await page.getByText('Demo Student', { exact: false }).waitFor();
  await click('Credits');
  await click('Add Semester');
  await page.getByLabel('Course Name').fill('Design');
  await page.locator('#admin-credit-dept').selectOption({ index: 1 });
  await page.getByLabel('Academic Year').fill('2026–27');
  await page.getByLabel('Total Required Credits').fill('20');
  await click('Save Changes');
  await page.getByText('Course plan saved').waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: 'test-results/credits.png', fullPage: true });
  assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    'mobile dashboard overflow',
  );
  await page.setViewportSize({ width: 1280, height: 900 });
  await click('Log out');
  await page.waitForURL(base + '/');
  await page.goto(base + '/register?role=coordinator');
  await fill('fullName', 'Campus Organizer');
  await fill('department', 'Arts');
  await fill('collegeName', 'Test College');
  await fill('email', 'organizer@example.org');
  await fill('password', 'test-password');
  await fill('clubName', 'Workshop Club');
  await click('Create account');
  await page.waitForURL(base + '/dashboard');
  const admin = await browser.newPage();
  admin.on('pageerror', (err) => errors.push(err.stack));
  admin.setDefaultTimeout(6000);
  await admin.goto(base + '/admin/login');
  await admin.locator('[name=email]').fill('admin@campussync.local');
  await admin.locator('[name=password]').fill(password);
  const act = (name) => admin.getByRole('button', { name, exact: true }).first().click();
  await act('Log in');
  await act('Clubs');
  await act('Approve');
  await admin.getByText('Workshop Club · approved').waitFor();
  await click('Refresh');
  await page.getByText('Dashboard refreshed').waitFor();
  await click('Events');
  await click('Create event');
  await fill('title', 'Build Night');
  await fill('description', 'Build apps together.');
  await fill('venue', 'Lab 1');
  await fill('date', await page.locator('[name=date]').getAttribute('min'));
  await fill('time', '13:35');
  await fill('sessions', 'App design');
  await click('Submit for approval');
  await page.getByText('Submitted for review').waitFor();
  await act('Refresh');
  await act('Events');
  await act('Approve');
  await admin.getByText('Build Night · approved').waitFor();
  const pupil = await browser.newPage();
  pupil.on('pageerror', (err) => errors.push(err.stack));
  pupil.setDefaultTimeout(6000);
  await pupil.goto(base + '/login');
  await pupil.locator('[name=email]').fill('student@example.org');
  await pupil.locator('[name=password]').fill('test-password');
  const press = (name) => pupil.getByRole('button', { name, exact: true }).first().click();
  await press('Log in');
  await pupil.waitForURL(base + '/dashboard');
  await pupil.goto(base + '/events');
  await press('Build Night');
  await pupil.getByText('App design', { exact: true }).click();
  await press('Confirm registration');
  await pupil.getByText('Your seat is confirmed', { exact: true }).waitFor();
  await click('Refresh');
  await click('Registrations');
  await click('Start QR check-in');
  await page.getByText('Check-in open for 15 minutes').waitFor();
  const code = await page.locator('article svg + strong').innerText();
  await pupil.goto(base + '/dashboard?tab=Attendance&code=' + code);
  await press('Confirm check-in');
  await press('View certificate');
  await pupil.getByText('Certificate of participation', { exact: true }).waitFor();
  await pupil.screenshot({ path: 'test-results/certificate.png' });
  await pupil.keyboard.press('Escape');
  await press('Credits');
  await pupil.getByText('1 / 20 credits').waitFor();
  await pupil.getByText('19 credits remaining').waitFor();
  await pupil.locator('select[name=event]').selectOption({ label: 'Student Showcase · ' + today });
  await pupil.locator('input[name=proof]').fill('https://example.org/entry');
  await press('Submit for review');
  await pupil.getByText('1 verified hackathon · 1 pending review').waitFor();
  await act('Refresh');
  await act('Credits');
  await admin.locator('input[name=credits]').fill('9');
  await act('Approve credits');
  await admin.getByText('Hackathon credits awarded').waitFor();
  await press('Refresh');
  await pupil.getByText('10 / 20 credits').waitFor();
  await pupil.screenshot({ path: 'test-results/goal.png' });
  await press('Overview');
  await pupil.getByText('10 credits remaining').waitFor();
  await pupil.setViewportSize({ width: 390, height: 844 });
  await pupil.screenshot({ path: 'test-results/goal-mobile.png' });
  assert.ok(await pupil.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await pupil.getByRole('link', { name: 'View credits' }).click();
  await pupil.getByText('External hackathons', { exact: true }).waitFor();
  assert.deepEqual(errors, []);
});
