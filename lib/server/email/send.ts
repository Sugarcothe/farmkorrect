import "server-only";
import { getFixedOtpCode, isDevEmailConsoleEnabled } from "../config";
import type { DeliveryResult } from "../sms/termii";
import { isResendConfigured, sendViaResend } from "./resend";
import { isSmtpConfigured, sendViaSmtp } from "./smtp";

// The one way the app sends email. SMTP (Gmail) is used when configured,
// otherwise Resend. In development with neither, EMAIL_DEV_CONSOLE prints
// messages to the terminal instead.

export type EmailMessage = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

/** Whether real email can be sent (a provider is configured). */
export function isEmailConfigured(): boolean {
  return isSmtpConfigured() || isResendConfigured();
}

/** Whether verification codes can reach users by email, counting demo and dev modes. */
export function canSendVerificationEmail(): boolean {
  return isEmailConfigured() || getFixedOtpCode() !== null || isDevEmailConsoleEnabled();
}

export async function sendEmail(message: EmailMessage): Promise<DeliveryResult> {
  if (isSmtpConfigured()) return sendViaSmtp(message);
  if (isResendConfigured()) return sendViaResend(message);
  if (isDevEmailConsoleEnabled()) {
    // development only (see isDevEmailConsoleEnabled): the terminal is the inbox
    console.info(`\n[dev email] to ${message.to}: ${message.subject}\n${message.text}\n`);
    return { delivered: true };
  }
  return { delivered: false, reason: "not_configured" };
}
