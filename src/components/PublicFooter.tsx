import { ArrowUpRight, HeartPulse, Mail, MapPin, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

const siteLinks = [
  ['Home', '/'],
  ['Services', '/services'],
  ['Find Care', '/providers'],
  ['Pharmacy', '/pharmacy'],
  ['AI Health', '/ai'],
  ['Contact', '/contact'],
  ['Plans', '/subscriptions'],
  ['Communications', '/communications'],
];

const portalLinks = [
  ['Patient portal', '/dashboard/patient'], ['Doctor portal', '/dashboard/doctor'],
  ['Nurse portal', '/dashboard/nurse'], ['Pharmacist portal', '/dashboard/pharmacist'],
  ['Pharmacy portal', '/pharmacy'], ['Clinic portal', '/dashboard/clinic'],
  ['Hospital portal', '/dashboard/hospital'], ['Laboratory portal', '/dashboard/laboratory'],
];

export default function PublicFooter() {
  return (
    <footer className="public-footer">
      <div className="footer-main">
        <div className="footer-brand">
          <Link className="logo" to="/">
            <span className="logo-mark"><HeartPulse size={19} aria-hidden="true" /></span>
            <span>SAIED<small>CONNECTED CARE</small></span>
          </Link>
          <p>One secure network for better-connected healthcare across every stage of care.</p>
          <div className="footer-trust"><ShieldCheck size={15} aria-hidden="true" /> Built around privacy and patient choice</div>
        </div>

        <div className="footer-column">
          <h3>Explore</h3>
          {siteLinks.map(([label, path]) => <Link to={path} key={path}>{label}<ArrowUpRight size={13} aria-hidden="true" /></Link>)}
        </div>

        <div className="footer-column">
          <h3>Portals</h3>
          {portalLinks.slice(0, 4).map(([label, path]) => <Link to={path} key={path}>{label}<ArrowUpRight size={13} aria-hidden="true" /></Link>)}
        </div>

        <div className="footer-column">
          <h3>Organizations</h3>
          {portalLinks.slice(4).map(([label, path]) => <Link to={path} key={path}>{label}<ArrowUpRight size={13} aria-hidden="true" /></Link>)}
          <Link to="/verify/receipt/demo">Verify a receipt<ArrowUpRight size={13} aria-hidden="true" /></Link>
        </div>

        <div className="footer-column">
          <h3>Your account</h3>
          <Link to="/auth?mode=login">Sign in<ArrowUpRight size={13} aria-hidden="true" /></Link>
          <Link to="/auth?mode=register">Enter SAIED<ArrowUpRight size={13} aria-hidden="true" /></Link>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© 2026 SAIED Healthcare</span>
        <span className="footer-location"><MapPin size={14} aria-hidden="true" /> Kenya · <Mail size={14} aria-hidden="true" /> support@saied.example</span>
        <span>Privacy · Security · Terms</span>
      </div>
    </footer>
  );
}
