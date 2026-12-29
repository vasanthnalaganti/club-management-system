import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Bookmark, Menu, X, ArrowUpRight, LogOut } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useApp } from '../../services/AppContext';

export const Logo = () => (
  <Link to="/" className="brand">
    <img width="39" height="39" alt="" src="/mark.svg" />
    <span>
      Campus<b>Sync</b>
    </span>
  </Link>
);
export function Navbar() {
  const [open, setOpen] = useState(false);
  const { user, call, saved } = useApp();
  const location = useLocation(),
    go = useNavigate();
  useEffect(() => setOpen(false), [location]);
  return (
    <header className="top">
      <div className="wrap bar">
        <Logo />
        <nav className={open ? 'shown' : ''}>
          {Object.entries({
            '/': 'Home',
            '/events': 'Events',
            '/clubs': 'Clubs',
            '/about': 'About',
          }).map(([url, name]) => (
            <NavLink to={url} key={url}>
              {name}
            </NavLink>
          ))}
          <Link to="/saved" className="mobile">
            Saved events
          </Link>
          {!user && (
            <Link to="/login" className="mobile">
              Log in
            </Link>
          )}
        </nav>
        <div className="actions">
          <NavLink className="savedNav" to="/saved" title="Saved events" aria-label="Saved events">
            <Bookmark size={20} />
            {saved.length > 0 && <i />}
          </NavLink>
          {user ? (
            <>
              <Link to="/dashboard" className="btn">
                Dashboard
              </Link>
              <button
                aria-label="Log out"
                title="Log out"
                onClick={async () => {
                  if (await call('logout', {}, 'Signed out')) go('/');
                }}
              >
                <LogOut size={19} />
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="login">
                Log in
              </Link>
              <Link to="/register" className="btn">
                Get started <ArrowUpRight size={17} />
              </Link>
            </>
          )}
          <button
            aria-label="Menu"
            className="mobile"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
