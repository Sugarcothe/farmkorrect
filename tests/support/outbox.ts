// Messages the app tried to send during a test (never actually delivered).
export const outbox = {
  sms: [] as { to: string; text: string }[],
  email: [] as { to: string; subject: string; text: string; from?: string }[],
  smsFailing: false,
  /** makes the fake SMTP server refuse every message */
  emailFailing: false,
  /** options passed to nodemailer.createTransport */
  smtpTransports: [] as Record<string, unknown>[],
  /** images "stored" on the fake Cloudinary, by public id */
  images: new Map<string, Buffer>(),
  /** every field of every Cloudinary request, to check what was sent */
  imageRequests: [] as Record<string, string>[],
  imagesFailing: false,
};

/** Work scheduled with next/server `after()`; run it with flushAfter(). */
export const pendingAfter: (() => unknown)[] = [];

export function resetOutbox() {
  outbox.sms.length = 0;
  outbox.email.length = 0;
  outbox.smsFailing = false;
  outbox.emailFailing = false;
  outbox.smtpTransports.length = 0;
  outbox.images.clear();
  outbox.imageRequests.length = 0;
  outbox.imagesFailing = false;
  pendingAfter.length = 0;
}

export async function flushAfter() {
  while (pendingAfter.length) await pendingAfter.shift()!();
}

/** The six-digit code in the latest verification email to an address. */
export function lastOtp(email: string): string {
  const to = email.trim().toLowerCase();
  const message = outbox.email.filter((m) => m.to === to && /verification code/.test(m.subject)).at(-1);
  const code = message?.text.match(/\b(\d{6})\b/)?.[1];
  if (!code) throw new Error(`No verification code was emailed to ${email}`);
  return code;
}

/** Verification-code emails captured so far. */
export function otpEmails() {
  return outbox.email.filter((m) => /verification code/.test(m.subject));
}

/** The token from the latest password-reset message to an email address or phone number (E.164). */
export function lastResetToken(address: string): string {
  const messages = address.includes("@")
    ? outbox.email.filter((m) => m.to === address.toLowerCase())
    : outbox.sms.filter((m) => m.to === address.replace(/^\+/, ""));
  const message = messages.filter((m) => m.text.includes("reset-password")).at(-1);
  const token = message?.text.match(/#token=([A-Za-z0-9_-]{43})/)?.[1];
  if (!token) throw new Error(`No reset link was sent to ${address}`);
  return token;
}

/** Password-reset messages sent on either channel. */
export function resetMessages() {
  return [...outbox.email, ...outbox.sms].filter((m) => m.text.includes("reset-password"));
}
