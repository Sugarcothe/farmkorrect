import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { getSmtpConfig, type SmtpConfig } from "../config";
import type { DeliveryResult } from "../sms/termii";
import type { EmailMessage } from "./send";

// Transactional email over SMTP (Gmail with an app password by default).
// Recipients, contents, credentials and raw server replies are never logged:
// failures are reported by error code only.

let cached: { key: string; transporter: Transporter } | null = null;

function transporterFor(config: SmtpConfig): Transporter {
  // rebuilt only if the configuration changes (e.g. between tests)
  const key = `${config.host}:${config.port}:${config.user}:${config.password}`;
  if (cached?.key !== key) {
    cached = {
      key,
      transporter: nodemailer.createTransport({
        host: config.host,
        port: config.port,
        secure: config.secure,
        requireTLS: !config.secure,
        auth: { user: config.user, pass: config.password },
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 15_000,
        logger: false,
        debug: false,
      }),
    };
  }
  return cached.transporter;
}

export function isSmtpConfigured(): boolean {
  return getSmtpConfig() !== null;
}

export async function sendViaSmtp(message: EmailMessage): Promise<DeliveryResult> {
  const config = getSmtpConfig();
  if (!config) return { delivered: false, reason: "not_configured" };

  try {
    const info = await transporterFor(config).sendMail({ from: config.from, ...message });
    const accepted = Array.isArray(info.accepted) && info.accepted.length > 0;
    if (!accepted) {
      console.error("[smtp] email not accepted");
      return { delivered: false, reason: "rejected" };
    }
    return {
      delivered: true,
      messageId: typeof info.messageId === "string" ? info.messageId.slice(0, 100) : undefined,
    };
  } catch (error) {
    const code =
      error && typeof error === "object" && "code" in error && typeof error.code === "string"
        ? error.code.replace(/[^A-Z_]/g, "").slice(0, 30)
        : "unknown";
    console.error(`[smtp] email send failed (${code || "unknown"})`);
    return { delivered: false, reason: code === "EAUTH" ? "auth" : "smtp" };
  }
}
