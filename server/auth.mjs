import { z } from 'zod';
import nodemailer from 'nodemailer';
import {
  account,
  atomic,
  digest,
  ensure,
  get,
  hash,
  notify,
  one,
  resetCode,
  run,
  today,
  token,
  uid,
  verify,
} from './db.mjs';
const email = z.string().trim().toLowerCase().pipe(z.email().max(254));
const password = z.string().min(8, 'Use at least 8 characters.').max(128);
const field = z.string().trim().min(2).max(100);
const profile = z.object({
  fullName: field,
  collegeName: field,
  department: field,
  studentId: field.optional(),
  yearOfStudy: field.optional(),
});
const mailer = process.env.SMTP_URL ? nodemailer.createTransport(process.env.SMTP_URL) : null;
const secure = process.env.COOKIE_SECURE === 'true';
export const key = (req) =>
  digest(req.headers.cookie?.match(/(?:^|; *)campus=([a-f0-9]{64})(?:;|$)/)?.[1] || '');
export const current = (req) =>
  account(
    one(
      'SELECT u.* FROM users u JOIN sessions s ON s.user=u.id WHERE s.key=? AND s.expires>? AND u.suspended=0',
      key(req),
      Date.now(),
    ),
  );
function session(req, res, user) {
  const raw = token(),
    ttl = user ? 604800 : 0;
  run('DELETE FROM sessions WHERE key=? OR expires<=?', key(req), Date.now());
  if (user) run('INSERT INTO sessions VALUES(?,?,?)', digest(raw), user.id, Date.now() + ttl * 1000);
  res.setHeader(
    'Set-Cookie',
    `campus=${raw}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${ttl}${secure ? '; Secure' : ''}`,
  );
  return user;
}
export async function auth(action, body, req, res) {
  if (action === 'logout') return session(req, res, null);
  if (action === 'password') {
    const user = current(req);
    ensure(user, 'Log in first.', 401);
    const stored = one('SELECT password FROM users WHERE id=?', user.id).password;
    ensure(
      await verify(password.parse(body.oldPassword), stored),
      'Your current password does not match.',
      400,
    );
    const updated = await hash(password.parse(body.password));
    return atomic(() => {
      ensure(
        current(req)?.id === user.id &&
          run(
            'UPDATE users SET password=?, reset=NULL,expires=NULL WHERE id=? AND password=?',
            updated,
            user.id,
            stored,
          ).changes,
        'Please log in again.',
        401,
      );
      run('DELETE FROM sessions WHERE user=?', user.id);
      return session(req, res, user);
    });
  }
  const address = email.parse(body.email);
  const row = one('SELECT * FROM users WHERE email=?', address);
  const settings = get('settings');
  if (action === 'forgot') {
    if (row && mailer) {
      const code = resetCode(row.id);
      try {
        await mailer.sendMail({
          from: process.env.MAIL_FROM,
          to: address,
          subject: 'CampusSync password reset',
          text: 'Your single-use reset code is ' + code + '. It expires in 15 minutes.',
        });
      } catch {
        console.error('Reset email delivery failed. Check SMTP settings.');
      }
    }
    return current(req);
  }
  const pass = password.parse(body.password);
  if (action === 'reset') {
    const reset = digest(field.parse(body.code));
    const stored = await hash(pass);
    atomic(() => {
      ensure(
        row &&
          run(
            'UPDATE users SET password=?,reset=NULL,expires=NULL WHERE id=? AND reset=? AND expires>?',
            stored,
            row.id,
            reset,
            Date.now(),
          ).changes,
        'Invalid or expired reset code.',
        400,
      );
      run('DELETE FROM sessions WHERE user=?', row.id);
    });
    return session(req, res, null);
  }
  if (action === 'register') {
    const role = z.enum(['student', 'coordinator']).parse(body.role);
    ensure(settings[role + 'Registration'], 'Registration is paused for this role.');
    const data = { ...profile.parse(body), joinedDate: today() };
    if (role === 'student')
      ensure(data.studentId && data.yearOfStudy, 'Student ID and year of study are required.', 400);
    const stored = await hash(pass),
      id = uid();
    return atomic(() => {
      ensure(get('settings')[role + 'Registration'], 'Registration is paused for this role.');
      ensure(
        run(
          'INSERT OR IGNORE INTO users(id,email,role,profile,password) VALUES(?,?,?,?,?)',
          id,
          address,
          role,
          JSON.stringify(data),
          stored,
        ).changes,
        'An account already uses this email.',
        409,
      );
      if (role === 'coordinator' && body.clubName) {
        const name = field.parse(body.clubName);
        ensure(
          !one(
            "SELECT id FROM records WHERE kind='club' AND lower(json_extract(body,'$.name'))=lower(?)",
            name,
          ),
          'This club name is already in use.',
          409,
        );
        const club = {
          id: uid(),
          name,
          owner: id,
          coordinator: data.fullName,
          category: 'Technology',
          description: 'Student community at ' + data.collegeName,
          schedule: 'To be announced',
          venue: data.collegeName,
          status: 'pending',
          open: true,
          image: 'team',
        };
        run('INSERT INTO records VALUES(?,?,?)', club.id, 'club', JSON.stringify(club));
        notify('campus', name + ' needs club approval.');
      }
      notify(id, 'Welcome to CampusSync, ' + data.fullName + '!');
      const user = account(one('SELECT * FROM users WHERE id=?', id));
      return session(req, res, get('settings')[role + 'Login'] ? user : null);
    });
  }
  ensure(action === 'login', 'Unknown request.', 404);
  ensure(await verify(pass, row?.password), 'Incorrect email or password.', 401);
  const fresh = one('SELECT * FROM users WHERE id=?', row.id);
  ensure(fresh && fresh.password === row.password && !fresh.suspended, 'Account unavailable.');
  ensure((fresh.role === 'admin') === !!body.admin, 'Use the correct sign-in portal for your account.');
  ensure(
    fresh.role === 'admin' || get('settings')[fresh.role + 'Login'],
    'Login has been paused by the administrator.',
  );
  return session(req, res, account(fresh));
}
export const emailRecovery = !!mailer;
export function updateProfile(user, body) {
  const data = profile.parse(body);
  if (user.role === 'student')
    ensure(data.studentId && data.yearOfStudy, 'Student ID and year of study are required.', 400);
  run(
    'UPDATE users SET profile=? WHERE id=?',
    JSON.stringify({ ...data, joinedDate: user.joinedDate }),
    user.id,
  );
}
