import { ArrowRight, ExternalLink, Target, Trophy } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useApp } from '../../services/AppContext';

export function HackathonGoal({ compact = false }: { compact?: boolean }) {
  const {
    hackathons: { goal, earned, remaining, percentage, awards, claims },
  } = useApp();
  const pending = claims.filter((c) => c.status === 'pending').length;
  return (
    <article className={'panel flow creditGoal' + (remaining === 0 ? ' complete' : '')}>
      <div className="row">
        <span className="goalIcon">{remaining ? <Target /> : <Trophy />}</span>
        <h3>Hackathon credit goal</h3>
        <span className="goalPercent">{percentage}%</span>
      </div>
      <div className="goalNumbers">
        <strong>
          {Math.min(earned, goal)} / {goal} credits
        </strong>
        <span>
          {remaining
            ? remaining + ' credit' + (remaining === 1 ? '' : 's') + ' remaining'
            : 'Goal complete'}
        </span>
      </div>
      <progress aria-label="Hackathon credit goal" max={goal} value={Math.min(earned, goal)} />
      <p>
        {earned > goal ? earned + ' credits earned in total · ' : ''}
        {awards.length} verified hackathon{awards.length === 1 ? '' : 's'}
        {pending > 0 ? ' · ' + pending + ' pending review' : ''}
      </p>
      <div className="row">
        {compact && (
          <Link className="textlink" to="/dashboard?tab=Credits">
            View credits <ArrowRight size={16} />
          </Link>
        )}
        <Link className={compact ? 'textlink' : 'btn line'} to="/events?category=Hackathon">
          Find hackathons <ArrowRight size={16} />
        </Link>
      </div>
    </article>
  );
}

export function HackathonCredits() {
  const {
    hackathons: { claims, awards, eligible },
    busy,
    call,
  } = useApp();
  const [params] = useSearchParams();
  const preferred = eligible.find((e) => e.id === params.get('claim'));
  return (
    <>
      <HackathonGoal />
      <section className="panel flow">
        <h3>Earned credits</h3>
        <p>
          Campus hackathons award 1–10 credits after check-in. External hackathons count after admin
          approval. These credits are separate from your course plan.
        </p>
        {awards.map((a) => (
          <div className="person" key={a.event}>
            <div>
              <strong>{a.title}</strong>
              <p>
                {a.source} · {a.date}
              </p>
            </div>
            <span className="status approved">
              +{a.credits} {a.credits === 1 ? 'credit' : 'credits'}
            </span>
          </div>
        ))}
      </section>
      <section className="panel flow">
        <h3>External hackathons</h3>
        <p>
          Submit a link to your certificate or project showing your participation. Your campus
          administrator will review it and can award 1–10 credits.
        </p>
        {eligible.length ? (
          <form
            className="form"
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget;
              if (
                await call(
                  'requestCredits',
                  Object.fromEntries(new FormData(form)),
                  'Submitted for review',
                )
              )
                form.reset();
            }}
          >
            <label>
              Hackathon
              <select
                key={preferred?.id || 'choose'}
                name="event"
                required
                defaultValue={preferred?.id || ''}
              >
                <option value="">Select a hackathon</option>
                {eligible.map((e) => (
                  <option value={e.id} key={e.id}>
                    {e.title} · {e.date}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Participation proof
              <input
                type="url"
                placeholder="https://…"
                pattern="https://.*"
                maxLength={2048}
                name="proof"
                required
              />
            </label>
            <button className="btn" disabled={busy}>
              Submit for review
            </button>
          </form>
        ) : (
          <p className="note">Eligible hackathons appear here once they start.</p>
        )}
        {claims
          .filter((c) => c.status !== 'approved')
          .map((c) => (
            <div className="person" key={c.id}>
              <div>
                <strong>{c.title}</strong>
                <p>
                  {c.status === 'rejected'
                    ? 'Submit a new link above to try again.'
                    : 'Submitted ' + c.submitted}
                </p>
              </div>
              <span className={'status ' + c.status}>{c.status}</span>
            </div>
          ))}
      </section>
    </>
  );
}

export function ReviewHackathons() {
  const {
    hackathons: { claims },
    accounts,
    call,
    busy,
  } = useApp();
  const pending = claims.filter((c) => c.status === 'pending');
  return (
    <section className="panel flow">
      <h3>Hackathon credit requests · {pending.length} pending</h3>
      {!pending.length && <p>No external hackathons awaiting review.</p>}
      {pending.map((c) => {
        const student = accounts.find((a) => a.id === c.student);
        return (
          <form
            key={c.id}
            className="form border-t border-slate-200 pt-4"
            onSubmit={(e) => {
              e.preventDefault();
              const credits = Number(new FormData(e.currentTarget).get('credits'));
              void call(
                'reviewCredits',
                { id: c.id, status: 'approved', credits },
                'Hackathon credits awarded',
              );
            }}
          >
            <strong>
              {c.title} · {student?.fullName} ({student?.email})
            </strong>
            <a className="textlink" href={c.proof} target="_blank" rel="noopener noreferrer">
              View proof on {new URL(c.proof).hostname} <ExternalLink size={15} />
            </a>
            <div className="row">
              <label>
                Credits{' '}
                <input className="max-w-24" type="number" name="credits" required min={1} max={10} />
              </label>
              <button className="btn" disabled={busy}>
                Approve credits
              </button>
              <button
                type="button"
                className="btn line"
                disabled={busy}
                onClick={() => {
                  if (confirm('Reject this request and allow resubmission?'))
                    void call('reviewCredits', { id: c.id, status: 'rejected' }, 'Request rejected');
                }}
              >
                Reject
              </button>
            </div>
          </form>
        );
      })}
      {claims.length > pending.length && (
        <details>
          <summary>Reviewed requests</summary>
          {claims
            .filter((c) => c.status !== 'pending')
            .map((c) => (
              <div className="person" key={c.id}>
                <p>
                  {accounts.find((a) => a.id === c.student)?.email} · {c.title}
                </p>
                <strong>
                  {c.status} · {c.credits} credits
                </strong>
              </div>
            ))}
        </details>
      )}
    </section>
  );
}
