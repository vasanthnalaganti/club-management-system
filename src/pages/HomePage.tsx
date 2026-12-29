import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, CalendarDays, MapPin, Sparkles } from 'lucide-react';
import { useApp } from '../services/AppContext';
import { EventsPage, Details, Save, when, place } from './EventsPage';
import { ClubGrid } from './ExploreClubsPage';
export function HomePage() {
  const { events, today, clubs } = useApp();
  const [index, select] = useState(0),
    [show, open] = useState(false);
  const upcoming = events.filter((e) => e.status === 'approved' && (e.end || e.date) >= today);
  const slides = ['saarang', 'lnm', 'riviera', 'techkriti'].flatMap((id) =>
    upcoming.filter((e) => e.id === id),
  );
  if (!slides.length) slides.push(...upcoming.slice(0, 4));
  const e = slides[index % slides.length];
  const step = (delta: number) => select((index + slides.length + delta) % slides.length);
  const approved = clubs.filter((c) => c.status === 'approved');
  return (
    <>
      {e && (
        <section className="hero" aria-label="Featured events">
          <img className="heroPhoto" src={'/' + e.image + '.webp'} alt="" fetchPriority="high" />
          <div className="heroCopy" aria-live="polite">
            <span className="eyebrow">
              <Sparkles size={15} fill="currentColor" /> Featured event
            </span>
            <h1>{e.title}</h1>
            <div className="facts">
              <span>
                <CalendarDays />
                {when(e)}
              </span>
              <i />
              <span>
                <MapPin />
                {place(e)}
              </span>
            </div>
            <p>{e.description}</p>
            <div className="row">
              <button className="btn" onClick={() => open(true)}>
                View event <ArrowRight size={18} />
              </button>
              <Save event={e} label />
            </div>
          </div>
          {slides.length > 1 && (
            <>
              <div className="dots">
                {slides.map((slide, i) => (
                  <button
                    key={slide.id}
                    aria-label={'Show ' + slide.title}
                    aria-pressed={slide === e}
                    onClick={() => select(i)}
                  />
                ))}
              </div>
              <div className="arrows">
                <button aria-label="Previous event" onClick={() => step(-1)}>
                  <ChevronLeft />
                </button>
                <button aria-label="Next event" onClick={() => step(1)}>
                  <ChevronRight />
                </button>
              </div>
            </>
          )}
        </section>
      )}
      {show && e && <Details event={e} close={() => open(false)} />}
      <EventsPage home omit={slides[0]?.id} />
      {!!approved.length && (
        <section className="listing">
          <div className="sectionTitle">
            <h2>Discover clubs</h2>
            <Link className="textlink" to="/clubs">
              View all clubs <ArrowRight size={17} />
            </Link>
          </div>
          <ClubGrid items={approved.slice(0, 3)} />
        </section>
      )}
    </>
  );
}
