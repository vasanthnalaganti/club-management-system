import { z } from 'zod';
import { hash, one, resetCode, run, today, uid, token } from './db.mjs';
const [, , action, input] = process.argv;
const email = z.email().parse((input || 'admin@campussync.local').trim().toLowerCase());
const row = one('SELECT * FROM users WHERE email=?', email);
if (action === 'reset' && row) {
  console.log('Single-use password reset code, valid for 15 minutes:', resetCode(row.id));
} else if ((action === 'create' || !action) && !row) {
  const password = token().slice(0, 22);
  run(
    'INSERT INTO users(id,email,role,profile,password) VALUES(?,?,?,?,?)',
    uid(),
    email,
    'admin',
    JSON.stringify({ fullName: 'Administrator', department: 'Administration', joinedDate: today() }),
    await hash(password),
  );
  console.log('Sign in at /admin/login as', email, 'with this generated password:', password);
} else {
  console.error(
    'Use npm run admin -- create email@example.com for a NEW admin or npm run admin -- reset email@example.com for an existing user.',
  );
  process.exitCode = 1;
}
