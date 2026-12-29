import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Users, MapPin, Search, ArrowRight } from 'lucide-react';
import { Club } from '../types';
import { useApp } from '../services/AppContext';
import { Modal } from '../components/ui/Modal';

export function ClubGrid({ items }: { items: Club[] }) {
  const { user, call, busy, events, today } = useApp();
  const [id, set] = useState('');
  const c = items.find((c) => c.id === id);
  const upcoming = events.filter((e) => e.clubId === id && e.date >= today && e.status === 'approved');
  return (
    <>
      <div className="tiles">
        {items.map((c) => (
          <article className="tile" key={c.id}>
            <div className="cover">
              <img alt="" loading="lazy" src={'/' + c.image + '.webp'} />
              <span className="category hack">{c.category}</span>
            </div>
            <div className="copy">
              <h3>
                <button onClick={() => set(c.id)}>{c.name}</button>
              </h3>
              <p>{c.description}</p>
              <div className="tileFoot">
                <div className="meta">
                  <Users />
                  {c.count} members
                </div>
                <span className="textlink">
                  {c.joined ? 'Joined' : 'View club'} <ArrowRight size={16} />
                </span>
              </div>
            </div>
          </article>
        ))}
      </div>
      {c && (
        <Modal isOpen onClose={() => set('')} title={c.name} subtitle={c.category}>
          <div className="flow detail">
            <p>{c.description}</p>
            <div className="meta">
              <Users />
              {c.count} members · Hosted by {c.coordinator}
            </div>
            <div className="meta">
              <MapPin />
              {c.venue}
            </div>
            <div className="meta">
              <Clock />
              {c.schedule}
            </div>
            {upcoming.map((e) => (
              <Link key={e.id} to={'/events?event=' + e.id} className="textlink">
                {e.title} <ArrowRight size={15} />
              </Link>
            ))}
            {!user ? (
              <Link
                className="btn"
                to={'/login?next=' + encodeURIComponent('/clubs?q=' + encodeURIComponent(c.name))}
              >
                Log in to join
              </Link>
            ) : user.role === 'student' ? (
              <button
                className="btn"
                disabled={busy || (!c.open && !c.joined)}
                onClick={async () => {
                  if (
                    await call(
                      'join',
                      { id: c.id, value: !c.joined },
                      c.joined ? 'Left club' : 'You joined ' + c.name,
                    )
                  )
                    set('');
                }}
              >
                {c.joined ? 'Leave club' : c.open ? 'Join club' : 'Recruitment closed'}
              </button>
            ) : (
              <p>Membership is open to student accounts.</p>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}
export function ExploreClubsPage() {
  const { clubs, user } = useApp();
  const [q, search] = useState(new URLSearchParams(location.search).get('q') || ''),
    [filter, set] = useState('');
  const all = clubs.filter((c) => c.status === 'approved');
  const items = all.filter(
    (c) =>
      (!filter || filter === c.category) &&
      [c.name, c.category, c.venue, c.description]
        .join(' ')
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  return (
    <section className="page">
      <div className="sectionTitle">
        <h1>Explore clubs</h1>
        {user?.role !== 'student' && (
          <Link className="textlink" to={user ? '/dashboard?tab=Clubs' : '/register?role=coordinator'}>
            Start a club <ArrowRight size={16} />
          </Link>
        )}
      </div>
      <div className="tools">
        <div className="searchbox">
          <label>
            <Search size={18} />
            <input
              aria-label="Search clubs"
              type="search"
              value={q}
              placeholder="Search clubs..."
              onChange={(e) => search(e.target.value)}
            />
          </label>
        </div>
        <select aria-label="Club category" value={filter} onChange={(e) => set(e.target.value)}>
          <option value="">All categories</option>
          {[...new Set(all.map((c) => c.category))].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      {items.length ? <ClubGrid items={items} /> : <div className="blank">No matching clubs.</div>}
    </section>
  );
}
