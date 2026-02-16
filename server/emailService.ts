import { db } from './db';
import { sql } from 'drizzle-orm';

interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

interface GiftEmailData {
  senderName: string;
  recipientName: string;
  recipientEmail?: string;
  senderEmail?: string;
  venueName: string;
  items: Array<{ name: string; quantity: number; unitPrice: string }>;
  subtotal: string;
  tipAmount: string;
  total: string;
  redemptionCode: string;
  expiresAt: string;
  occasion?: string;
  message?: string;
}

async function logEmail(payload: EmailPayload, status: 'sent' | 'queued' | 'failed', error?: string) {
  try {
    await db.execute(sql`
      INSERT INTO email_log (recipient_email, subject, status, error_message, created_at)
      VALUES (${payload.to}, ${payload.subject}, ${status}, ${error || null}, NOW())
    `);
  } catch (e) {
    console.error('Failed to log email:', e);
  }
}

async function sendEmail(payload: EmailPayload): Promise<boolean> {
  const smtpConfigured = process.env.SMTP_HOST && process.env.SMTP_USER;

  if (!smtpConfigured) {
    console.log(`[EMAIL QUEUED] To: ${payload.to} | Subject: ${payload.subject}`);
    console.log(`[EMAIL] Configure SMTP_HOST, SMTP_USER, SMTP_PASS to enable email delivery`);
    await logEmail(payload, 'queued');
    return false;
  }

  try {
    const nodemailer = await import('nodemailer');
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    await transporter.sendMail({
      from: process.env.SMTP_FROM || '"Tequila High Club" <noreply@tequilahighclub.com>',
      to: payload.to,
      subject: payload.subject,
      html: payload.html,
      text: payload.text,
    });

    await logEmail(payload, 'sent');
    return true;
  } catch (error: any) {
    console.error('[EMAIL ERROR]', error.message);
    await logEmail(payload, 'failed', error.message);
    return false;
  }
}

function generateGiftSentEmail(data: GiftEmailData): EmailPayload {
  const itemRows = data.items.map(item =>
    `<tr><td style="padding:8px 12px;border-bottom:1px solid #f0f0f0">${item.name} x${item.quantity}</td><td style="padding:8px 12px;border-bottom:1px solid #f0f0f0;text-align:right">$${(parseFloat(item.unitPrice) * item.quantity).toFixed(2)}</td></tr>`
  ).join('');

  return {
    to: data.senderEmail || '',
    subject: `Gift Sent to ${data.recipientName} - Tequila High Club`,
    html: `
      <div style="max-width:500px;margin:0 auto;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1a1a1a">
        <div style="background:#e05841;padding:24px;text-align:center;border-radius:12px 12px 0 0">
          <h1 style="color:white;margin:0;font-size:20px">Gift Sent!</h1>
        </div>
        <div style="padding:24px;background:white;border:1px solid #e5e5e5">
          <p style="color:#666;font-size:14px">Hey ${data.senderName},</p>
          <p style="color:#666;font-size:14px">Your gift to <strong>${data.recipientName}</strong> at <strong>${data.venueName}</strong> has been confirmed.</p>
          ${data.message ? `<div style="background:#faf5f4;padding:12px;border-radius:8px;margin:16px 0;border-left:3px solid #e05841"><p style="margin:0;font-size:13px;color:#666;font-style:italic">"${data.message}"</p></div>` : ''}
          <table style="width:100%;border-collapse:collapse;margin:16px 0">
            <thead><tr><th style="padding:8px 12px;text-align:left;border-bottom:2px solid #e05841;font-size:13px">Item</th><th style="padding:8px 12px;text-align:right;border-bottom:2px solid #e05841;font-size:13px">Price</th></tr></thead>
            <tbody>${itemRows}</tbody>
            <tfoot>
              <tr><td style="padding:8px 12px;font-size:13px">Subtotal</td><td style="padding:8px 12px;text-align:right;font-size:13px">$${data.subtotal}</td></tr>
              ${parseFloat(data.tipAmount) > 0 ? `<tr><td style="padding:8px 12px;font-size:13px">Tip</td><td style="padding:8px 12px;text-align:right;font-size:13px">$${data.tipAmount}</td></tr>` : ''}
              <tr><td style="padding:8px 12px;font-weight:bold">Total</td><td style="padding:8px 12px;text-align:right;font-weight:bold;color:#e05841">$${data.total}</td></tr>
            </tfoot>
          </table>
          <div style="background:#f8f8f8;padding:16px;border-radius:8px;text-align:center;margin:16px 0">
            <p style="margin:0 0 4px;font-size:11px;color:#999;text-transform:uppercase;letter-spacing:1px">Redemption Code</p>
            <p style="margin:0;font-size:18px;font-family:monospace;font-weight:bold;color:#e05841">${data.redemptionCode}</p>
          </div>
          <p style="font-size:12px;color:#999">Expires: ${new Date(data.expiresAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
        </div>
        <div style="padding:16px;text-align:center;background:#fafafa;border-radius:0 0 12px 12px;border:1px solid #e5e5e5;border-top:0">
          <p style="margin:0;font-size:11px;color:#999">Tequila High Club - Not For Everyone</p>
        </div>
      </div>
    `,
  };
}

