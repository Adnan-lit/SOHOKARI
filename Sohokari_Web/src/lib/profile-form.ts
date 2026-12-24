/** The profile form's starting values: the account's own once loaded, else the name saved at sign-in. */
export function profileForm(
  me?: { name?: string | null; phone?: string | null } | null,
  fallbackName?: string | null,
): { name: string; phone: string } {
  return { name: me?.name ?? fallbackName ?? "", phone: me?.phone ?? "" };
}
