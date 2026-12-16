import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Check, ExternalLink, MapPin, Pill, Plus, Save, Store } from 'lucide-react';
import { Link } from 'react-router-dom';
import { supabase } from '../../../lib/supabase';

type PharmacyAccount = { organization_id: string; organization_name: string; contact_phone: string | null; address: string | null; city: string | null };
type PharmacyMedicine = { medicine_id: string; medicine_name: string; strength: string | null; dosage_form: string | null; quantity: number; unit_price: number; active: boolean; public_listing: boolean };

const emptyMedicine = { medicine_id: '', medicine_name: '', strength: '', dosage_form: '', quantity: '0', unit_price: '0', public_listing: true };

export default function PharmacyListingManager() {
  const [accounts, setAccounts] = useState<PharmacyAccount[]>([]);
  const [accountId, setAccountId] = useState('');
  const [medicines, setMedicines] = useState<PharmacyMedicine[]>([]);
  const [medicine, setMedicine] = useState(emptyMedicine);
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function loadMedicines(id: string) {
    if (!supabase || !id) return;
    const { data, error: loadError } = await supabase.rpc('get_my_pharmacy_medicines', { target_organization: id });
    if (loadError) throw loadError;
    setMedicines((data || []) as PharmacyMedicine[]);
  }

  useEffect(() => {
    let active = true;
    async function loadAccounts() {
      if (!supabase) { setError('Connect Supabase and apply migration 009 to publish pharmacy listings.'); setLoading(false); return; }
      const { data, error: accountsError } = await supabase.rpc('get_my_pharmacy_accounts');
      if (!active) return;
      if (accountsError) setError('Pharmacy listing service is not ready. Apply the latest pharmacy catalog migration.');
      else {
        const rows = (data || []) as PharmacyAccount[];
        setAccounts(rows);
        if (rows.length) {
          setAccountId(rows[0].organization_id);
          setPhone(rows[0].contact_phone || ''); setAddress(rows[0].address || ''); setCity(rows[0].city || '');
          try { await loadMedicines(rows[0].organization_id); } catch { if (active) setError('Could not load this pharmacy inventory.'); }
        }
      }
      if (active) setLoading(false);
    }
    void loadAccounts();
    return () => { active = false; };
  }, []);

  async function chooseAccount(id: string) {
    const account = accounts.find(item => item.organization_id === id);
    setAccountId(id); setMedicine(emptyMedicine); setError(''); setNotice('');
    setPhone(account?.contact_phone || ''); setAddress(account?.address || ''); setCity(account?.city || '');
    try { await loadMedicines(id); } catch { setError('Could not load this pharmacy inventory.'); }
  }

  function editMedicine(item: PharmacyMedicine) {
    setMedicine({ medicine_id: item.medicine_id, medicine_name: item.medicine_name, strength: item.strength || '', dosage_form: item.dosage_form || '', quantity: String(item.quantity), unit_price: String(item.unit_price), public_listing: item.public_listing });
    setError(''); setNotice('');
    document.getElementById('pharmacy-listing-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function saveContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !accountId) return;
    setSaving(true); setError(''); setNotice('');
    const { error: saveError } = await supabase.rpc('save_pharmacy_public_contact', { target_organization: accountId, contact_phone: phone, address, city });
    setSaving(false);
    if (saveError) setError('Could not save contact and location. Check your pharmacy membership and try again.');
    else { setNotice('Public pharmacy contact and location saved.'); setAccounts(current => current.map(item => item.organization_id === accountId ? { ...item, contact_phone: phone, address, city } : item)); }
  }

  async function saveMedicine(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !accountId) return;
    setSaving(true); setError(''); setNotice('');
    const { error: saveError } = await supabase.rpc('save_pharmacy_medicine', {
      target_organization: accountId,
      target_medicine: medicine.medicine_id || null,
      medicine_name: medicine.medicine_name,
      medicine_strength: medicine.strength,
      medicine_form: medicine.dosage_form,
      available_quantity: Number(medicine.quantity),
      price: Number(medicine.unit_price),
      publish_listing: medicine.public_listing,
    });
    if (saveError) { setError('Could not save this medicine. Verify your pharmacy role and organization membership.'); setSaving(false); return; }
    try { await loadMedicines(accountId); setMedicine(emptyMedicine); setNotice('Medicine inventory saved. Published, in-stock items can now appear in public pharmacy search.'); }
    catch { setError('Medicine saved, but the updated inventory could not be refreshed.'); }
    setSaving(false);
  }

  return <section className="pharmacy-listing-manager" aria-labelledby="public-listings-title">
    <div className="pharmacy-listing-intro"><div className="pharmacy-listing-intro-icon"><Store size={22}/></div><div><span className="eyebrow">PATIENT-FACING DIRECTORY</span><h2 id="public-listings-title">Medicine listings</h2><p>Manage stock, opt medicines into public search, and share your pharmacy contact and location.</p></div><Link className="ghost-btn" to="/pharmacy" target="_blank" rel="noreferrer">View directory <ExternalLink size={15}/></Link></div>
    {loading && <p role="status">Loading your pharmacy accounts…</p>}
    {!loading && !accounts.length && <div className="pharmacy-listing-empty"><h3>No pharmacy account is linked to your login</h3><p>An administrator must verify your pharmacy and assign your user to its organization before you can publish stock. This protects patient-facing listings from unverified sources.</p></div>}
    {accounts.length > 1 && <label className="pharmacy-account-select">Pharmacy account<select value={accountId} onChange={event => void chooseAccount(event.target.value)}>{accounts.map(account => <option value={account.organization_id} key={account.organization_id}>{account.organization_name}</option>)}</select></label>}
    {accountId && <>
      <form className="pharmacy-public-contact" onSubmit={saveContact}><div className="pharmacy-listing-subhead"><MapPin size={17}/><div><h3>Public pharmacy details</h3><p>These details are shown with every public listing.</p></div></div><div className="pharmacy-listing-fields"><label>Contact phone<input type="tel" autoComplete="tel" value={phone} onChange={event => setPhone(event.target.value)} placeholder="+254…" maxLength={40}/></label><label>Street address<input autoComplete="street-address" value={address} onChange={event => setAddress(event.target.value)} placeholder="Building, street or neighbourhood" maxLength={240}/></label><label>Town or city<input autoComplete="address-level2" value={city} onChange={event => setCity(event.target.value)} placeholder="Nairobi" maxLength={100}/></label><button className="ghost-btn" type="submit" disabled={saving}><Save size={16}/> Save details</button></div></form>
      <div className="pharmacy-published-listings"><div className="pharmacy-listing-subhead"><Pill size={17}/><div><h3>Inventory</h3><p>Only active, in-stock, published items show in public search.</p></div></div>{medicines.length === 0 ? <p className="pharmacy-no-inventory">No medicine records yet. Add your first item below.</p> : <div className="pharmacy-listing-table">{medicines.map(item => <article key={item.medicine_id}><div><strong>{item.medicine_name}</strong><span>{[item.strength, item.dosage_form].filter(Boolean).join(' · ') || 'Medicine'} · {item.quantity} available</span></div><span className={item.public_listing && item.active && item.quantity > 0 ? 'listing-status published' : 'listing-status'}>{item.public_listing && item.active && item.quantity > 0 ? 'Public' : 'Private'}</span><button type="button" className="listing-edit" onClick={() => editMedicine(item)}>Edit</button></article>)}</div>}</div>
      <form className="pharmacy-listing-form" id="pharmacy-listing-form" onSubmit={saveMedicine}><div className="pharmacy-listing-subhead"><Plus size={17}/><div><h3>{medicine.medicine_id ? 'Edit medicine' : 'Add a medicine'}</h3><p>Keep quantity and price current so patients can contact the right pharmacy.</p></div></div><div className="pharmacy-listing-fields"><label>Medicine name<input required value={medicine.medicine_name} onChange={event => setMedicine({ ...medicine, medicine_name: event.target.value })} maxLength={160}/></label><label>Strength<input value={medicine.strength} onChange={event => setMedicine({ ...medicine, strength: event.target.value })} placeholder="e.g. 500 mg" maxLength={80}/></label><label>Dosage form<input value={medicine.dosage_form} onChange={event => setMedicine({ ...medicine, dosage_form: event.target.value })} placeholder="e.g. tablets" maxLength={80}/></label><label>Units available<input required type="number" min="0" step="1" value={medicine.quantity} onChange={event => setMedicine({ ...medicine, quantity: event.target.value })}/></label><label>Price per unit (KSh)<input required type="number" min="0" step="0.01" value={medicine.unit_price} onChange={event => setMedicine({ ...medicine, unit_price: event.target.value })}/></label><label className="pharmacy-publish-toggle"><input type="checkbox" checked={medicine.public_listing} onChange={event => setMedicine({ ...medicine, public_listing: event.target.checked })}/><span>Show this medicine in public pharmacy search</span></label></div><div className="pharmacy-listing-form-actions"><button className="red-btn" type="submit" disabled={saving || !accountId}><Check size={16}/>{saving ? 'Saving…' : medicine.medicine_id ? 'Save changes' : 'Add medicine'}</button>{medicine.medicine_id && <button className="ghost-btn" type="button" onClick={() => setMedicine(emptyMedicine)}>Cancel edit</button>}</div></form>
    </>}
    {error && <p className="pharmacy-listing-message error" role="alert">{error}</p>}{notice && <p className="pharmacy-listing-message success" role="status">{notice}</p>}
  </section>;
}
