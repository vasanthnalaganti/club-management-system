import { z } from 'zod';
import { randomBytes } from 'node:crypto';
import { hackathonState, requestCredits, reviewCredits } from './hackathon.mjs';
import { catalog } from './catalog.mjs';
import { account, all, ensure, get, list, notify, one, run, save, today, uid } from './db.mjs';
import { emailRecovery, updateProfile } from './auth.mjs';

const field = z.string().trim().min(1).max(160);
const description = z.string().trim().min(3).max(2400);
const clubSchema = z.object({
  name: field,
  category: z.enum([
    'Technology',
    'Cultural',
    'Sports',
    'Robotics & AI',
    'Literary',
    'Community Service',
    'Photography & Media',
  ]),
  description,
  venue: field,
  schedule: field,
  open: z.boolean(),
  expectedMembers: z.coerce.number().int().nonnegative().optional(),
});
const eventSchema = z.object({
  title: field,
  category: z.enum([
    'Cultural Fest',
    'Hackathon',
    'Workshop',
    'Seminar',
    'Competition',
    'Networking',
    'Sports Meet',
  ]),
  date: z.iso.date(),
  time: field,
  venue: field,
  description,
  clubId: field,
  capacity: z.coerce.number().int().min(1).max(100000),
  group: z.enum(['Group 2', 'Group 3', 'Hackathon']),
  credits: z.coerce.number().int().min(0).max(10),
  subEvents: z.array(field).max(50),
});
const credit = z.number().min(0).max(10000);
const programSchema = z.object({
  courseName: field,
  academicYear: field,
  department: field,
  totalRequiredCredits: credit,
  semesters: z.array(
    z.object({
      semesterNumber: z.number().int().positive(),
      label: field,
      academicTerm: field,
      requiredCredits: credit,
      subjects: z.array(
        z.object({
          id: field,
          code: field,
          title: field,
          category: field,
          status: z.enum(['completed', 'in_progress', 'pending']),
          credits: credit,
          completedDate: z.iso.date().optional(),
        }),
      ),
    }),
  ),
});
const empty = {
  id: 'program',
  courseName: '',
  academicYear: '',
  department: '',
  semesters: [],
  totalRequiredCredits: 0,
  updatedAt: '',
  updatedBy: '',
};
function externalEvents(includePast = false) {
  const updates = list('external');
  return [...updates, ...catalog.filter((e) => !updates.some((x) => x.id === e.id))].filter(
    (e) => !e.hidden && (includePast || e.end >= today()),
  );
}
const activeCode = (e) => (e.until > Date.now() ? e.code : undefined);
const isOwner = (u, record) => !!u && (u.role === 'admin' || u.id === record.owner);
const memberInfo = (row) => {
  const a = account(row);
  return {
    id: a.id,
    fullName: a.fullName,
    email: a.email,
    studentId: a.studentId,
    department: a.department,
    joined: row.joined,
  };
};
export function snapshot(user) {
  const admin = user?.role === 'admin',
    id = user?.id ?? '',
    settings = get('settings');
  const clubs = list('club')
    .filter((c) => c.status === 'approved' || isOwner(user, c))
    .map((c) => {
      const members = all(
        'SELECT u.id,u.email,u.profile,m.joined FROM members m JOIN users u ON u.id=m.user WHERE club=?',
        c.id,
      );
      return {
        ...c,
        count: members.length,
        joined: members.some((m) => m.id === id),
        members: isOwner(user, c) ? members.map(memberInfo) : [],
      };
    });
  const events = list('event')
    .filter((e) => e.status === 'approved' || isOwner(user, e))
    .map((e) => {
      const manager = isOwner(user, e);
      const rows = all('SELECT * FROM registrations WHERE event=?', e.id);
      return {
        ...e,
        code: manager ? activeCode(e) : undefined,
        host: clubs.find((c) => c.id === e.clubId)?.name || e.host,
        count: rows.length,
        registrations: rows
          .filter((r) => manager || r.user === id)
          .map((r) => ({ ...JSON.parse(r.details), id: r.user, checked: r.checked })),
      };
    });
  const target = admin ? 'program' : 'plan-' + id;
  const program = user ? get(target) || get('program') || empty : empty;
  const history = user
    ? list('history')
        .filter((h) => h.target === program.id)
        .slice(0, 40)
    : [];
  return {
    user,
    clubs,
    hackathons: hackathonState(user, events, externalEvents(true)),
    events: [...events, ...externalEvents()].sort((a, b) => a.date.localeCompare(b.date)),
    today: today(),
    saved: all('SELECT event FROM saves WHERE user=?', id).map((r) => r.event),
    notes: all('SELECT * FROM notes WHERE user=? ORDER BY rowid DESC LIMIT 100', id),
    emailRecovery,
    settings,
    program,
    history,
    accounts: admin
      ? all("SELECT id,profile,email,role,suspended FROM users WHERE role!='admin'").map(account)
      : [],
    plans: admin ? list('plan') : [],
  };
}
function record(id, kind) {
  const row = one('SELECT body FROM records WHERE id=? AND kind=?', field.parse(id), kind);
  ensure(row, 'This ' + kind + ' is unavailable.', 404);
  return JSON.parse(row.body);
}
function mark(event, id) {
  ensure(
    event.status === 'approved' && event.date === today(),
    'Attendance is available on the event date only.',
    409,
  );
  ensure(
    run(
      'UPDATE registrations SET checked=? WHERE event=? AND user=? AND checked IS NULL',
      new Date().toISOString(),
      event.id,
      id,
    ).changes,
    'Registration missing or already checked in.',
    409,
  );
  notify(id, 'Attendance confirmed for ' + event.title + '. Your certificate is ready.');
}
export function change(action, b, user) {
  ensure(user, 'Please sign in to continue.', 401);
  const { id, role } = user,
    admin = role === 'admin',
    student = role === 'student',
    organizer = admin || role === 'coordinator';
  const settings = get('settings');
  switch (action) {
    case 'requestCredits':
      ensure(student);
      return requestCredits(id, b, externalEvents(true));
    case 'reviewCredits':
      ensure(admin);
      return reviewCredits(id, b);
    case 'profile':
      return updateProfile(user, b);
    case 'read':
      return run('UPDATE notes SET seen=1 WHERE user=?', id);
    case 'settings': {
      ensure(admin);
      const data = z
        .object({
          studentLogin: z.boolean(),
          coordinatorLogin: z.boolean(),
          studentRegistration: z.boolean(),
          coordinatorRegistration: z.boolean(),
          contact: z.union([z.email(), z.literal('')]),
        })
        .parse(b);
      save('settings', { ...settings, ...data });
      for (const r of ['student', 'coordinator'])
        if (!data[r + 'Login'])
          run('DELETE FROM sessions WHERE user IN (SELECT id FROM users WHERE role=?)', r);
      return;
    }
    case 'account': {
      ensure(admin);
      const target = field.parse(b.id);
      ensure(one("SELECT id FROM users WHERE role!='admin' AND id=?", target));
      if (b.remove === true) {
        ensure(
          !list('club').some((c) => c.owner === target),
          'Remove this coordinator’s clubs before deleting their account.',
          409,
        );
        run(
          "DELETE FROM records WHERE kind='history' AND json_extract(body,'$.target')=?",
          'plan-' + target,
        );
        run("DELETE FROM records WHERE kind='plan' AND id=?", 'plan-' + target);
        return run('DELETE FROM users WHERE id=?', target);
      }
      run('UPDATE users SET suspended=? WHERE id=?', Number(z.boolean().parse(b.suspended)), target);
      if (b.suspended) run('DELETE FROM sessions WHERE user=?', target);
      return;
    }
    case 'program': {
      ensure(admin);
      const target = b.student ? 'plan-' + field.parse(b.student) : 'program';
      if (b.student) ensure(one("SELECT id FROM users WHERE id=? AND role='student'", b.student));
      if (b.reset) {
        run('DELETE FROM records WHERE id=?', target);
        run("DELETE FROM records WHERE kind='history' AND json_extract(body,'$.target')=?", target);
        return;
      }
      const data = programSchema.parse(b.program);
      const previous = get(target) || get('program') || empty;
      const completed = (p) =>
        p.semesters.flatMap((sem) => sem.subjects.filter((s) => s.status === 'completed'));
      const before = completed(previous);
      const earned = data.semesters
        .flatMap((s) => s.subjects)
        .reduce((n, s) => n + (s.status === 'completed' ? s.credits : 0), 0);
      ensure(earned <= data.totalRequiredCredits, 'Earned credits exceed the course target.', 400);
      for (const sub of completed(data)) {
        const existing = before.find((s) => s.id === sub.id);
        sub.completedDate = existing?.completedDate || today();
        if (!existing)
          save('history', {
            id: uid(),
            target,
            date: today(),
            type: 'credit_earned',
            title: sub.title,
            subtitle: sub.code,
            creditsDelta: sub.credits,
          });
      }
      save(b.student ? 'plan' : 'program', {
        ...data,
        id: target,
        updatedBy: user.fullName,
        updatedAt: new Date().toISOString(),
      });
      save('history', {
        id: uid(),
        target,
        date: today(),
        type: 'config_updated',
        title: data.courseName,
        subtitle: earned + ' of ' + data.totalRequiredCredits + ' credits completed',
      });
      if (b.student) notify(b.student, 'Your course credits have been updated.');
      return;
    }
    case 'external': {
      ensure(admin);
      const current = b.id ? externalEvents().find((e) => e.id === b.id) : null;
      ensure(!b.id || current, 'Listing unavailable.', 404);
      if (current && b.remove === true) {
        save('external', { id: current.id, hidden: true });
        run('DELETE FROM saves WHERE event=?', current.id);
        return;
      }
      const data = z
        .object({
          title: field,
          description,
          host: field,
          city: field,
          category: z.enum(['Hackathon', 'Cultural Fest', 'Competition']),
          date: z.iso.date(),
          end: z.iso.date(),
          url: z.url({ protocol: /^https$/ }),
          closed: z.boolean(),
          image: z.enum(['team', 'dance', 'code', 'jaipur', 'robot', 'festival', 'band']),
        })
        .parse(b);
      ensure(data.end >= data.date && data.end >= today(), 'Choose a valid end date.', 400);
      return save('external', { ...data, id: current?.id || uid(), status: 'approved' });
    }
    case 'save': {
      const event = externalEvents().find((e) => e.id === b.id) || record(b.id, 'event');
      ensure(event.status === 'approved');
      return run(
        b.value === true
          ? 'INSERT OR IGNORE INTO saves VALUES(?,?)'
          : 'DELETE FROM saves WHERE event=? AND user=?',
        event.id,
        id,
      );
    }
    case 'join': {
      const c = record(b.id, 'club');
      ensure(student && c.status === 'approved');
      if (!b.value) return run('DELETE FROM members WHERE club=? AND user=?', c.id, id);
      ensure(c.open, 'Recruitment is closed.', 409);
      run('INSERT OR IGNORE INTO members VALUES(?,?,?)', c.id, id, today());
      notify(id, 'You joined ' + c.name + '.');
      return;
    }
    case 'club': {
      ensure(organizer);
      const c = b.id ? record(b.id, 'club') : null;
      ensure(!c || isOwner(user, c));
      const data = clubSchema.parse(b);
      ensure(
        !list('club').some((x) => x.id !== c?.id && x.name.toLowerCase() === data.name.toLowerCase()),
        'This club name is already in use.',
        409,
      );
      const status = admin
        ? 'approved'
        : c?.status === 'approved' && c.name === data.name && c.description === data.description
          ? 'approved'
          : 'pending';
      ensure(
        status === 'approved' ||
          !list('event').some((e) => e.clubId === c?.id && e.status === 'approved'),
        'Contact an administrator to edit published club details with approved events.',
        409,
      );
      save('club', {
        id: c?.id || uid(),
        owner: c?.owner || id,
        coordinator: c?.coordinator || user.fullName,
        ...data,
        status,
        image:
          { Cultural: 'dance', Literary: 'jaipur', 'Robotics & AI': 'robot' }[data.category] || 'team',
      });
      if (status === 'pending') notify('campus', data.name + ' needs club approval.');
      return;
    }
    case 'event': {
      ensure(organizer);
      const data = eventSchema.parse(b),
        c = record(data.clubId, 'club');
      ensure(isOwner(user, c) && c.status === 'approved');
      ensure(data.date >= today(), 'Choose today or a future date.', 400);
      ensure(data.category !== 'Hackathon' || data.credits >= 1, 'Hackathons need 1–10 credits.', 400);
      const hack = data.category === 'Hackathon';
      ensure(hack || data.group !== 'Hackathon', 'Choose a non-credit group.', 400);
      const existing = b.id ? record(b.id, 'event') : null;
      ensure(!existing || isOwner(user, existing));
      if (existing)
        ensure(
          !one('SELECT user FROM registrations WHERE event=?', existing.id),
          'Events with registrations cannot be changed.',
          409,
        );
      save('event', {
        ...data,
        group: hack ? 'Hackathon' : data.group,
        credits: hack ? data.credits : 0,
        id: existing?.id || uid(),
        owner: c.owner,
        host: c.name,
        status: admin ? 'approved' : 'pending',
        image: hack ? 'code' : data.category === 'Cultural Fest' ? 'band' : 'team',
      });
      if (!admin) notify('campus', data.title + ' needs event approval.');
      return;
    }
    case 'review':
    case 'delete': {
      const kind = z.enum(['club', 'event']).parse(b.kind),
        item = record(b.id, kind);
      ensure(admin || (action === 'delete' && isOwner(user, item)));
      if (kind === 'club' && (action === 'delete' || b.status !== 'approved'))
        ensure(!list('event').some((e) => e.clubId === item.id), 'Remove the club’s events first.', 409);
      if (kind === 'event')
        ensure(
          !one('SELECT user FROM registrations WHERE event=?', item.id),
          'This event already has registrations.',
          409,
        );
      if (action === 'delete') {
        run('DELETE FROM saves WHERE event=?', item.id);
        return run('DELETE FROM records WHERE id=?', item.id);
      }
      const status = z.enum(['approved', 'rejected', 'pending']).parse(b.status);
      if (kind === 'event' && status === 'approved')
        ensure(
          get(item.clubId)?.status === 'approved' && item.date >= today(),
          'Check the club approval and event date first.',
          409,
        );
      save(kind, { ...item, status });
      notify(item.owner, (item.title || item.name) + ' is now ' + status + '.');
      return;
    }
    case 'registerEvent':
    case 'cancel': {
      const e = record(b.id, 'event');
      ensure(student && e.status === 'approved');
      ensure(e.date >= today(), 'This event has ended.', 409);
      if (action === 'cancel') {
        ensure(
          run('DELETE FROM registrations WHERE event=? AND user=? AND checked IS NULL', e.id, id)
            .changes,
          'You cannot cancel after check-in.',
          409,
        );
        notify(id, 'Registration cancelled for ' + e.title + '.');
        return;
      }
      ensure(
        one('SELECT COUNT(*) n FROM registrations WHERE event=?', e.id).n < e.capacity,
        'No seats left.',
        409,
      );
      const selected = z.array(field).max(50).parse(b.selected);
      ensure(!e.subEvents.length || selected.length, 'Select a sub-event.', 400);
      ensure(selected.every((s) => e.subEvents.includes(s)));
      const details = {
        fullName: user.fullName,
        studentId: user.studentId,
        email: user.email,
        department: user.department,
        collegeName: user.collegeName,
        selected,
        date: today(),
      };
      ensure(
        run(
          'INSERT OR IGNORE INTO registrations(event,user,details) VALUES(?,?,?)',
          e.id,
          id,
          JSON.stringify(details),
        ).changes,
        'Already registered.',
        409,
      );
      notify(id, 'Your seat is confirmed for ' + e.title + '.');
      return;
    }
    case 'qr':
    case 'manual': {
      const e = record(b.id, 'event');
      ensure(isOwner(user, e) && e.status === 'approved');
      if (action === 'manual') return mark(e, field.parse(b.user));
      ensure(e.date === today(), 'Activate check-in on the event date.', 409);
      return save('event', {
        ...e,
        code: b.active ? randomBytes(5).toString('hex') : undefined,
        until: b.active ? Date.now() + 900000 : 0,
      });
    }
    case 'checkin': {
      ensure(student);
      const code = field.parse(b.code).toLowerCase();
      const event = list('event').find((e) => activeCode(e) === code);
      ensure(event, 'Invalid or expired check-in code.', 400);
      return mark(event, id);
    }
    default:
      ensure(false, 'Unknown action.', 404);
  }
}
