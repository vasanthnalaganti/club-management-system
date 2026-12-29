import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './fixture.mjs';

function client(base) {
  let cookie = '';
  return async (action = 'state', body = {}, expected = 200) => {
    const res = await fetch(base + '/api/' + action, {
      method: action === 'state' ? 'GET' : 'POST',
      headers: { cookie, 'Content-Type': 'application/json' },
      body: action === 'state' ? undefined : JSON.stringify(body),
    });
    const data = await res.json();
    assert.equal(res.status, expected, action + ' ' + (data.error || ''));
    if (res.headers.has('set-cookie')) cookie = res.headers.get('set-cookie').split(';')[0];
    return data;
  };
}
const profile = {
  fullName: 'Test Student',
  collegeName: 'Test College',
  department: 'Science',
  studentId: 'CS10',
  yearOfStudy: '1st Year',
  password: 'test-password',
  role: 'student',
  email: 'student@college.test',
};
const club = {
  name: 'New Club',
  category: 'Technology',
  description: 'Make things together',
  open: true,
  schedule: 'Mondays',
  venue: 'Student Union',
};
test('Campus approvals, scoped rosters, bookings, attendance and reports', async (t) => {
  const { base, stop, password } = await fixture();
  t.after(stop);
  const admin = client(base),
    coordinator = client(base),
    student = client(base),
    second = client(base),
    guest = client(base);
  const initial = await guest();
  assert.ok(initial.events.filter((e) => e.url).every((e) => e.end >= initial.today));
  await guest('join', { id: 'makers', value: true }, 401);
  await guest('register', { ...profile, role: 'admin' }, 400);
  await admin('login', { admin: true, email: 'admin@campussync.local', password });
  const listing = {
    title: 'Test Meetup',
    host: 'Test College',
    city: 'Pune',
    description: 'Open day',
    category: 'Cultural Fest',
    date: initial.today,
    end: initial.today,
    image: 'dance',
    closed: false,
    url: 'https://example.org/',
  };
  const editor = await admin('external', listing);
  const external = editor.events.find((e) => e.title === listing.title);
  assert.ok(external);
  await admin('external', { ...listing, id: external.id, closed: true });
  assert.ok((await guest()).events.find((e) => e.id === external.id).closed);
  await admin('external', { id: external.id, remove: true });
  assert.ok(!(await guest()).events.find((e) => e.id === external.id));
  await coordinator('register', { ...profile, email: 'coord@college.test', role: 'coordinator' });
  await student('register', profile);
  const secondId = (await second('register', { ...profile, email: 'second@college.test' })).user.id;
  const c = (await coordinator('club', club)).clubs.find((x) => x.name === club.name);
  assert.equal(c.status, 'pending');
  assert.ok(!(await guest()).clubs.some((x) => x.id === c.id));
  await coordinator('review', { kind: 'club', id: c.id, status: 'approved' }, 403);
  await admin('review', { kind: 'club', id: c.id, status: 'approved' });
  await student('join', { id: c.id, value: true });
  assert.equal((await coordinator()).clubs.find((x) => x.id === c.id).members[0].email, profile.email);
  assert.equal((await second()).clubs.find((x) => x.id === c.id).members.length, 0);
  const data = {
    clubId: c.id,
    title: 'Coding Challenge',
    date: initial.today,
    time: '12:00',
    venue: 'Main Hall',
    category: 'Hackathon',
    group: 'Hackathon',
    credits: 4,
    capacity: 1,
    description: 'Build in a day',
    subEvents: ['Design'],
  };
  await student('event', data, 403);
  const event = (await coordinator('event', data)).events.find((e) => e.title === data.title);
  const id = event.id;
  await student('registerEvent', { id, selected: ['Design'] }, 403);
  await admin('review', { kind: 'event', id, status: 'approved' });
  await student('registerEvent', { id, selected: [] }, 400);
  await student('registerEvent', { id, selected: ['Design'] });
  assert.equal((await guest()).events.find((e) => e.id === id).count, 1);
  assert.equal((await second()).events.find((e) => e.id === id).registrations.length, 0);
  await second('registerEvent', { id, selected: ['Design'] }, 409);
  await student('cancel', { id });
  await second('registerEvent', { id, selected: ['Design'] });
  assert.equal((await second()).hackathons.earned, 0);
  const code = (await coordinator('qr', { id, active: true })).events.find((e) => e.id === id).code;
  assert.ok(code);
  assert.equal((await second()).events.find((e) => e.id === id).code, undefined);
  await student('checkin', { code }, 409);
  const result = await second('checkin', { code });
  assert.ok(result.events.find((e) => e.id === id).registrations[0].checked);
  assert.equal(result.hackathons.earned, 4);
  assert.equal(result.hackathons.remaining, 16);
  assert.equal(result.hackathons.percentage, 20);
  assert.equal((await student()).hackathons.earned, 0);
  assert.equal((await second()).hackathons.awards.length, 1);
  await second('checkin', { code }, 409);
  await second('cancel', { id }, 409);
  await coordinator('delete', { kind: 'event', id }, 409);
  await admin('program', {
    student: secondId,
    program: {
      courseName: 'Science',
      academicYear: '2026',
      department: 'Science',
      totalRequiredCredits: 80,
      semesters: [],
    },
  });
  assert.equal((await second()).program.courseName, 'Science');
  assert.equal((await student()).program.courseName, '');
  await admin('account', { id: secondId, suspended: true });
  assert.equal((await second()).user, null);
  const settings = { ...initial.settings, studentLogin: false, studentRegistration: false };
  await admin('settings', settings);
  assert.equal((await student()).user, null);
  await student('login', profile, 403);
  await guest('register', { ...profile, email: 'third@college.test' }, 403);
});
test('Account recovery and personal bookmarks', async (t) => {
  const { base, stop, cli } = await fixture();
  t.after(stop);
  const student = client(base),
    guest = client(base);
  const created = await student('register', profile);
  const first = created.events[0]?.id;
  if (first) {
    await student('save', { id: first, value: true });
    assert.deepEqual((await student()).saved, [first]);
    assert.deepEqual((await guest()).saved, []);
  }
  const code = cli('reset', profile.email);
  const data = { code, email: profile.email, password: 'replacement-password' };
  await guest('reset', data);
  assert.equal((await student()).user, null);
  await guest('reset', data, 400);
  await guest('login', profile, 401);
  await guest('login', data);
  await guest('password', { oldPassword: data.password, password: 'a-new-password' });
  await guest('logout');
  await guest('login', { email: data.email, password: 'a-new-password' });
  await guest('logout');
  assert.equal((await guest()).user, null);
});

