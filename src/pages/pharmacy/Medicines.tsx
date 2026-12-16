import PharmacyNav from '../../features/pharmacy/components/PharmacyNav';
import PharmacyListingManager from '../../features/pharmacy/components/PharmacyListingManager';

export default function Medicines() {
  return <div className="pharmacy-shell"><PharmacyNav/><main className="pharmacy-main">
    <header className="pharmacy-header"><div><span className="eyebrow">MEDICINE CATALOGUE</span><h1>Public medicine listings</h1><p>Manage the medicine stock patients can find at your pharmacy.</p></div></header>
    <PharmacyListingManager/>
  </main></div>;
}
