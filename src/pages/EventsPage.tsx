import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  CalendarDays,
  MapPin,
  Search,
  CodeXml,
  Drama,
  LayoutGrid,
  Trophy,
  ArrowUpRight,
  CalendarPlus,
  SlidersHorizontal,
  Share2,
  Clock,
  X,
} from 'lucide-react';
import { useApp } from '../services/AppContext';
import { CampusEvent } from '../types';
import { Modal } from '../components/ui/Modal';

export const when = (e: CampusEvent) => {
  const d = new Date(e.date + 'T00:00:00'),
    end = e.end ? new Date(e.end + 'T00:00:00') : null;
  const month = (x: Date) => x.toLocaleDateString('en-US', { month: 'short' });
  return (
    month(d) +
    ' ' +
    d.getDate() +
    (end && end.getFullYear() !== d.getFullYear() ? ', ' + d.getFullYear() : '') +
    (end && e.date !== e.end
      ? ' – ' + (end.getMonth() === d.getMonth() ? '' : month(end) + ' ') + end.getDate()
      : '') +
    ', ' +
    (end || d).getFullYear()
  );
};
export const place = (e: CampusEvent) =>
  e.url ? (e.host.endsWith(e.city || '') ? e.host : e.host + ', ' + e.city) : e.venue;