test('External hackathon reviews count once per student and preserve awards above 20', async (t) => {
  const { base, stop, password } = await fixture();
  t.after(stop);
  const admin = client(base),
    student = client(base),
    other = client(base);
  await admin('login', { admin: true, email: 'admin@campussync.local', password });
  const start = await student('register', profile);
  await other('register', { ...profile, email: 'other@example.org' });
  assert.equal(start.hackathons.goal, 20);
  assert.equal(start.hackathons.remaining, 20);
  assert.equal(start.hackathons.earned, 0);
  const listing = {
    host: 'College',
    city: 'Online',
    description: 'Test event',
    category: 'Hackathon',
    date: start.today,
    end: start.today,
    image: 'team',
    closed: false,
    url: 'https://example.org/',
  };
  async function add(title, attrs = {}) {
    const state = await admin('external', { ...listing, ...attrs, title });
    return state.events.find((e) => e.title === title).id;
  }
  const proof = 'https://example.org/proof';
  const future = await add('Future', { date: '2099-01-01', end: '2099-01-02' });
  const concert = await add('Concert', { category: 'Cultural Fest' });
  for (const event of [future, concert]) await student('requestCredits', { event, proof }, 400);
  for (const [index, amount] of [10, 10, 3].entries()) {
    const event = await add('Test Hackathon ' + index);
    const data = { event, proof, credits: 10 };
    if (!index) await student('requestCredits', { event, proof: 'invalid' }, 400);
    let state = await student('requestCredits', data);
    let claim = state.hackathons.claims.find((c) => c.event === event);
    assert.equal(claim.credits, 0);
    assert.equal(state.hackathons.earned, 10 * index);
    assert.equal((await other()).hackathons.claims.length, 0);
    await student('requestCredits', data, 409);
    if (!index) {
      await student('reviewCredits', { id: claim.id, status: 'approved', credits: 10 }, 403);
      await admin('reviewCredits', { id: claim.id, status: 'approved', credits: 11 }, 400);
      await admin('reviewCredits', { id: claim.id, status: 'rejected' });
      assert.equal((await student()).hackathons.earned, 0);
      state = await student('requestCredits', { event, proof: proof + '2' });
      claim = state.hackathons.claims.find((c) => c.event === event);
    }
    const approval = { id: claim.id, status: 'approved', credits: amount };
    await admin('reviewCredits', approval);
    await admin('reviewCredits', approval, 409);
    await student('requestCredits', data, 409);
    const { hackathons } = await student();
    assert.equal(hackathons.earned, [10, 20, 23][index]);
    assert.equal(hackathons.percentage, [50, 100, 100][index]);
    assert.equal(hackathons.remaining, index ? 0 : 10);
    assert.equal(hackathons.awards.length, index + 1);
    assert.equal((await other()).hackathons.earned, 0);
  }
});
