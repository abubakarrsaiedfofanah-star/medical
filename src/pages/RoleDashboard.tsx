import { useEffect, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  ArrowUpRight, CalendarDays, ClipboardList, Clock3, FileText, HeartPulse,
  MessageSquare, Plus, Receipt, ShieldCheck, Stethoscope, Users, Wallet,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';
import { authService } from '../features/authentication/authService';
import { portalSections } from '../features/authentication/portalAccess';

type Metric = [string, string, string, string];
type RoleInfo = {
  label: string;
  summary: string;
  action: string;
  actionLabel: string;
  metric: Metric[];
};
type PortalAction = { label: string; section: string; icon: LucideIcon };

const roleInfo: Record<string, RoleInfo> = {
  patient: {
    label: 'Your care journey', summary: 'Appointments, records, prescriptions and conversations in one secure place.',
    action: 'appointments', actionLabel: 'Book appointment',
    metric: [['Appointments', '4', 'Next 30 days', 'appointments'], ['Medical records', '12', 'Available to you', 'records'], ['Prescriptions', '3', 'Active plans', 'prescriptions'], ['Receipts', '8', 'This year', 'receipts']],
  },
  doctor: {
    label: 'Clinical workspace', summary: 'Review assigned patients, follow-ups and clinical tasks for your care team.',
    action: 'patients', actionLabel: 'View patient list',
    metric: [['Assigned patients', '48', 'Active panel', 'patients'], ['Appointments', '16', 'This week', 'appointments'], ['Open encounters', '7', 'Need review', 'records'], ['Prescriptions', '23', 'This month', 'prescriptions']],
  },
  nurse: {
    label: 'Care coordination', summary: 'Keep assigned care, observations and follow-ups moving smoothly.',
    action: 'appointments', actionLabel: 'View today’s visits',
    metric: [['Assigned patients', '32', 'Active assignments', 'patients'], ['Today visits', '9', 'Scheduled', 'appointments'], ['Care notes', '18', 'This week', 'records'], ['Messages', '6', 'Unread', 'messages']],
  },
  pharmacist: {
    label: 'Medicine safety', summary: 'Review prescriptions, dispensing tasks and medicine-related follow-ups.',
    action: 'prescriptions', actionLabel: 'Review prescriptions',
    metric: [['Reviews pending', '12', 'Need attention', 'prescriptions'], ['Dispensed today', '34', 'Completed', 'pharmacy'], ['Stock alerts', '5', 'Review soon', 'pharmacy'], ['Messages', '4', 'Unread', 'messages']],
  },
  clinic: {
    label: 'Clinic operations', summary: 'Coordinate patients, encounters, billing and your care team workspace.',
    action: 'appointments', actionLabel: 'Open clinic schedule',
    metric: [['Patients', '1,284', 'Registered', 'patients'], ['Appointments', '48', 'This week', 'appointments'], ['Open encounters', '17', 'In progress', 'records'], ['Payments', 'KSh 284,500', 'This month', 'payments']],
  },
  hospital: {
    label: 'Hospital operations', summary: 'Monitor departments, patient flow, encounters and financial activity.',
    action: 'patients', actionLabel: 'Review patient flow',
    metric: [['Patients', '2,840', 'This month', 'patients'], ['Appointments', '216', 'This week', 'appointments'], ['Departments', '14', 'Connected', 'settings'], ['Payments', 'KSh 1.2M', 'This month', 'payments']],
  },
  laboratory: {
    label: 'Laboratory operations', summary: 'Track requests, samples, results and verification tasks with clarity.',
    action: 'records', actionLabel: 'Review test records',
    metric: [['Open tests', '86', 'In progress', 'appointments'], ['Samples', '42', 'Awaiting review', 'records'], ['Results', '128', 'This month', 'records'], ['Payments', 'KSh 94,500', 'This month', 'payments']],
  },
  admin: {
    label: 'Platform administration', summary: 'Monitor platform health, organizations, verification and audit activity.',
    action: 'security', actionLabel: 'Review security',
    metric: [['Organizations', '84', 'Registered', 'settings'], ['Pending reviews', '12', 'Need attention', 'records'], ['Active users', '4,820', 'This month', 'patients'], ['Audit events', '1,284', 'This week', 'security']],
  },
};

const actions: PortalAction[] = [
  { label: 'Patients', section: 'patients', icon: Users },
  { label: 'Appointments', section: 'appointments', icon: CalendarDays },
  { label: 'Records', section: 'records', icon: ClipboardList },
  { label: 'Prescriptions', section: 'prescriptions', icon: Stethoscope },
  { label: 'Pharmacy', section: 'pharmacy', icon: HeartPulse },
  { label: 'Payments', section: 'payments', icon: Wallet },
  { label: 'Receipts', section: 'receipts', icon: Receipt },
  { label: 'Messages', section: 'messages', icon: MessageSquare },
  { label: 'Security', section: 'security', icon: ShieldCheck },
  { label: 'Settings', section: 'settings', icon: FileText },
];

const activities = [
  { title: 'New activity recorded', detail: 'A connected workspace update is ready.', section: 'records', icon: FileText },
  { title: 'Appointment workflow updated', detail: 'Review your upcoming care schedule.', section: 'appointments', icon: ClipboardList },
  { title: 'Secure message available', detail: 'A care team conversation needs attention.', section: 'messages', icon: MessageSquare },
  { title: 'Receipt activity completed', detail: 'A recent transaction is available.', section: 'receipts', icon: Receipt },
];

const chart = [42, 58, 49, 76, 64, 88, 73];

export default function RoleDashboard() {
  const { role = 'patient' } = useParams();
  const info = roleInfo[role] || roleInfo.patient;
  const allowedSections = portalSections[role] || portalSections.patient;
  const visibleActions = actions.filter(action => allowedSections.includes(action.section));
  const visibleActivities = activities.filter(activity => allowedSections.includes(activity.section));
  const hasAppointments = allowedSections.includes('appointments');
  const [name, setName] = useState('SAIED User');

  useEffect(() => {
    let active = true;
    const updateUser = (user: Awaited<ReturnType<typeof authService.getCurrentUser>>) => {
      if (active) setName(user?.name || 'SAIED User');
    };
    authService.getCurrentUser().then(updateUser).catch(() => updateUser(null));
    const unsubscribe = authService.subscribe(updateUser);
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const dashboard = `/dashboard/${role}`;
  return (
    <div className={`app-shell role-${role}`}>
      <Sidebar role={role} />
      <div className="main-area">
        <Topbar role={role} />
        <main className="dashboard role-dashboard">
          <header className="role-dashboard-head">
            <div>
              <span className="eyebrow"><HeartPulse size={15} /> {info.label}</span>
              <h1>Good morning, {name}</h1>
              <p>{info.summary}</p>
            </div>
            <Link className="red-btn" to={`${dashboard}/${info.action}`}><Plus size={18} /> {info.actionLabel}</Link>
          </header>

          <section className="role-metrics" aria-label={`${role} portal overview`}>
            {info.metric.filter(([, , , section]) => allowedSections.includes(section)).map(([label, value, detail, section]) => (
              <Link className="role-metric" to={`${dashboard}/${section}`} key={label}>
                <span>{label}</span><strong>{value}</strong><small>{detail}<ArrowUpRight size={13} /></small>
              </Link>
            ))}
          </section>

          <section className={`role-grid${hasAppointments ? '' : ' single-column'}`}>
            <article className="panel role-chart-panel">
              <div className="panel-head">
                <div><span className="eyebrow">WORKSPACE PULSE</span><h2>Activity overview</h2><p>Recent activity in your {role} workspace.</p></div>
                <Link className="more" to={`${dashboard}/${info.action}`} aria-label={`Open ${info.actionLabel}`}><ArrowUpRight size={18} /></Link>
              </div>
              <div className="activity-chart" role="img" aria-label="Activity over the last seven days">
                {chart.map((height, index) => <span style={{ height: `${height}%` }} key={index} />)}
              </div>
              <div className="chart-axis"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div>
            </article>

            {hasAppointments && (
              <article className="panel">
                <div className="panel-head"><div><span className="eyebrow">NEXT UP</span><h2>Upcoming</h2><p>Your next scheduled items.</p></div><Link className="more" to={`${dashboard}/appointments`} aria-label="View appointments"><CalendarDays size={18} /></Link></div>
                <Link className="appointment" to={`${dashboard}/appointments`}><div className="date-box"><strong>24</strong><span>AUG</span></div><div><strong>General consultation</strong><span>10:30 AM · Clinic</span></div></Link>
                <Link className="appointment" to={`${dashboard}/appointments`}><div className="date-box"><strong>25</strong><span>AUG</span></div><div><strong>Follow-up appointment</strong><span>2:00 PM · Online</span></div></Link>
              </article>
            )}
          </section>

          {visibleActivities.length > 0 && (
            <section className="panel role-activity">
              <div className="panel-head"><div><span className="eyebrow">RECENTLY</span><h2>Recent activity</h2><p>Updates available in your workspace.</p></div><Link className="red-text" to={`${dashboard}/${visibleActivities[0].section}`}>View all <ArrowUpRight size={15} /></Link></div>
              <div className="role-activity-list">
                {visibleActivities.map(({ title, detail, section, icon: Icon }) => (
                  <Link to={`${dashboard}/${section}`} key={title}>
                    <span className="activity-icon"><Icon size={17} /></span>
                    <span><strong>{title}</strong><small>{detail}</small></span>
                    <Clock3 size={15} />
                  </Link>
                ))}
              </div>
            </section>
          )}

          <section className="quick role-quick">
            <div><span className="eyebrow">SHORTCUTS</span><h2>Your tools</h2><p>Shortcuts available to your {role} role.</p></div>
            <div className="quick-grid">
              {visibleActions.map(({ label, section, icon: Icon }) => (
                <Link to={`${dashboard}/${section}`} key={section}><Icon />{label}</Link>
              ))}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
