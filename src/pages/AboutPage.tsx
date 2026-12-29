import { Link } from 'react-router-dom';
import { useApp } from '../services/AppContext';
export function AboutPage() {
  const { settings, hackathons } = useApp();
  return (
    <section className="page flow">
      <h1>About CampusSync</h1>
      <img src="/festival.webp" alt="" className="w-full rounded-3xl max-h-80 object-cover" />
      <div className="tiles">
        <article className="panel flow">
          <h2>Find an event</h2>
          <p>
            Browse college festivals and hackathons across India. Save a shortlist and add dates to your
            calendar. External organizers manage their own applications and passes.
          </p>
          <Link className="textlink" to="/events">
            Browse events →
          </Link>
        </article>
        <article className="panel flow">
          <h2>Meet your club</h2>
          <p>
            Join a campus community or register as a coordinator to propose a new club. The campus
            administrator reviews clubs and event proposals before publication.
          </p>
          <Link className="textlink" to="/clubs">
            Explore clubs →
          </Link>
        </article>
        <article className="panel flow">
          <h2>Track participation</h2>
          <p>
            Register for campus events, check in with the organizer’s QR code and download certificates.
            Work toward your {hackathons.goal}-credit goal with campus hackathons and verified external
            participation.
          </p>
          <Link className="textlink" to="/dashboard">
            Open dashboard →
          </Link>
        </article>
      </div>
      {settings.contact && (
        <a className="textlink" href={'mailto:' + settings.contact}>
          Contact campus administration
        </a>
      )}
      <p>
        Event images are illustrative. Follow the official links on each listing for the latest details.
      </p>
    </section>
  );
}
