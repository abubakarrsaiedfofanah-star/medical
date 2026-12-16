import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { authService } from '../features/authentication/authService';
import { canAccessPortalSection, portalHomePath, validPortalRoles } from '../features/authentication/portalAccess';

const mobileRoles = new Set(['patient', 'doctor', 'nurse', 'pharmacist', 'pharmacy', 'clinic', 'hospital', 'laboratory']);

export default function ProtectedRoute({ children }: { children: ReactNode }) {
  const location = useLocation();
  const [user, setUser] = useState<Awaited<ReturnType<typeof authService.getCurrentUser>>>(authService.getUser());
  const [checking, setChecking] = useState(!authService.getUser());

  useEffect(() => {
    let active = true;
    const updateUser = (currentUser: Awaited<ReturnType<typeof authService.getCurrentUser>>) => {
      if (active) {
        setUser(currentUser);
        setChecking(false);
      }
    };
    authService.getCurrentUser().then(updateUser).catch(() => updateUser(null));
    const unsubscribe = authService.subscribe(updateUser);
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  if (checking) return <main className="portal portal-loading" aria-live="polite">Checking your secure session...</main>;

  const segments = location.pathname.split('/').filter(Boolean);
  const standalonePharmacy = segments[0] === 'pharmacy';
  const requestedRole = standalonePharmacy ? 'pharmacy' : segments[1];
  const requestedSection = standalonePharmacy
    ? segments[1] === 'portal' ? segments[2] || 'overview' : segments[1] || 'overview'
    : segments[0] === 'dashboard' || segments[0] === 'portal'
      ? segments[2] || 'dashboard'
      : undefined;
  const pharmacyManagementSections = new Set(['inventory', 'medicines']);
  const isPharmacistInventory = user?.role === 'pharmacist'
    && ((standalonePharmacy && pharmacyManagementSections.has(requestedSection || ''))
      || (segments[0] === 'dashboard' && segments[1] === 'pharmacist'
        && (pharmacyManagementSections.has(requestedSection || '') || requestedSection === 'pharmacy')));

  if (requestedRole && !validPortalRoles.has(requestedRole)) return <Navigate to="/" replace />;

  const isNativeApp = typeof window !== 'undefined'
    && Boolean((window as Window & { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.());
  if (user?.role === 'admin' && isNativeApp && !mobileRoles.has(requestedRole || '')) {
    return <Navigate to="/" replace />;
  }

  if (user && requestedRole && requestedRole !== user.role && !isPharmacistInventory) {
    return <Navigate to={portalHomePath(user.role)} replace />;
  }

  if (isPharmacistInventory && !standalonePharmacy) return <Navigate to="/pharmacy/medicines" replace />;

  if (user && requestedRole === 'pharmacy' && !standalonePharmacy) {
    const pharmacySection = requestedSection && requestedSection !== 'dashboard' ? `/${requestedSection}` : '';
    const allowedPharmacySections = new Set(['inventory', 'medicines', 'orders', 'sales']);
    return <Navigate to={allowedPharmacySections.has(requestedSection || '') ? `/pharmacy${pharmacySection}` : '/pharmacy/portal'} replace />;
  }

  if (user && requestedRole && requestedSection && !canAccessPortalSection(user.role, requestedSection)) {
    return <Navigate to={portalHomePath(user.role)} replace />;
  }

  if (user && (!requestedRole || requestedRole === user.role)) return children;

  const role = requestedRole || 'patient';
  const authMode = role === 'patient' ? 'register' : 'login';
  const next = `${location.pathname}${location.search}`;
  return <Navigate to={`/auth?mode=${authMode}&role=${role}&next=${encodeURIComponent(next)}`} replace />;
}
