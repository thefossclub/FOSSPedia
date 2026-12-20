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
    subject: `${code} | Verify your FOSSPedia account`,

    text: `Hi ${name},

    Welcome to FOSSPedia!

    Use the verification code below to complete your registration:

    ${code}

    This code expires in ${ttlMinutes} minutes and can only be used once.

    If you didn't request this verification, you can safely ignore this email.

    — Team FOSSPedia
    The FOSS Club`,

    html: `<!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <meta name="color-scheme" content="light" />
      <meta name="supported-color-schemes" content="light" />
      <title>Verify your FOSSPedia account</title>
    </head>

    <body style="margin:0;padding:0;background-color:#ffffff;font-family:Arial,Helvetica,sans-serif;color:#000000;" bgcolor="#ffffff">

      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#ffffff" style="background-color:#ffffff;">
        <tr>
          <td align="center" style="padding:48px 16px;">

            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#ffffff" style="max-width:480px;background-color:#ffffff;border:1px solid #eeeeee;border-radius:12px;">

              <!-- Header -->
              <tr>
                <td style="padding:32px 32px 12px;">
                  <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                    <tr>
                      <td valign="middle">
                        <img
                          src="https://thefossclub.org/LogoFOSS.webp"
                          width="36"
                          height="36"
                          alt="FOSSPedia"
                          style="display:block;width:36px;height:36px;border:0;border-radius:8px;"
                        />
                      </td>
                      <td valign="middle" style="padding-left:10px;font-size:18px;font-weight:700;color:#000000;">
                        FOSSPedia
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>

              <!-- Content -->
              <tr>
                <td style="padding:24px 32px 32px;">

                  <h1 style="margin:0 0 16px;font-size:26px;line-height:1.3;font-weight:700;color:#000000;">
                    Verify your email
                  </h1>

                  <p style="margin:0 0 12px;font-size:15px;line-height:1.7;color:#333333;">
                    Hi <strong> ${safeName} </strong>, welcome to FOSSPedia!
                  </p>

                  <p style="margin:0 0 28px;font-size:15px;line-height:1.7;color:#555555;">
                    Use the verification code below to complete your registration and get started.
                  </p>

                  <!-- Verification Code -->
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f7fff8" style="background-color:#f7fff8;border:1px solid #dcefe0;border-radius:10px;">
                    <tr>
                      <td align="center" style="padding:24px 16px;">

                        <p style="margin:0 0 12px;font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#555555;">
                          Your verification code
                        </p>

                        <p style="margin:0;font-family:'Courier New',monospace;font-size:34px;font-weight:700;letter-spacing:8px;color:#16803c;">
                          ${code}
                        </p>

                      </td>
                    </tr>
                  </table>

                  <p style="margin:18px 0 0;text-align:center;font-size:13px;color:#666666;">
                    Expires in ${ttlMinutes} minutes · Single use
                  </p>

                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:28px;">
                    <tr>
                      <td style="border-top:1px solid #eeeeee;padding-top:20px;">
                        <p style="margin:0;font-size:13px;line-height:1.7;color:#666666;">
                          If you didn't request this verification, you can safely ignore this email. Never share your verification code with anyone.
                        </p>
                      </td>
                    </tr>
                  </table>

                </td>
              </tr>

              <!-- Footer -->
              <tr>
                <td style="padding:20px 32px;background-color:#ffffff;border-top:1px solid #eeeeee;">
                  <p style="margin:0;font-size:13px;font-weight:600;color:#333333;">
                    Team FOSSPedia
                  </p>
                  <p style="margin:5px 0 0;font-size:12px;color:#777777;">
                    Built by The FOSS Club · Open Source · Together.
                  </p>
                </td>
              </tr>

            </table>

          </td>
        </tr>
      </table>

    </body>
    </html>`,
  };
}
