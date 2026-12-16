import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, MapPin, Phone, Pill, Search, ShieldCheck } from 'lucide-react';
import PublicNav from '../../components/PublicNav';
import PublicFooter from '../../components/PublicFooter';
import { supabase } from '../../lib/supabase';

type Listing = {
  medicine_id: string;
  medicine_name: string;
  strength: string | null;
  dosage_form: string | null;
  quantity: number;
  unit_price: number;
  pharmacy_name: string;
  contact_phone: string | null;
  address: string | null;
  city: string | null;
};

export default function PharmacyFinder() {
  const [query, setQuery] = useState('');
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    if (!supabase) {
      setLoading(false);
      return;
    }
    const client = supabase;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError('');
      const { data, error: requestError } = await client.rpc('search_public_pharmacy_catalog', {
        search_term: query.trim() || null,
      });
      if (!active) return;
      if (requestError) {
        setError('The medicine directory is temporarily unavailable. Please try again later.');
        setListings([]);
      } else {
        setListings((data || []) as Listing[]);
      }
      setLoading(false);
    }, query ? 220 : 0);
    return () => { active = false; window.clearTimeout(timer); };
  }, [query]);

  const matchingCount = useMemo(() => listings.length, [listings]);

  return <><PublicNav/><main className="public-page pharmacy-finder-page">
    <section className="pharmacy-finder-hero">
      <span className="eyebrow"><Pill size={16}/> SAIED PHARMACY DIRECTORY</span>
      <h1>Find medicine near you.</h1>
      <p>Search participating pharmacies for medicines in stock, then contact the pharmacy to confirm availability and price before visiting.</p>
      <label className="pharmacy-finder-search"><Search size={20}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search medicine, strength, pharmacy or town" aria-label="Search available medicines and pharmacies"/><span>Search</span></label>
      <div className="pharmacy-finder-trust"><ShieldCheck size={16}/> Only verified pharmacies and medicines they choose to list appear here.</div>
    </section>
    <section className="pharmacy-finder-results" aria-live="polite">
      <div className="pharmacy-finder-heading"><div><span className="eyebrow">AVAILABLE MEDICINES</span><h2>{loading ? 'Searching pharmacies…' : `${matchingCount} ${matchingCount === 1 ? 'listing' : 'listings'} found`}</h2></div><span>Stock changes quickly. Call to confirm.</span></div>
      {error && <div className="empty-state" role="alert"><h2>Directory unavailable</h2><p>{error}</p></div>}
      {!loading && !error && !supabase && <div className="empty-state"><h2>Medicine search is not configured yet</h2><p>Pharmacy search will appear here when the secure SAIED medicine directory is connected.</p></div>}
      {!loading && !error && supabase && listings.length === 0 && <div className="empty-state"><h2>No published medicines found</h2><p>Try another medicine or location. Pharmacies publish listings from their pharmacy workspace.</p></div>}
      <div className="public-medicine-grid">{listings.map(item => {
        const location = [item.address, item.city].filter(Boolean).join(', ');
        const maps = location ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${item.pharmacy_name} ${location}`)}` : '';
        return <article className="public-medicine-card" key={`${item.medicine_id}-${item.pharmacy_name}`}>
          <div className="public-medicine-card-head"><span className="public-medicine-icon"><Pill size={20}/></span><span className="public-stock"><i/> In stock · {item.quantity} available</span></div>
          <h3>{item.medicine_name}</h3><p className="public-medicine-detail">{[item.strength, item.dosage_form].filter(Boolean).join(' · ') || 'Medicine'}</p>
          <div className="public-medicine-price">KSh {Number(item.unit_price).toLocaleString('en-KE')} <small>per unit</small></div>
          <div className="public-pharmacy-info"><strong>{item.pharmacy_name}</strong>{location && <span><MapPin size={15}/>{location}</span>}</div>
          <div className="public-medicine-actions">
            {item.contact_phone ? <a className="red-btn" href={`tel:${item.contact_phone}`}><Phone size={16}/> Call pharmacy</a> : <span className="contact-unavailable">Contact details not published</span>}
            {maps && <a className="public-map-link" href={maps} target="_blank" rel="noreferrer">Directions <ArrowUpRight size={15}/></a>}
          </div>
        </article>;
      })}</div>
    </section>
    <p className="pharmacy-finder-note">Listings are provided by pharmacies. Please confirm current stock, price and medicine suitability directly with a licensed pharmacist. A listing is not a prescription or treatment recommendation.</p>
  </main><PublicFooter/></>;
}
