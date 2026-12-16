export const selectablePortalRoles = [
  'patient', 'doctor', 'nurse', 'pharmacist', 'pharmacy', 'clinic', 'hospital', 'laboratory',
] as const;

export const validPortalRoles = new Set([...selectablePortalRoles, 'admin']);

export const portalSections: Record<string, readonly string[]> = {
  patient: ['dashboard', 'patients', 'appointments', 'records', 'prescriptions', 'pharmacy', 'payments', 'receipts', 'messages', 'security', 'settings'],
  doctor: ['dashboard', 'patients', 'appointments', 'records', 'prescriptions', 'messages', 'security', 'settings'],
  nurse: ['dashboard', 'patients', 'appointments', 'records', 'messages', 'security', 'settings'],
  pharmacist: ['dashboard', 'prescriptions', 'pharmacy', 'inventory', 'medicines', 'receipts', 'messages', 'security', 'settings'],
  clinic: ['dashboard', 'patients', 'appointments', 'records', 'prescriptions', 'payments', 'receipts', 'messages', 'security', 'settings'],
  hospital: ['dashboard', 'patients', 'appointments', 'records', 'prescriptions', 'payments', 'receipts', 'messages', 'security', 'settings'],
  laboratory: ['dashboard', 'patients', 'appointments', 'records', 'payments', 'receipts', 'messages', 'security', 'settings'],
  admin: ['dashboard', 'patients', 'appointments', 'records', 'payments', 'receipts', 'messages', 'security', 'settings'],
  pharmacy: ['overview', 'inventory', 'medicines', 'orders', 'sales'],
};

export function canAccessPortalSection(role: string, section: string) {
  return portalSections[role]?.includes(section) ?? false;
}

export function portalHomePath(role: string) {
  return role === 'pharmacy' ? '/pharmacy/portal' : `/dashboard/${role}`;
}
