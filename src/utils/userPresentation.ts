/** Presentation-only rule for the signed-in user in the application header. */
export const shouldShowRoleLabel = (role: string | null | undefined): boolean => role !== 'CUSTOMER';
