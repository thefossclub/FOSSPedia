import nodemailer from "nodemailer";

function getTransport() {
  const host = process.env.SMTP_HOST;
  if (!host) return null;
  const port = Number(process.env.SMTP_PORT ?? 587);
  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS ?? "" }
      : undefined,
  });
}

export async function sendMail(options: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<void> {
  const transport = getTransport();
  if (!transport) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SMTP_HOST is not configured");
    }
    console.warn(`[mail:dev] to=${options.to} subject="${options.subject}"`);
    console.warn(options.text);
    return;
  }

  await transport.sendMail({
    from: process.env.MAIL_FROM ?? process.env.SMTP_USER,
    ...options,
  });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function verificationEmail(
  name: string,
  code: string,
  ttlMinutes: number
) {
  const safeName = escapeHtml(name);
  return {
    subject: `${code} is your FOSSPedia verification code`,
    text: `Hi ${name},\n\nYour FOSSPedia verification code is ${code}.\nIt expires in ${ttlMinutes} minutes and can be used once.\n\nIf you did not create an account, you can ignore this email.`,
    html: `<p>Hi ${safeName},</p><p>Your FOSSPedia verification code is:</p><p style="font-size:28px;font-weight:700;letter-spacing:6px">${code}</p><p>It expires in ${ttlMinutes} minutes and can be used once.</p><p>If you did not create an account, you can ignore this email.</p>`,
  };
}
