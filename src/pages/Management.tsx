import { useState } from 'react';
import { Plus, Trash2, Download } from 'lucide-react';
import { useApp } from '../services/AppContext';
import { CampusEvent, Club } from '../types';
import { Modal } from '../components/ui/Modal';
import { fields } from './AuthPage';
import { when } from './EventsPage';

function Editor({
  item,
  clubs,
  kind,
  close,
}: {
  item?: Club | CampusEvent;
  clubs: Club[];
  kind: 'club' | 'event';
  close: () => void;
}) {
  const c = item && 'name' in item ? item : undefined,
    e = item && 'title' in item ? item : undefined;
  const { user, today, call, busy } = useApp();
  const [category, set] = useState(item?.category || (kind === 'club' ? 'Technology' : 'Hackathon'));
  const categories =
    kind === 'club'
      ? [
          'Technology',
          'Cultural',
          'Sports',
          'Robotics & AI',
          'Literary',
          'Community Service',
          'Photography & Media',
        ]
      : [
          'Hackathon',
          'Cultural Fest',
          'Workshop',
          'Seminar',
          'Competition',
          'Networking',
          'Sports Meet',
        ];
  return (
    <Modal isOpen onClose={close} title={(item ? 'Edit ' : 'Create ') + kind}>
      <form
        className="form"
        onSubmit={async (x) => {
          x.preventDefault();
          const data = fields(x.currentTarget);
          const body =
            kind === 'club'
              ? { ...data, open: !!data.open }
              : {
                  ...data,
                  subEvents: [
                    ...new Set(
                      data.sessions
                        .split('\n')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    ),
                  ],
                  credits: data.credits || 0,
                  group: data.group || 'Hackathon',
                };
          if (
            await call(
              kind,
              { ...body, id: item?.id },
              user?.role === 'admin' ? 'Published' : 'Submitted for review',
            )
          )
            close();
        }}
      >
        {kind === 'event' && (
          <label>
            Host club
            <select name="clubId" defaultValue={e?.clubId} required>
              {clubs.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          {kind === 'club' ? 'Club name' : 'Event title'}
          <input required name={kind === 'club' ? 'name' : 'title'} defaultValue={c?.name || e?.title} />
        </label>
        <label>
          Category
          <select name="category" value={category} onChange={(x) => set(x.target.value)}>
            {categories.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Description
          <textarea
            name="description"
            required
            minLength={3}
            maxLength={2400}
            defaultValue={item?.description}
          />
        </label>
        <label>
          Venue
          <input required name="venue" defaultValue={item?.venue} />
        </label>
        {kind === 'club' ? (
          <>
            <div className="duo">
              <label>
                Meeting schedule
                <input required name="schedule" defaultValue={c?.schedule} />
              </label>
              <label>
                Expected members
                <input
                  type="number"
                  min={0}
                  name="expectedMembers"
                  defaultValue={c?.expectedMembers || 0}
                />
              </label>
            </div>
            <div>
              <label className="row">
                <input name="open" type="checkbox" defaultChecked={c?.open ?? true} />
                Accept new members
              </label>
            </div>
          </>
        ) : (
          <>
            <div className="duo">
              <label>
                Date
                <input name="date" type="date" min={today} defaultValue={e?.date} required />
              </label>
              <label>
                Start time (IST)
                <input name="time" type="time" defaultValue={e?.time} required />
              </label>
            </div>
            <div className="duo">
              <label>
                Capacity
                <input
                  name="capacity"
                  required
                  type="number"
                  min={1}
                  max={100000}
                  defaultValue={e?.capacity || 50}
                />
              </label>
              {category === 'Hackathon' ? (
                <label>
                  Hackathon credits
                  <input
                    required
                    name="credits"
                    type="number"
                    min={1}
                    max={10}
                    defaultValue={e?.credits || 1}
                  />
                </label>
              ) : (
                <label>
                  Non-credit group
                  <select name="group" defaultValue={e?.group}>
                    <option>Group 2</option>
                    <option>Group 3</option>
                  </select>
                </label>
              )}
            </div>
            <label>
              Sub-events and timings (optional)
              <textarea
                name="sessions"
                placeholder="One session per line"
                defaultValue={e?.subEvents?.join('\n')}
              />
            </label>
          </>
        )}
        <button className="btn" disabled={busy}>
          {user?.role === 'admin' ? 'Publish' : item ? 'Save changes' : 'Submit for approval'}
        </button>
      </form>
    </Modal>
  );
}
export function Management({
  kind,
  clubs,
  events,
}: {
  kind: 'club' | 'event';
  clubs: Club[];
  events: CampusEvent[];
}) {
  const { user, call } = useApp();
  const [edit, set] = useState<Club | CampusEvent | null | undefined>(null);
  const [q, search] = useState(''),
    [status, filter] = useState('');
  const items = (kind === 'club' ? clubs : events).filter(
    (x) =>
      (!status || status === x.status) &&
      ('name' in x ? x.name : x.title).toLowerCase().includes(q.toLowerCase()),
  );
  const approved = clubs.filter((c) => c.status === 'approved');
  const allowed = kind === 'club' || approved.length > 0;
  return (
    <>
      <div className="row">
        <input
          className="field flex-1"
          type="search"
          placeholder={'Search ' + kind + 's'}
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <select
          aria-label="Filter by status"
          className="field max-w-40"
          value={status}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
        {allowed && (
          <button className="btn" onClick={() => set(undefined)}>
            <Plus size={17} />
            Create {kind}
          </button>
        )}
      </div>
      {!allowed && (
        <p className="note">
          You need an approved club to create an event. Submit your club under Clubs.
        </p>
      )}
      {items.map((x) => {
        const event = 'title' in x ? x : null;
        const name = 'name' in x ? x.name : x.title;
        const locked = !!event?.count;
        return (
          <article className="panel flow" key={x.id}>
            <div className="row">
              <h3>{name}</h3>
              <span className={'status ' + x.status}>{x.status}</span>
            </div>
            <p>{x.description}</p>
            <div className="meta">
              {x.category} · {x.venue} ·{' '}
              {'name' in x
                ? x.schedule + ' · ' + x.coordinator + ' · ' + x.count + ' members'
                : x.host +
                  ' · ' +
                  when(x) +
                  ' · ' +
                  x.time +
                  ' IST · ' +
                  x.count +
                  '/' +
                  x.capacity +
                  ' seats · ' +
                  x.group +
                  ' · ' +
                  x.credits +
                  ' credits'}
            </div>
            {!!event?.subEvents?.length && <p>{event.subEvents.join(' · ')}</p>}
            {locked ? (
              <p className="note">
                Registration has started. Details are locked to protect existing bookings.
              </p>
            ) : (
              <div className="row">
                {user?.role === 'admin' &&
                  ['approved', 'rejected', 'pending']
                    .filter((s) => s !== x.status)
                    .map((s) => (
                      <button
                        key={s}
                        className={s === 'approved' ? 'btn' : 'btn line'}
                        onClick={() => call('review', { kind, id: x.id, status: s }, name + ' · ' + s)}
                      >
                        {s === 'approved' ? 'Approve' : s === 'rejected' ? 'Reject' : 'Move to pending'}
                      </button>
                    ))}
                <button className="btn line" onClick={() => set(x)}>
                  Edit
                </button>
                <button
                  className="danger"
                  aria-label={'Delete ' + name}
                  onClick={() => {
                    if (confirm('Permanently remove ' + name + '?'))
                      void call('delete', { kind, id: x.id }, 'Removed');
                  }}
                >
                  <Trash2 size={18} />
                </button>
              </div>
            )}
          </article>
        );
      })}
      {!items.length && <div className="blank">No {kind}s to display.</div>}
      {edit !== null && <Editor kind={kind} clubs={approved} item={edit} close={() => set(null)} />}
    </>
  );
}
export function Accounts() {
  const { accounts, call } = useApp();
  const [q, set] = useState(''),
    [role, choose] = useState('');
  const items = accounts.filter(
    (a) =>
      (!role || a.role === role) &&
      [a.fullName, a.email, a.studentId, a.collegeName]
        .join(' ')
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  return (
    <>
      <div className="row">
        <input
          type="search"
          placeholder="Search by name, ID or email"
          className="field flex-1"
          value={q}
          onChange={(e) => set(e.target.value)}
        />
        <select
          className="field max-w-44"
          aria-label="Role"
          value={role}
          onChange={(e) => choose(e.target.value)}
        >
          <option value="">All roles</option>
          <option value="student">Students</option>
          <option value="coordinator">Coordinators</option>
        </select>
      </div>
      {!items.length && <div className="blank">No matching accounts.</div>}
      {items.map((a) => (
        <article className="panel flow" key={a.id}>
          <strong>
            {a.fullName} · {a.role} {a.suspended && ' · Suspended'}
          </strong>
          <p>
            {a.email} · {a.collegeName} · {a.department} {a.studentId}
          </p>
          <div className="row">
            <button
              className="btn line"
              onClick={() => call('account', { id: a.id, suspended: !a.suspended }, 'Account updated')}
            >
              {a.suspended ? 'Reactivate' : 'Suspend'}
            </button>
            <button
              className="danger"
              onClick={() => {
                if (confirm('Delete ' + a.email + ' and all their registrations?'))
                  void call('account', { id: a.id, remove: true }, 'Account deleted');
              }}
            >
              Delete account
            </button>
          </div>
        </article>
      ))}
    </>
  );
}
export function Settings() {
  const { settings, call } = useApp();
  return (
    <form
      className="form panel"
      onSubmit={(x) => {
        x.preventDefault();
        const values = fields(x.currentTarget);
        const data = Object.fromEntries(
          Object.keys(settings)
            .filter((k) => k !== 'id')
            .map((k) => [k, k === 'contact' ? values.contact : !!values[k]]),
        );
        void call('settings', data, 'Portal settings saved');
      }}
    >
      <h2>Session controls</h2>
      <p>Disabling login also signs out everyone in that role.</p>
      {(
        ['studentLogin', 'studentRegistration', 'coordinatorLogin', 'coordinatorRegistration'] as const
      ).map((k) => (
        <div key={k}>
          <label className="row">
            <input type="checkbox" name={k} defaultChecked={settings[k]} />
            {k.replace(/([A-Z])/, ' $1').replace(/^./, (s) => s.toUpperCase())}
          </label>
        </div>
      ))}
      <label>
        Public contact email
        <input type="email" name="contact" defaultValue={settings.contact} />
      </label>
      <button className="btn">Save settings</button>
    </form>
  );
}
export function Reports({ events }: { events: CampusEvent[] }) {
  const rows = events.map((e) => [
    e.title,
    e.host,
    e.date,
    e.status,
    e.capacity,
    e.count,
    e.registrations?.filter((r) => r.checked).length || 0,
  ]);
  function download() {
    const csv = [['Event', 'Host', 'Date', 'Status', 'Capacity', 'Registrations', 'Attendance'], ...rows]
      .map((row) =>
        row
          .map((value) => {
            const s = String(value);
            return '"' + (/^[\s=+@-]/.test(s) ? "'" : '') + s.replaceAll('"', '""') + '"';
          })
          .join(','),
      )
      .join('\r\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8;' }));
    link.download = 'campus-events.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return (
    <>
      <button className="btn" onClick={download}>
        <Download size={17} />
        Download CSV
      </button>
      {events.map((e) => (
        <article key={e.id} className="panel flow">
          <h3>{e.title}</h3>
          <p>
            {e.count} of {e.capacity} seats booked · {e.registrations?.filter((r) => r.checked).length}{' '}
            attended
          </p>
          <progress value={e.count} max={e.capacity} />
        </article>
      ))}
      {!events.length && <div className="blank">Reports appear when you add campus events.</div>}
    </>
  );
}
export function ExternalListings() {
  const { events, call, busy, today } = useApp();
  const [editing, set] = useState<CampusEvent | null | undefined>(null);
  const e = editing;
  return (
    <>
      <button className="btn" onClick={() => set(undefined)}>
        <Plus size={16} />
        Add external event
      </button>
      <p>Use dates and links from the organizer. Listings disappear after their end date.</p>
      {events
        .filter((x) => x.url)
        .map((x) => (
          <article className="panel flow" key={x.id}>
            <h3>{x.title}</h3>
            <p>
              {when(x)} · {x.host}
            </p>
            <div className="row">
              <a className="textlink" target="_blank" rel="noreferrer" href={x.url}>
                Official website
              </a>
              <button className="btn line" onClick={() => set(x)}>
                Edit
              </button>
              <button
                className="danger"
                onClick={() => {
                  if (confirm('Remove ' + x.title + ' from the directory?'))
                    void call('external', { id: x.id, remove: true }, 'Listing removed');
                }}
              >
                Remove
              </button>
            </div>
          </article>
        ))}
      {editing !== null && (
        <Modal isOpen onClose={() => set(null)} title="External event">
          <form
            className="form"
            onSubmit={async (ev) => {
              ev.preventDefault();
              const data = fields(ev.currentTarget);
              if (
                await call('external', { ...data, id: e?.id, closed: !!data.closed }, 'Event published')
              )
                set(null);
            }}
          >
            <label>
              Event title
              <input name="title" required defaultValue={e?.title} />
            </label>
            <label>
              Official HTTPS link
              <input name="url" type="url" required pattern="https://.*" defaultValue={e?.url} />
            </label>
            <div className="duo">
              <label>
                College or venue
                <input name="host" required defaultValue={e?.host} />
              </label>
              <label>
                City
                <input name="city" required defaultValue={e?.city} />
              </label>
            </div>
            <div className="duo">
              <label>
                Start date
                <input name="date" type="date" required defaultValue={e?.date} />
              </label>
              <label>
                End date
                <input name="end" type="date" min={today} required defaultValue={e?.end} />
              </label>
            </div>
            <div className="duo">
              <label>
                Category
                <select name="category" defaultValue={e?.category}>
                  <option>Hackathon</option>
                  <option>Cultural Fest</option>
                  <option>Competition</option>
                </select>
              </label>
              <label>
                Cover image
                <select name="image" defaultValue={e?.image}>
                  {['team', 'code', 'dance', 'jaipur', 'band', 'robot', 'festival'].map((opt) => (
                    <option key={opt}>{opt}</option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              Description
              <textarea
                name="description"
                minLength={3}
                maxLength={2400}
                required
                defaultValue={e?.description}
              />
            </label>
            <div>
              <label className="row">
                <input name="closed" type="checkbox" defaultChecked={e?.closed} />
                Registration closed
              </label>
            </div>
            <button className="btn" disabled={busy}>
              Publish listing
            </button>
          </form>
        </Modal>
      )}
    </>
  );
}
