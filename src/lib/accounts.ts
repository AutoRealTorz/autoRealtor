import { containsControlChars } from "@/lib/input-safety";

export type GuestContact = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
};

export function parseGuestContact(input: {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
}): { ok: true; contact: GuestContact } | { ok: false; error: string } {
  const firstName = (input.firstName ?? "").trim();
  const lastName = (input.lastName ?? "").trim();
  const email = (input.email ?? "").trim().toLowerCase();
  const phone = (input.phone ?? "").trim();

  if (containsControlChars(firstName) || containsControlChars(lastName) || containsControlChars(email) || containsControlChars(phone)) {
    return { ok: false, error: "Names, email, and phone cannot contain control characters." };
  }
  if (firstName.length < 1 || firstName.length > 40) return { ok: false, error: "Enter your first name." };
  if (lastName.length < 1 || lastName.length > 40) return { ok: false, error: "Enter your last name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Enter a valid email." };
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15) return { ok: false, error: "Enter a mobile number with at least 10 digits." };

  return { ok: true, contact: { firstName, lastName, email, phone } };
}

export function displayName(contact: GuestContact): string {
  return `${contact.firstName} ${contact.lastName}`.trim();
}
