import { Link } from 'react-router-dom';
import PublicNav from '../../components/PublicNav';
import PublicFooter from '../../components/PublicFooter';

const plans = [
  { name: 'Patient', tier: 'FREE', role: 'patient', description: 'Patient ID, provider discovery, appointments, records and receipts.' },
  { name: 'Professional', tier: 'PRO', role: 'doctor', description: 'Profile, availability, patients, consultations and workflow tools.' },
  { name: 'Pharmacy', tier: 'BUSINESS', role: 'pharmacy', description: 'Inventory, prescriptions, orders, receipts, analytics and branches.' },
  { name: 'Clinic', tier: 'BUSINESS', role: 'clinic', description: 'Registration, encounters, billing, records, staff and reports.' },
  { name: 'Hospital', tier: 'ENTERPRISE', role: 'hospital', description: 'Departments, inpatient and outpatient workflows, analytics and integrations.' },
  { name: 'Laboratory', tier: 'BUSINESS', role: 'laboratory', description: 'Tests, samples, results, billing and reporting.' },
];

export default function Subscriptions() {
  return (
    <>
      <PublicNav />
      <main className="public-page">
        <div className="page-title">
          <span className="eyebrow">SUBSCRIPTIONS</span>
          <h1>Plans for every healthcare organization.</h1>
          <p>Country-specific pricing can be configured before launch.</p>
        </div>
        <div className="pricing-grid">
          {plans.map((plan, index) => {
            const destination = plan.role === 'pharmacy' ? '/pharmacy/portal' : `/dashboard/${plan.role}`;
            const registerUrl = `/auth?mode=register&role=${plan.role}&next=${encodeURIComponent(destination)}`;
            return (
              <article className={index === 2 ? 'price-card featured' : 'price-card'} key={plan.name}>
                <span className="plan-tag">{plan.tier}</span>
                <h2>{plan.name}</h2>
                <p>{plan.description}</p>
                <ul><li>Secure account management</li><li>Role-based dashboard</li><li>Reports and notifications</li></ul>
                <Link className="red-btn" to={registerUrl}>Get started</Link>
              </article>
            );
          })}
        </div>
      </main>
      <PublicFooter />
    </>
  );
}
