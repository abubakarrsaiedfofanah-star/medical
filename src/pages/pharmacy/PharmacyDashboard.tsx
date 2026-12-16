import { useEffect, useState } from 'react';
import { ArrowUpRight, Boxes, ExternalLink, MapPin, Pill, Plus, Store, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import PharmacyNav from '../../features/pharmacy/components/PharmacyNav';
import { supabase } from '../../lib/supabase';

type PharmacyAccount = { organization_id: string; organization_name: string; contact_phone: string | null; address: string | null; city: string | null };
type PharmacyMedicine = { medicine_id: string; medicine_name: string; strength: string | null; dosage_form: string | null; quantity: number; unit_price: number; active: boolean; public_listing: boolean };

export default function PharmacyDashboard() {
  const [account, setAccount] = useState<PharmacyAccount | null>(null);
  const [medicines, setMedicines] = useState<PharmacyMedicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [setupNeeded, setSetupNeeded] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      if (!supabase) { setSetupNeeded(true); setLoading(false); return; }
      const { data: accounts, error } = await supabase.rpc('get_my_pharmacy_accounts');
      if (!active) return;
      if (error || !accounts?.length) { setSetupNeeded(true); setLoading(false); return; }
      const selected = (accounts as PharmacyAccount[])[0];
      setAccount(selected);
      const { data } = await supabase.rpc('get_my_pharmacy_medicines', { target_organization: selected.organization_id });
      if (active) { setMedicines((data || []) as PharmacyMedicine[]); setLoading(false); }
    }
    void loadDashboard().catch(() => { if (active) { setSetupNeeded(true); setLoading(false); } });
    return () => { active = false; };
  }, []);

  const available = medicines.filter(item => item.active && item.quantity > 0).length;
  const published = medicines.filter(item => item.active && item.quantity > 0 && item.public_listing).length;
  const stockUnits = medicines.reduce((total, item) => total + item.quantity, 0);

  return <div className="pharmacy-shell"><PharmacyNav/><main className="pharmacy-main">
    <header className="pharmacy-header"><div><span className="eyebrow">PHARMACY WORKSPACE</span><h1>{account?.organization_name || 'Your pharmacy'}</h1><p>Manage medicines, stock visibility and the details patients use to contact you.</p></div><Link className="red-btn" to="/pharmacy/medicines"><Plus size={18}/> Add medicine</Link></header>
    {loading && <p role="status">Loading your pharmacy workspace…</p>}
    {setupNeeded && !loading && <section className="pharmacy-listing-empty"><h2>Pharmacy account setup is required</h2><p>Your role is protected, but no verified pharmacy organization is linked to this account yet. Ask a SAIED administrator to verify your pharmacy and assign your account to it before adding medicines.</p></section>}
    {account && <>
      <section className="pharmacy-stats" aria-label="Pharmacy inventory summary">
        <Stat icon={Boxes} label="Medicine entries" value={medicines.length}/>
        <Stat icon={Pill} label="Available medicines" value={available}/>
        <Stat icon={Store} label="Public listings" value={published}/>
        <Stat icon={TriangleAlert} label="Stock units" value={stockUnits}/>
      </section>
      <section className="pharmacy-panel pharmacy-listing-overview"><div className="panel-head"><div><h2>Medicine visibility</h2><p>Manage which in-stock medicines patients can find.</p></div><Link to="/pharmacy/medicines">Manage medicines <ArrowUpRight size={16}/></Link></div>
        {!medicines.length ? <p className="pharmacy-no-inventory">No medicines in this pharmacy yet. Add the first item to begin.</p> : <div className="pharmacy-listing-table">{medicines.slice(0, 6).map(item => <article key={item.medicine_id}><div><strong>{item.medicine_name}</strong><span>{[item.strength, item.dosage_form].filter(Boolean).join(' · ') || 'Medicine'} · {item.quantity} available</span></div><span className={item.public_listing && item.active && item.quantity > 0 ? 'listing-status published' : 'listing-status'}>{item.public_listing && item.active && item.quantity > 0 ? 'Public' : 'Private'}</span></article>)}</div>}
      </section>
      <section className="pharmacy-panel pharmacy-public-profile"><div className="panel-head"><div><h2>Patient contact details</h2><p>Shown with your public medicine listings.</p></div><Link to="/pharmacy/medicines">Edit details <ArrowUpRight size={16}/></Link></div><p>{[account.address, account.city].filter(Boolean).join(', ') || 'No location published yet.'}</p><p>{account.contact_phone || 'No public contact number yet.'}</p><Link className="public-map-link" to="/pharmacy">Open public medicine directory <ExternalLink size={15}/></Link><span className="pharmacy-location-icon"><MapPin size={16}/></span></section>
    </>}
  </main></div>;
}

function Stat({icon: Icon, label, value}: {icon: typeof Boxes; label: string; value: number}) {
  return <article className="pharmacy-stat"><div className="stat-icon"><Icon size={19}/></div><span>{label}</span><strong>{value.toLocaleString()}</strong></article>;
}
