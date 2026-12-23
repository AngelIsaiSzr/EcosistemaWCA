import type { TransactionalEmailData } from "./email";
import { escapeHtml } from "./email-html";

const brands = {
  network: { name: "WCA | Network", accent: "#b91c1c" },
  learn: { name: "WCA | Learn", accent: "#1e528a" },
} as const;

export type EmailField = readonly [label: string, value: string];

type RegistrationEmailContent = {
  brand: keyof typeof brands;
  to: string;
  replyTo: string;
  heading: string;
  title: string;
  introduction: string;
  fields: readonly EmailField[];
  context?: EmailField;
  nextStep: string;
  link: { label: string; href: string };
};

export function buildRegistrationEmail({
  brand, to, replyTo, heading, title, introduction, fields, context, nextStep, link,
}: RegistrationEmailContent): TransactionalEmailData {
  const { name, accent } = brands[brand];
  const text = [
    name,
    heading,
    title,
    "",
    introduction,
    "",
    ...fields.map(([label, value]) => `${label}: ${value}`),
    ...(context ? ["", context[0], context[1]] : []),
    "",
    nextStep,
    `${link.label}: ${link.href}`,
  ].join("\n");

  const rows = fields.map(([label, value]) => `
    <tr>
      <th scope="row" style="padding:9px 12px;text-align:left;vertical-align:top;border-bottom:1px solid #e5e7eb;color:#374151;">${escapeHtml(label)}</th>
      <td style="padding:9px 12px;vertical-align:top;border-bottom:1px solid #e5e7eb;overflow-wrap:anywhere;">${escapeHtml(value)}</td>
    </tr>
  `).join("");

  const contextHtml = context ? `
    <h2 style="margin:22px 0 8px;font-size:16px;">${escapeHtml(context[0])}</h2>
    <p style="margin:0;padding:12px;background:#f9fafb;overflow-wrap:anywhere;">${escapeHtml(context[1]).replace(/\r\n?|\n/g, "<br>")}</p>
  ` : "";

  const html = `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f3f4f6;font-family:Arial,sans-serif;color:#111827;">
      <tr>
        <td align="center" style="padding:20px 12px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border-top:4px solid ${accent};">
            <tr>
              <td style="padding:24px;line-height:1.5;">
                <p style="margin:0 0 10px;color:${accent};font-size:13px;font-weight:bold;">${name}</p>
                <h1 style="margin:0 0 6px;font-size:24px;line-height:1.25;">${escapeHtml(heading)}</h1>
                <p style="margin:0 0 18px;font-weight:bold;color:#374151;">${escapeHtml(title)}</p>
                <p style="margin:0 0 18px;">${escapeHtml(introduction)}</p>
                <table width="100%" cellspacing="0" cellpadding="0" style="background:#f9fafb;font-size:14px;border-collapse:collapse;">
                  ${rows}
                </table>
                ${contextHtml}
                <p style="margin:22px 0 14px;">${escapeHtml(nextStep)}</p>
                <a href="${escapeHtml(link.href)}" style="color:${accent};font-weight:bold;">${escapeHtml(link.label)}</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  `;

  return { to, replyTo, senderId: "contacto", fromName: name, subject: `[${name}] ${heading} · ${title}`, text, html };
}