function generateGiftReceivedEmail(data: GiftEmailData): EmailPayload {
  const itemList = data.items.map(item => `${item.name} x${item.quantity}`).join(', ');

  return {
    to: data.recipientEmail || '',
    subject: `${data.senderName} sent you a gift! - Tequila High Club`,
    html: `
      <div style="max-width:500px;margin:0 auto;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1a1a1a">
        <div style="background:#e05841;padding:24px;text-align:center;border-radius:12px 12px 0 0">
          <h1 style="color:white;margin:0;font-size:20px">You Got a Gift!</h1>
        </div>
        <div style="padding:24px;background:white;border:1px solid #e5e5e5">
          <p style="color:#666;font-size:14px">Hey ${data.recipientName},</p>
          <p style="color:#666;font-size:14px"><strong>${data.senderName}</strong> sent you drinks at <strong>${data.venueName}</strong>!</p>
          ${data.message ? `<div style="background:#faf5f4;padding:12px;border-radius:8px;margin:16px 0;border-left:3px solid #e05841"><p style="margin:0;font-size:13px;color:#666;font-style:italic">"${data.message}"</p></div>` : ''}
          <p style="color:#666;font-size:14px"><strong>Your drinks:</strong> ${itemList}</p>
          <div style="background:#f8f8f8;padding:16px;border-radius:8px;text-align:center;margin:16px 0">
            <p style="margin:0 0 4px;font-size:11px;color:#999;text-transform:uppercase;letter-spacing:1px">Redemption Code</p>
            <p style="margin:0;font-size:18px;font-family:monospace;font-weight:bold;color:#e05841">${data.redemptionCode}</p>
          </div>
          <p style="font-size:14px;color:#666">Show this code at <strong>${data.venueName}</strong> to redeem your gift.</p>
          <p style="font-size:12px;color:#999">Expires: ${new Date(data.expiresAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
        </div>
        <div style="padding:16px;text-align:center;background:#fafafa;border-radius:0 0 12px 12px;border:1px solid #e5e5e5;border-top:0">
          <p style="margin:0;font-size:11px;color:#999">Tequila High Club - Not For Everyone</p>
        </div>
      </div>
    `,
  };
}

function generateRefundEmail(data: { userName: string; email: string; redemptionCode: string; amount: string; venueName: string }): EmailPayload {
  return {
    to: data.email,
    subject: `Refund Processed - Tequila High Club`,
    html: `
      <div style="max-width:500px;margin:0 auto;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1a1a1a">
        <div style="background:#e05841;padding:24px;text-align:center;border-radius:12px 12px 0 0">
          <h1 style="color:white;margin:0;font-size:20px">Refund Processed</h1>
        </div>
        <div style="padding:24px;background:white;border:1px solid #e5e5e5">
          <p style="color:#666;font-size:14px">Hey ${data.userName},</p>
          <p style="color:#666;font-size:14px">Your refund of <strong>$${data.amount}</strong> for the gift at <strong>${data.venueName}</strong> (code: ${data.redemptionCode}) has been processed.</p>
          <p style="color:#666;font-size:14px">The refund will appear on your statement within 5-10 business days.</p>
        </div>
        <div style="padding:16px;text-align:center;background:#fafafa;border-radius:0 0 12px 12px;border:1px solid #e5e5e5;border-top:0">
          <p style="margin:0;font-size:11px;color:#999">Tequila High Club - Not For Everyone</p>
        </div>
      </div>
    `,
  };
}

export const emailService = {
  sendEmail,
  sendGiftSentReceipt: async (data: GiftEmailData) => {
    if (!data.senderEmail) return false;
    return sendEmail(generateGiftSentEmail(data));
  },
  sendGiftReceivedNotification: async (data: GiftEmailData) => {
    if (!data.recipientEmail) return false;
    return sendEmail(generateGiftReceivedEmail(data));
  },
  sendRefundConfirmation: async (data: { userName: string; email: string; redemptionCode: string; amount: string; venueName: string }) => {
    if (!data.email) return false;
    return sendEmail(generateRefundEmail(data));
  },
};
