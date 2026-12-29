import { useState, useEffect } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { RefreshCw, ArrowRight, Printer, Check } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useApp } from '../services/AppContext';
import { CampusEvent, Club, UserAccount } from '../types';
import { AdminCreditManager } from '../components/credits/AdminCreditManager';
import { CourseProgressSection } from '../components/credits/CourseProgressSection';
import { SemesterBreakdown } from '../components/credits/SemesterBreakdown';
import { CreditHistorySection } from '../components/credits/CreditHistorySection';
import { CreditSummaryCards } from '../components/credits/CreditSummaryCards';
import { calculateCreditSummary } from '../services/creditService';
import { ProfileFields, fields } from './AuthPage';
import { ClubGrid } from './ExploreClubsPage';
import { EventGrid, when } from './EventsPage';
import { Management, Reports, Settings, Accounts, ExternalListings } from './Management';
import { Modal } from '../components/ui/Modal';

import {
  HackathonGoal,
  HackathonCredits,
  ReviewHackathons,
} from '../components/credits/HackathonCredits';
function Credits() {
  const { accounts, user, program, history, plans, hackathons } = useApp();
  const [student, set] = useState('');
  const plan = plans.find((p) => p.id === 'plan-' + student) || program;
  const summary = calculateCreditSummary(program);
  if (user?.role === 'admin')
    return (
      <>
        <ReviewHackathons />
        <label className="panel flow">
          Editing credit plan
          <select className="field" value={student} onChange={(e) => set(e.target.value)}>
            <option value="">Default plan for all students</option>
            {accounts
              .filter((a) => a.role === 'student')
              .map((a) => (
                <option key={a.id} value={a.id}>
                  {a.fullName} · {a.email}
                </option>
              ))}
          </select>
          <p>
            Choose a student to save individual results. Changes to the default apply to everyone without
            an individual plan.
          </p>
        </label>
        <AdminCreditManager key={student + plan.updatedAt} student={student} creditProgram={plan} />
      </>
    );
  return (
    <>
      {user?.role === 'student' ? (
        <HackathonCredits />
      ) : (
        <p className="note">
          Assign 1–10 credits to each campus hackathon. Attendance counts toward each student’s{' '}
          {hackathons.goal}-credit goal.
        </p>
      )}
      {program.courseName ? (
        <>
          <h2>{program.courseName}</h2>
          <CreditSummaryCards summary={summary} />
          <CourseProgressSection summary={summary} />
          <SemesterBreakdown summary={summary} />
          <CreditHistorySection history={history} />
        </>
      ) : (
        <div className="blank">The administrator hasn’t configured a course plan yet.</div>
      )}
    </>
  );
}
function Roster({ events, clubs }: { events?: CampusEvent[]; clubs?: Club[] }) {
  const { call, today } = useApp();
  const [q, set] = useState('');
  const [, tick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => tick((x) => x + 1), 10000);
    return () => clearInterval(timer);
  }, []);
  const items = clubs || events || [];
  return (
    <>
      <input
        className="field"
        type="search"
        placeholder="Search by name, email or student ID"
        value={q}
        onChange={(e) => set(e.target.value)}
      />
      {!items.length && <div className="blank">No records yet.</div>}
      {items.map((x) => {
        const people = ('name' in x ? x.members : x.registrations || []).filter((p) =>
          [p.fullName, p.studentId, p.email].join(' ').toLowerCase().includes(q.toLowerCase()),
        );
        const e = 'title' in x ? x : null;
        const code = e?.code && Number(e.until) > Date.now() ? e.code : '';
        return (
          <article className="panel flow" key={x.id}>
            <h3>
              {'name' in x ? x.name : x.title} · {x.count}
            </h3>
            {e && (
              <>
                <p>
                  {when(e)} · {e.registrations?.filter((r) => r.checked).length} checked in
                </p>
                {e.date === today && e.status === 'approved' ? (
                  <>
                    <button
                      className="btn"
                      onClick={() =>
                        call(
                          'qr',
                          { id: e.id, active: !code },
                          code ? 'Check-in closed' : 'Check-in open for 15 minutes',
                        )
                      }
                    >
                      {code ? 'Close QR check-in' : 'Start QR check-in'}
                    </button>
                    {code && (
                      <div className="flow items-center">
                        <QRCodeSVG
                          size={200}
                          value={location.origin + '/dashboard?tab=Attendance&code=' + code}
                        />
                        <strong>{code}</strong>
                        <p>Scan or enter this code before {new Date(e.until!).toLocaleTimeString()}.</p>
                      </div>
                    )}
                  </>
                ) : (
                  <p>Attendance is available on the day of an approved event.</p>
                )}
              </>
            )}
            {!people.length && <p>No matching participants.</p>}
            {people.map((p) => (
              <div key={p.id} className="person">
                <div>
                  <strong>
                    {p.fullName} · {p.studentId}
                  </strong>
                  <p>
                    {p.email} · {p.department} · {p.joined || p.date}
                  </p>
                  <p>{p.selected?.join(', ')}</p>
                </div>
                {p.checked ? (
                  <span className="status approved">
                    Present · {new Date(p.checked).toLocaleTimeString()}
                  </span>
                ) : (
                  e &&
                  e.date === today && (
                    <button
                      className="btn line"
                      onClick={() => {
                        if (confirm('Confirm attendance for ' + p.fullName + '?'))
                          void call('manual', { id: e.id, user: p.id }, 'Attendance confirmed');
                      }}
                    >
                      Check in
                    </button>
                  )
                )}
              </div>
            ))}
          </article>
        );
      })}
    </>
  );
}
function Attendance({
  events,
  user,
  certificates,
}: {
  events: CampusEvent[];
  user: UserAccount;
  certificates: boolean;
}) {
  const { call } = useApp();
  const [params, setParams] = useSearchParams();
  const [selected, set] = useState<CampusEvent>();
  const attended = events.filter((e) => e.registrations?.some((r) => r.id === user.id && r.checked));
  return (
    <>
      {!certificates && (
        <form
          className="form panel"
          onSubmit={async (x) => {
            x.preventDefault();
            const form = x.currentTarget;
            if (await call('checkin', fields(form), 'Attendance confirmed')) {
              setParams({ tab: 'Attendance' }, { replace: true });
              form.reset();
            }
          }}
        >
          <h2>Check in</h2>
          <p>Scan the organizer’s QR with your phone camera or enter the code below.</p>
          <label>
            Check-in code
            <input name="code" defaultValue={params.get('code') || ''} required />
          </label>
          <button className="btn">Confirm check-in</button>
        </form>
      )}
      {!attended.length && (
        <div className="blank">Confirmed attendance and certificates will appear here.</div>
      )}
      {attended.map((e) => (
        <article className="panel flow" key={e.id}>
          <h3>{e.title}</h3>
          <p>
            {when(e)} · {e.host} · {e.credits} credits
          </p>
          <button className="btn line" onClick={() => set(e)}>
            View certificate
          </button>
        </article>
      ))}
      {selected && (
        <Modal isOpen title="Participation certificate" onClose={() => set(undefined)}>
          <div className="certificate">
            <strong>CampusSync</strong>
            <h2>Certificate of participation</h2>
            <p>Presented to</p>
            <h2>{user.fullName}</h2>
            <p>
              for attending {selected.title} hosted by {selected.host} on {when(selected)}.
            </p>
            <small>
              {selected.id.slice(0, 8)}-{user.id.slice(0, 8)}
            </small>
          </div>
          <button className="btn mt-4" onClick={() => window.print()}>
            <Printer size={17} />
            Print or save PDF
          </button>
        </Modal>
      )}
    </>
  );
}
const tabs = {
  student: ['My events', 'My clubs', 'Attendance', 'Certificates', 'Credits'],
  coordinator: ['Clubs', 'Members', 'Events', 'Registrations', 'Reports', 'Credits'],
  admin: [
    'Accounts',
    'Clubs',
    'Members',
    'Events',
    'External listings',
    'Registrations',
    'Reports',
    'Credits',
    'Settings',
  ],
};
export function Dashboard() {
  const { user, clubs, events, call, notes, busy } = useApp();
  const [params, set] = useSearchParams();
  if (!user)
    return (
      <Navigate replace to={'/login?next=' + encodeURIComponent(location.pathname + location.search)} />
    );
  const admin = user.role === 'admin',
    student = user.role === 'student';
  const mine = events.filter(
    (e) => !e.url && (admin || e.owner === user.id || e.registrations?.some((r) => r.id === user.id)),
  );
  const groups = clubs.filter((c) => admin || c.owner === user.id || c.joined);
  const unread = notes.filter((n) => !n.seen).length;
  const sections = ['Overview', ...tabs[user.role], 'Notifications', 'Profile'];
  const tab = sections.find((t) => t === params.get('tab')) || 'Overview';
  const switchTo = (t: string) => {
    set({ tab: t });
    window.scrollTo(0, 0);
  };
  const registrations = mine.reduce((n, e) => n + e.count, 0);
  return (
    <section className="page dashboard">
      <div className="sectionTitle">
        <div>
          <p className="capitalize">{user.role} dashboard</p>
          <h1>{user.fullName}</h1>
        </div>
        <button
          disabled={busy}
          className="btn line"
          onClick={() => call('state', {}, 'Dashboard refreshed')}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>
      <div className="workspace">
        <select
          className="field sectionSelect"
          aria-label="Dashboard section"
          value={tab}
          onChange={(e) => switchTo(e.target.value)}
        >
          {sections.map((t) => (
            <option value={t} key={t}>
              {t}
              {t === 'Notifications' && unread ? ' (' + unread + ')' : ''}
            </option>
          ))}
        </select>
        <aside className="panel">
          {sections.map((t) => (
            <button className={tab === t ? 'current' : ''} onClick={() => switchTo(t)} key={t}>
              {t}
              {t === 'Notifications' && unread > 0 ? ' (' + unread + ')' : ''}
            </button>
          ))}
        </aside>
        <div className="flow min-w-0" key={tab}>
          <h2>{tab === 'Registrations' ? 'Registrations & attendance' : tab}</h2>
          {tab === 'Overview' && (
            <>
              {student && <HackathonGoal compact />}
              <div className="stats">
                {[
                  [student ? 'My clubs' : 'Clubs', groups.length],
                  [student ? 'My events' : 'Events', mine.length],
                  [
                    student ? 'Attendance' : 'Registrations',
                    student ? mine.filter((e) => e.registrations?.[0]?.checked).length : registrations,
                  ],
                ].map(([label, n]) => (
                  <button key={label} className="panel" onClick={() => switchTo(String(label))}>
                    <b>{n}</b>
                    {label}
                  </button>
                ))}
              </div>
              {student ? (
                <div className="row">
                  <Link className="btn" to="/events">
                    Find events <ArrowRight size={16} />
                  </Link>
                  <Link className="btn line" to="/clubs">
                    Explore clubs
                  </Link>
                  <Link className="btn line" to="/saved">
                    Saved events
                  </Link>
                </div>
              ) : (
                <div className="row">
                  <button className="btn" onClick={() => switchTo('Clubs')}>
                    Manage clubs · {groups.filter((c) => c.status === 'pending').length} pending
                  </button>
                  <button className="btn line" onClick={() => switchTo('Events')}>
                    Manage events · {mine.filter((e) => e.status === 'pending').length} pending
                  </button>
                </div>
              )}
            </>
          )}
          {tab === 'My events' &&
            (mine.length ? (
              <EventGrid items={mine} />
            ) : (
              <Link to="/events" className="textlink">
                Find a campus event →
              </Link>
            ))}
          {tab === 'My clubs' &&
            (groups.length ? (
              <ClubGrid items={groups} />
            ) : (
              <Link to="/clubs" className="textlink">
                Explore clubs →
              </Link>
            ))}
          {['Attendance', 'Certificates'].includes(tab) && (
            <Attendance user={user} events={mine} certificates={tab === 'Certificates'} />
          )}
          {tab === 'Credits' && <Credits />}
          {tab === 'Accounts' && <Accounts />}
          {tab === 'External listings' && <ExternalListings />}
          {tab === 'Settings' && <Settings />}
          {(tab === 'Clubs' || tab === 'Events') && (
            <Management kind={tab === 'Clubs' ? 'club' : 'event'} clubs={groups} events={mine} />
          )}
          {tab === 'Members' && <Roster clubs={groups} />}
          {tab === 'Registrations' && <Roster events={mine} />}
          {tab === 'Reports' && <Reports events={mine} />}
          {(tab === 'Notifications' || tab === 'Overview') && (
            <article className="panel flow">
              <div className="row">
                <h3>Recent activity</h3>
                {unread > 0 && (
                  <button className="textlink" onClick={() => call('read', {}, 'Notifications read')}>
                    <Check size={17} />
                    Mark all read
                  </button>
                )}
              </div>
              {!notes.length && <p>No notifications yet.</p>}
              {notes.slice(0, tab === 'Overview' ? 5 : 100).map((n) => (
                <div className="person" key={n.id}>
                  <p className={!n.seen ? 'font-semibold text-indigo-700' : ''}>{n.message}</p>
                  <small>{new Date(n.created).toLocaleString()}</small>
                </div>
              ))}
            </article>
          )}
          {tab === 'Profile' && (
            <form
              className="form panel"
              onSubmit={(e) => {
                e.preventDefault();
                void call('profile', fields(e.currentTarget), 'Profile saved');
              }}
            >
              <p>
                {user.email} · Joined {user.joinedDate}
              </p>
              <ProfileFields student={student} user={user} />
              <button className="btn">Save profile</button>
            </form>
          )}
          {tab === 'Profile' && (
            <form
              className="form panel"
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.currentTarget;
                if (await call('password', fields(form), 'Password changed')) form.reset();
              }}
            >
              <h3>Change password</h3>
              <label>
                Current password
                <input
                  name="oldPassword"
                  type="password"
                  autoComplete="current-password"
                  required
                  minLength={8}
                />
              </label>
              <label>
                New password
                <input
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  maxLength={128}
                />
              </label>
              <button className="btn">Change password</button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