export function Save({ event: e, label = false }: { event: CampusEvent; label?: boolean }) {
  const { saved, call, user } = useApp();
  const active = saved.includes(e.id),
    go = useNavigate();
  const toggle = () =>
    user
      ? call('save', { id: e.id, value: !active }, active ? 'Removed from saved events' : 'Event saved')
      : go('/login?next=' + encodeURIComponent('/events?event=' + e.id + '&save=1'));
  return (
    <button
      aria-label={active ? 'Unsave ' + e.title : 'Save ' + e.title}
      aria-pressed={active}
      className={label ? 'btn glass' : 'save'}
      onClick={toggle}
    >
      <Bookmark size={18} fill={active ? 'currentColor' : 'none'} />
      {label && (active ? 'Saved' : 'Save')}
    </button>
  );
}
function calendar(e: CampusEvent) {
  const end = new Date((e.end || e.date) + 'T00:00:00Z');
  end.setUTCDate(end.getUTCDate() + 1);
  const clean = (s: string) =>
    s.replaceAll('\\', '\\\\').replaceAll(',', '\\,').replaceAll(';', '\\;').replace(/\r?\n/g, '\\n');
  const date = (s: string) => s.slice(0, 10).replaceAll('-', '');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CampusSync//Events//EN',
    'BEGIN:VEVENT',
    'UID:' + e.id + '@campussync',
    'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z',
    'DTSTART;VALUE=DATE:' + date(e.date),
    'DTEND;VALUE=DATE:' + date(end.toISOString()),
    'SUMMARY:' + clean(e.title),
    'LOCATION:' + clean(place(e) || ''),
    'DESCRIPTION:' + clean([e.time, e.description, e.url].filter(Boolean).join(' ')),
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ];
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar' }));
  a.download = e.id + '.ics';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export function Details({ event: e, close }: { event: CampusEvent; close: () => void }) {
  const { user, call, addToast, today, busy, hackathons } = useApp();
  const reg = e.registrations?.find((r) => r.id === user?.id);
  const [selected, setSelected] = useState<string[]>([]);
  const url = location.origin + '/events?event=' + e.id;
  async function share() {
    try {
      await navigator.clipboard.writeText(url);
      addToast('Event link copied');
    } catch {
      window.prompt('Copy this event link', url);
    }
  }
  const toggle = async () => {
    if (reg && !confirm('Cancel your registration for ' + e.title + '?')) return;
    if (
      await call(
        reg ? 'cancel' : 'registerEvent',
        { id: e.id, selected },
        reg ? 'Registration cancelled' : 'Your seat is confirmed',
      )
    )
      close();
  };
  return (
    <Modal isOpen onClose={close} title={e.title} subtitle={e.category} maxWidthClass="max-w-xl">
      <div className="flow detail">
        <img src={'/' + e.image + '.webp'} alt="" />
        <div className="meta">
          <CalendarDays />
          {when(e)}{' '}
          {e.time && (
            <>
              <Clock />
              {e.time} IST
            </>
          )}
        </div>
        <div className="meta">
          <MapPin />
          {place(e)}
        </div>
        <p>{e.description}</p>
        {e.closed && <strong>Registration closed</strong>}
        {e.url &&
          e.category === 'Hackathon' &&
          user?.role === 'student' &&
          (e.date <= today ? (
            <Link className="textlink" to={'/dashboard?tab=Credits&claim=' + e.id}>
              {hackathons.eligible.some((item) => item.id === e.id)
                ? 'Submit proof for hackathon credits'
                : 'View your credit request'}{' '}
              <ArrowRight size={16} />
            </Link>
          ) : (
            <p>Once this hackathon starts, you can submit proof of participation under Credits.</p>
          ))}
        {e.url ? (
          <p className="note">
            The organizer handles passes and applications. Check eligibility, availability and timings on
            the official site.
          </p>
        ) : (
          <>
            <p className="note">
              {e.host} · {e.group} · {e.credits} credits · {e.capacity - e.count} seats left
            </p>
            {reg ? (
              <p>
                Registered as {reg.fullName} {reg.selected?.join(', ')}
              </p>
            ) : (
              user?.role === 'student' && (
                <>
                  <p>
                    Register as {user.fullName} · {user.studentId} · {user.email}{' '}
                    <Link className="textlink" to="/dashboard?tab=Profile">
                      Edit profile
                    </Link>
                  </p>
                  {!!e.subEvents?.length && <strong>Choose at least one session</strong>}
                </>
              )
            )}
            {!reg &&
              e.subEvents?.map((s) => (
                <label className="row" key={s}>
                  {user?.role === 'student' && (
                    <input
                      type="checkbox"
                      checked={selected.includes(s)}
                      onChange={(x) =>
                        setSelected(
                          x.target.checked ? [...selected, s] : selected.filter((v) => v !== s),
                        )
                      }
                    />
                  )}
                  {s}
                </label>
              ))}
          </>
        )}
        <div className="row">
          {e.url ? (
            <a rel="noopener noreferrer" target="_blank" className="btn" href={e.url}>
              Official website <ArrowUpRight size={17} />
            </a>
          ) : !user ? (
            <Link className="btn" to={'/login?next=' + encodeURIComponent('/events?event=' + e.id)}>
              Log in to register
            </Link>
          ) : user.role === 'student' ? (
            <button
              className="btn"
              disabled={busy || !!reg?.checked || e.date < today || (!reg && e.count >= e.capacity)}
              onClick={toggle}
            >
              {reg?.checked
                ? 'Checked in'
                : e.date < today
                  ? 'Ended'
                  : reg
                    ? 'Cancel registration'
                    : e.count >= e.capacity
                      ? 'Full'
                      : 'Confirm registration'}
            </button>
          ) : (
            <span>Student registration only</span>
          )}
          <button className="btn line" onClick={() => calendar(e)}>
            <CalendarPlus size={17} />
            Add to calendar
          </button>
          <button className="btn line" onClick={share}>
            <Share2 size={16} />
            Share
          </button>
        </div>
      </div>
    </Modal>
  );
}
export function EventGrid({ items }: { items: CampusEvent[] }) {
  const [params, setParams] = useSearchParams();
  const { today } = useApp();
  const selected = items.find((e) => e.id === params.get('event'));
  const open = (id?: string) => {
    const next = new URLSearchParams(params);
    if (id) next.set('event', id);
    else next.delete('event');
    setParams(next, { preventScrollReset: true, replace: true });
  };
  return (
    <>
      <div className="tiles">
        {items.map((e) => (
          <article className="tile" key={e.id}>
            <div className="cover">
              <img alt="" src={'/' + e.image + '.webp'} loading="lazy" />
              <span
                className={
                  'category ' +
                  (e.category === 'Hackathon'
                    ? 'hack'
                    : e.category === 'Cultural Fest'
                      ? 'culture'
                      : 'other')
                }
              >
                {e.category}
              </span>
              <Save event={e} />
            </div>
            <div className="copy">
              <div className="meta date">
                <CalendarDays />
                {when(e)}
              </div>
              <h3>
                <button onClick={() => open(e.id)}>{e.title}</button>
              </h3>
              <div className="meta">
                <MapPin />
                {place(e)}
              </div>
              {e.category === 'Hackathon' && (
                <div className="text-xs font-semibold text-violet-700">
                  {e.url
                    ? 'Credits subject to admin review'
                    : e.credits + ' hackathon credit' + (e.credits === 1 ? '' : 's') + ' on check-in'}
                </div>
              )}
              <div className="tileFoot">
                <span className={!e.closed && e.url && e.date <= today ? 'live' : ''}>
                  {e.closed
                    ? 'Registration closed'
                    : e.url
                      ? e.date <= today
                        ? 'Happening now'
                        : 'External event'
                      : e.capacity - e.count + ' seats left'}
                </span>
                <span className="textlink">
                  View details <ArrowRight size={15} />
                </span>
              </div>
            </div>
          </article>
        ))}
      </div>
      {selected && <Details key={selected.id} event={selected} close={() => open()} />}
    </>
  );
}
const primary = [
  ['All events', '', LayoutGrid],
  ['Hackathons', 'Hackathon', CodeXml],
  ['Cultural fests', 'Cultural Fest', Drama],
  ['Competitions', 'Competition', Trophy],
] as const;
export function EventsPage({
  home = false,
  savedOnly = false,
  omit,
}: {
  home?: boolean;
  savedOnly?: boolean;
  omit?: string;
}) {
  const { today, events, user, saved } = useApp();
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const [filters, show] = useState(() => params.has('date') || params.has('type'));
  const q = params.get('q') || '',
    category = params.get('category') || '',
    date = params.get('date') || '',
    type = params.get('type') || '';
  function change(k: string, v: string) {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    next.delete('event');
    setParams(next, { replace: true, preventScrollReset: true });
  }
  const all = events.filter(
    (e) => e.status === 'approved' && (e.end || e.date) >= today && (!savedOnly || saved.includes(e.id)),
  );
  const matches = all.filter(
    (e) =>
      (!category || e.category === category) &&
      (!type || (type === 'live' ? e.date <= today : (e.url ? 'external' : 'campus') === type)) &&
      (!date || (e.date <= date && (e.end || e.date) >= date)) &&
      [e.title, e.host, e.category, e.venue, e.city, e.group]
        .join(' ')
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  const filtered = !!(q || category || date || type);
  const highlights = matches.filter((e) => e.id !== omit);
  const different = highlights.findIndex((e) => e.category !== highlights[0]?.category);
  if (different > 1) highlights.splice(1, 0, ...highlights.splice(different, 1));
  const items = home && !filtered ? highlights.slice(0, 6) : matches;
  const title = savedOnly ? 'Saved events' : home ? 'Live & upcoming' : 'Explore events';
  return (
    <section className={home ? 'listing' : 'page'}>
      <div className="sectionTitle">
        {home ? <h2>{title}</h2> : <h1>{title}</h1>}
        {home && (
          <Link to={'/events' + location.search} className="textlink">
            View all events <ArrowRight size={17} />
          </Link>
        )}
      </div>
      <div className="tools">
        <div className="chips">
          {primary.map(([name, value, Icon]) => (
            <button
              key={name}
              className={category === value ? 'on' : ''}
              aria-pressed={category === value}
              onClick={() => change('category', value)}
            >
              <Icon size={16} />
              {name}
            </button>
          ))}
        </div>
        <div className="searchbox">
          <label>
            <Search size={18} />
            <input
              type="search"
              value={q}
              onChange={(e) => change('q', e.target.value)}
              placeholder="Search events..."
              aria-label="Search events"
            />
          </label>
          <button
            aria-label="More filters"
            aria-expanded={filters}
            title="More filters"
            className={filters || date || type ? 'on' : ''}
            onClick={() => show(!filters)}
          >
            <SlidersHorizontal size={18} />
          </button>
        </div>
      </div>
      {filters && (
        <div className="row extra">
          <label>
            On date{' '}
            <input
              type="date"
              value={date}
              min={today}
              onChange={(e) => change('date', e.target.value)}
            />
          </label>
          <select
            aria-label="Event source"
            value={type}
            onChange={(e) => change('type', e.target.value)}
          >
            <option value="">All events</option>
            <option value="live">Happening now</option>
            <option value="campus">Campus</option>
            <option value="external">External</option>
          </select>
          <select
            aria-label="Event category"
            value={category}
            onChange={(e) => change('category', e.target.value)}
          >
            <option value="">All categories</option>
            {[...new Set(all.map((e) => e.category))].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <button
            className="textlink"
            onClick={() => {
              setParams({}, { preventScrollReset: true });
              show(false);
            }}
          >
            <X size={16} />
            Clear
          </button>
        </div>
      )}
      {items.length ? (
        <EventGrid items={items} />
      ) : (
        <div className="blank">
          {savedOnly && !user ? (
            <Link className="btn" to="/login?next=/saved">
              Log in to view saved events
            </Link>
          ) : filtered ? (
            <button className="textlink" onClick={() => setParams({}, { preventScrollReset: true })}>
              No results · Clear filters
            </button>
          ) : (
            <Link className="textlink" to={savedOnly ? '/events' : '/clubs'}>
              {savedOnly
                ? 'Save events with the bookmark icon · Explore events'
                : 'No upcoming events · Explore clubs'}
            </Link>
          )}
        </div>
      )}
    </section>
  );
}
