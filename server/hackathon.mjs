import { z } from 'zod';
import { all, ensure, notify, one, run, today, uid } from './db.mjs';

const goal = 20;
function eligibleEvents(events) {
  const day = today();
  return events.filter((e) => e.category === 'Hackathon' && e.status === 'approved' && e.date <= day);
}

// Recalculate from verified records so a refresh or second check-in cannot add credits.
export function hackathonState(user, campusEvents, external) {
  const student = user?.role === 'student';
  const claims =
    user?.role === 'admin'
      ? all("SELECT * FROM hackathon_claims ORDER BY status='pending' DESC,rowid DESC")
      : student
        ? all('SELECT * FROM hackathon_claims WHERE student=? ORDER BY rowid DESC', user.id)
        : [];
  const awards = [];
  if (student) {
    for (const e of campusEvents) {
      if (e.status !== 'approved' || e.category !== 'Hackathon' || !e.credits) continue;
      if (e.registrations.some((r) => r.id === user.id && r.checked)) {
        awards.push({
          event: e.id,
          title: e.title,
          date: e.date,
          credits: e.credits,
          source: 'Campus check-in',
        });
      }
    }
    for (const c of claims) {
      if (c.status === 'approved')
        awards.push({
          event: c.event,
          title: c.title,
          date: c.reviewed,
          credits: c.credits,
          source: 'External participation',
        });
    }
    awards.sort((a, b) => b.date.localeCompare(a.date));
  }
  const earned = awards.reduce((n, a) => n + a.credits, 0);
  const eligible = student
    ? eligibleEvents(external)
        .filter((e) => !claims.some((c) => c.event === e.id && c.status !== 'rejected'))
        .map(({ id, title, date }) => ({ id, title, date }))
        .sort((a, b) => b.date.localeCompare(a.date))
    : [];
  return {
    goal,
    earned,
    remaining: Math.max(0, goal - earned),
    percentage: Math.min(100, Math.floor((earned * 100) / goal)),
    awards,
    eligible,
    claims,
  };
}

export function requestCredits(student, body, external) {
  const event = eligibleEvents(external).find((e) => e.id === body.event);
  ensure(event, 'Choose a listed hackathon that has already started.', 400);
  const proof = z
    .string()
    .trim()
    .max(2048)
    .pipe(z.url({ protocol: /^https$/ }))
    .parse(body.proof);
  const url = new URL(proof);
  ensure(!url.username && !url.password, 'Use a public link without sign-in details.', 400);
  const saved = run(
    `INSERT INTO hackathon_claims(id,student,event,title,proof,submitted)
 VALUES(?,?,?,?,?,?)
 ON CONFLICT(student,event) DO UPDATE SET id=excluded.id, proof=excluded.proof, title=excluded.title,
 submitted=excluded.submitted, status='pending', reviewed=NULL, reviewer=NULL
 WHERE hackathon_claims.status='rejected'`,
    uid(),
    student,
    event.id,
    event.title,
    url.href,
    today(),
  );
  ensure(saved.changes, 'You already have a pending or approved request for this hackathon.', 409);
  notify('campus', 'Review a hackathon credit request for ' + event.title + ' under Credits.');
}

export function reviewCredits(reviewer, body) {
  const id = z.string().uuid().parse(body.id);
  const status = z.enum(['approved', 'rejected']).parse(body.status);
  const credits = status === 'approved' ? z.coerce.number().int().min(1).max(10).parse(body.credits) : 0;
  const claim = one('SELECT * FROM hackathon_claims WHERE id=?', id);
  ensure(claim?.status === 'pending', 'This credit request is no longer pending.', 409);
  run(
    'UPDATE hackathon_claims SET status=?, credits=?, reviewer=?, reviewed=? WHERE id=?',
    status,
    credits,
    reviewer,
    today(),
    id,
  );
  notify(
    claim.student,
    credits
      ? claim.title + ' earned you ' + credits + ' hackathon credit' + (credits === 1 ? '' : 's') + '.'
      : claim.title + ' credit request declined. You can submit new proof under Credits.',
  );
}
