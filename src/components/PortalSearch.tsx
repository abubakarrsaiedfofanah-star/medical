import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  Activity, CalendarDays, FileText, LayoutDashboard, MessageSquare,
  Package, Receipt, Search, Settings, ShieldCheck, Stethoscope, Users, Wallet,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { portalSections } from '../features/authentication/portalAccess';

const portalTools: { label: string; section: string; icon: LucideIcon }[] = [
  { label: 'Dashboard', section: 'dashboard', icon: LayoutDashboard },
  { label: 'Patients', section: 'patients', icon: Users },
  { label: 'Appointments', section: 'appointments', icon: CalendarDays },
  { label: 'Medical records', section: 'records', icon: FileText },
  { label: 'Prescriptions', section: 'prescriptions', icon: Stethoscope },
  { label: 'Pharmacy', section: 'pharmacy', icon: Package },
  { label: 'Payments', section: 'payments', icon: Wallet },
  { label: 'Receipts', section: 'receipts', icon: Receipt },
  { label: 'Messages', section: 'messages', icon: MessageSquare },
  { label: 'Security', section: 'security', icon: ShieldCheck },
  { label: 'Settings', section: 'settings', icon: Settings },
  { label: 'Care activity', section: 'records', icon: Activity },
];

export default function PortalSearch({ role }: { role: string }) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const allowedSections = portalSections[role] || portalSections.patient;
  const availableTools = portalTools.filter(tool => allowedSections.includes(tool.section));
  const matches = query.trim()
    ? availableTools.filter(tool => tool.label.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 5)
    : [];

  function openFirstMatch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const first = matches[0];
    if (!first) return;
    navigate(first.section === 'dashboard' ? `/dashboard/${role}` : `/dashboard/${role}/${first.section}`);
    setQuery('');
  }

  return (
    <form className="search portal-search" role="search" onSubmit={openFirstMatch}>
      <Search size={18} aria-hidden="true" />
      <input
        value={query}
        onChange={event => setQuery(event.target.value)}
        placeholder="Search your portal tools..."
        aria-label={`Search ${role} portal tools`}
        aria-autocomplete="list"
        aria-controls="portal-search-results"
        aria-expanded={matches.length > 0}
      />
      <button type="submit" aria-label="Open first matching portal tool" title="Search"><Search size={16} /></button>
      {matches.length > 0 && (
        <div className="portal-search-results" id="portal-search-results" role="listbox" aria-label={`${role} portal tools`}>
          {matches.map(({ label, section, icon: Icon }) => (
            <Link
              to={section === 'dashboard' ? `/dashboard/${role}` : `/dashboard/${role}/${section}`}
              role="option"
              key={`${label}-${section}`}
              onClick={() => setQuery('')}
            >
              <Icon size={16} aria-hidden="true" />{label}
            </Link>
          ))}
        </div>
      )}
    </form>
  );
}
