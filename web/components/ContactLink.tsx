import { getContactEmail } from "@/lib/contact";

/** A mailto link to the site's contact address, or a plain note if it isn't set yet. */
export function ContactLink({ subject }: { subject?: string }) {
  const email = getContactEmail();
  if (!email) return <span>the site owner (a contact address will be added here soon)</span>;
  const href = `mailto:${email}${subject ? `?subject=${encodeURIComponent(subject)}` : ""}`;
  return <a href={href}>{email}</a>;
}
