export default function BrandLogo({size = 'header'}: {size?: 'header' | 'footer'}) {
  return <span className={`logo-mark brand-mark-${size}`} aria-hidden="true"><img src="/images/saied-mark.svg" alt="" /></span>;
}
