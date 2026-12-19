import "server-only";
import { canSendVerificationEmail, sendEmail } from "./email/send";
import { getFixedOtpCode } from "./config";
import type { DeliveryResult } from "./sms/termii";

// Sends account verification codes by email. The code only ever appears in
// the message itself; it is never logged.

export { canSendVerificationEmail };

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

export function otpEmail(fullName: string, code: string) {
  const subject = `${code} is your Farm Korret Nig verification code`;
  const text = `Hi ${fullName},\n\nYour Farm Korret Nig verification code is ${code}. It expires in 5 minutes.\n\nNever share this code with anyone — Farm Korret staff will never ask for it. If you didn't create an account, you can ignore this email.`;
  const html = `<p>Hi ${escapeHtml(fullName)},</p>
<p>Your Farm Korret Nig verification code is:</p>
<p style="font-size:28px;font-weight:700;letter-spacing:6px;color:#004b2e;margin:16px 0">${escapeHtml(code)}</p>
<p>It expires in 5 minutes. Never share this code with anyone — Farm Korret staff will never ask for it.</p>
<p style="color:#666666;font-size:13px">If you didn't create an account, you can ignore this email.</p>`;
  return { subject, text, html };
}

export async function sendVerificationCode(
  user: { email: string; fullName: string },
  code: string,
): Promise<DeliveryResult> {
  // demo mode (OTP_FIXED_CODE, only while no email provider is configured): nothing is sent
  if (getFixedOtpCode() !== null) return { delivered: true };
  return sendEmail({ to: user.email, ...otpEmail(user.fullName, code) });
}
