import { Link } from 'react-router-dom';
import { Logo } from './Navbar';
export function Footer() {
  return (
    <footer>
      <div className="wrap">
        <Logo />
        <Link to="/events">Events</Link>
        <Link to="/clubs">Clubs</Link>
        <Link to="/about">About</Link>
        <Link to="/admin/login">Admin login</Link>
      </div>
    </footer>
  );
}
