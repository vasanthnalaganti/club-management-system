import { FormEvent, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useApp } from '../services/AppContext';
import { UserAccount } from '../types';
import { YEARS_OF_STUDY } from '../services/options';

export function ProfileFields({ student, user }: { student: boolean; user?: UserAccount }) {
  return (
    <>
      <label>
        Full name
        <input
          name="fullName"
          autoComplete="name"
          defaultValue={user?.fullName}
          minLength={2}
          required
        />
      </label>
      <label>
        College or university
        <input name="collegeName" defaultValue={user?.collegeName} required minLength={2} />
      </label>
      <label>
        Department
        <input name="department" defaultValue={user?.department} required minLength={2} />
      </label>
      {student ? (
        <div className="duo">
          <label>
            Student ID
            <input name="studentId" defaultValue={user?.studentId} required minLength={2} />
          </label>
          <label>
            Year of study
            <select name="yearOfStudy" defaultValue={user?.yearOfStudy} required>
              {YEARS_OF_STUDY.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
          </label>
        </div>
      ) : (
        !user && (
          <label>
            Club name (optional)
            <input name="clubName" minLength={2} placeholder="Submit a club for approval" />
          </label>
        )
      )}
    </>
  );
}
export const fields = (form: HTMLFormElement) =>
  Object.fromEntries(new FormData(form).entries()) as Record<string, string>;
export function AuthPage() {
  const { pathname, search } = useLocation(),
    go = useNavigate(),
    params = new URLSearchParams(search);
  const { user, call, busy, emailRecovery, settings } = useApp();
  const register = pathname === '/register',
    forgot = pathname === '/forgot-password',
    admin = pathname === '/admin/login';
  const [reset, setReset] = useState(!emailRecovery),
    [show, toggle] = useState(false),
    [student, choose] = useState(params.get('role') !== 'coordinator');
  const role = student ? 'student' : 'coordinator';
  const title = forgot
    ? 'Reset password'
    : register
      ? 'Create account'
      : admin
        ? 'Admin login'
        : 'Welcome back';
  const next = params.get('next') || '';
  const redirect = /^\/(events|clubs|dashboard|saved)([?].*)?$/.test(next) ? next : '/dashboard';
  const follow = next ? '?next=' + encodeURIComponent(redirect) : '';
  const disabled = register && !settings[student ? 'studentRegistration' : 'coordinatorRegistration'];
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = fields(e.currentTarget);
    if (forgot) {
      if (
        await call(
          reset ? 'reset' : 'forgot',
          data,
          reset ? 'Password changed' : 'If your account exists, check your inbox.',
        )
      ) {
        if (reset) go('/login');
        else setReset(true);
      }
      return;
    }
    const result = await call(
      register ? 'register' : 'login',
      { ...data, role, admin },
      register ? 'Account created' : 'Signed in',
    );
    if (!result) return;
    if (!result.user) {
      go('/login');
      return;
    }
    const url = new URL(redirect, location.origin);
    const id = url.searchParams.get('event');
    if (id && url.searchParams.has('save')) {
      await call('save', { id, value: true }, 'Event saved');
      url.searchParams.delete('save');
    }
    go(url.pathname + url.search, { replace: true });
  }
  return (
    <section className="auth panel">
      <h1>{title}</h1>
      {user && !forgot ? (
        <div className="flow">
          <p>Signed in as {user.email}</p>
          <Link to="/dashboard" className="btn">
            Open dashboard
          </Link>
          <button className="textlink" onClick={() => call('logout')}>
            Log out to switch accounts
          </button>
        </div>
      ) : (
        <>
          <p>
            {forgot
              ? emailRecovery
                ? 'Use the single-use code sent to your account email.'
                : 'Ask your campus administrator for a single-use reset code. Codes expire after 15 minutes.'
              : admin
                ? 'For campus administrators only.'
                : register
                  ? 'Join your campus community.'
                  : 'Log in with your student or coordinator account.'}
          </p>
          {forgot && settings.contact && (
            <a className="textlink" href={'mailto:' + settings.contact}>
              Contact your administrator
            </a>
          )}
          <form onSubmit={submit} className="form">
            {register && (
              <>
                <div className="chips">
                  {['Student', 'Coordinator'].map((r, i) => (
                    <button
                      type="button"
                      key={r}
                      className={student === (i === 0) ? 'on' : ''}
                      onClick={() => choose(i === 0)}
                    >
                      {r}
                    </button>
                  ))}
                </div>
                {disabled ? (
                  <p>Registration for this role is paused.</p>
                ) : (
                  <ProfileFields student={student} />
                )}
              </>
            )}
            <label>
              Email address
              <input
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@college.edu"
                required
              />
            </label>
            {forgot && reset && (
              <label>
                Reset code
                <input name="code" required autoComplete="one-time-code" />
              </label>
            )}
            {(!forgot || reset) && (
              <label>
                {forgot ? 'New password' : 'Password'}
                <span className="password">
                  <input
                    name="password"
                    type={show ? 'text' : 'password'}
                    minLength={8}
                    maxLength={128}
                    placeholder="At least 8 characters"
                    autoComplete={register || forgot ? 'new-password' : 'current-password'}
                    required
                  />
                  <button
                    type="button"
                    aria-label={show ? 'Hide password' : 'Show password'}
                    onClick={() => toggle(!show)}
                  >
                    {show ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </span>
              </label>
            )}
            {!register && !forgot && (
              <Link to="/forgot-password" className="textlink">
                Forgot password?
              </Link>
            )}
            <button className="btn" disabled={busy || disabled}>
              {forgot
                ? reset
                  ? 'Update password'
                  : 'Email reset code'
                : register
                  ? 'Create account'
                  : 'Log in'}{' '}
              <ArrowRight size={17} />
            </button>
          </form>
          {forgot && emailRecovery && (
            <button className="textlink" onClick={() => setReset(!reset)}>
              {reset ? 'Request another code' : 'I have a code'}
            </button>
          )}
          <p>
            {register || forgot || admin ? (
              <Link className="textlink" to={'/login' + follow}>
                Back to login
              </Link>
            ) : (
              <>
                New to CampusSync?{' '}
                <Link className="textlink" to={'/register' + follow}>
                  Create account
                </Link>
              </>
            )}
          </p>
          {!register && !forgot && !admin && (
            <Link className="textlink" to="/admin/login">
              Admin login
            </Link>
          )}
        </>
      )}
    </section>
  );
}
