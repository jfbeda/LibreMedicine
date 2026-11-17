/**
 * The address people write to about privacy, deletion or anything else.
 * Set NEXT_PUBLIC_CONTACT_EMAIL in web/.env.local (and in the hosting settings).
 */
export function getContactEmail(): string | null {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  // The placeholder from .env.example doesn't count.
  return /@example\.(com|org)$/i.test(email) ? null : email;
}
