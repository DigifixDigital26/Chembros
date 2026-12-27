import { escapeHtml, renderEmailLayout } from './emailLayout.js';

export const buildPasswordChangedEmail = ({ adminName = 'Administrator', changedAt = new Date() }) => {
  const safeName = escapeHtml(adminName);
  const formattedTime = escapeHtml(
    changedAt instanceof Date ? changedAt.toUTCString() : new Date(changedAt).toUTCString()
  );

  const subject = 'Chembros Pharma — Administrator Password Changed';
  const text = [
    `Hello ${adminName},`,
    '',
    'The password for your Chembros Pharma Administration account was successfully changed.',
    `Time: ${formattedTime}`,
    'All existing administrator sessions have been signed out.',
    '',
    'If you did not authorize this change, please contact your system administrator immediately and secure your email account.'
  ].join('\n');

  const bodyHtml = `
    <h1 style="margin:0 0 12px;font-size:20px;font-weight:700;color:#14532D;">Password Changed Successfully</h1>
    <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#2E3B33;">
      Hello ${safeName},<br />
      This is a confirmation that the password for your Chembros Pharma Administration Portal account was changed on <strong>${formattedTime}</strong>.
    </p>
    <p style="margin:0 0 16px;font-size:13px;line-height:1.6;color:#2E3B33;">
      For your protection, all active administrator sessions have been invalidated. A fresh sign-in and email OTP verification are required to access the portal.
    </p>
    <div style="padding:12px 14px;background-color:#FEF2F2;border-left:3px solid #B91C1C;font-size:12px;line-height:1.5;color:#7F1D1D;">
      <strong>Security Warning:</strong> If you did not make this change, your account may be compromised. Secure your email account and contact your technical administrator immediately.
    </div>
  `;

  return {
    subject,
    text,
    html: renderEmailLayout({
      title: subject,
      preheader: 'Your Chembros Pharma administrator password was changed.',
      bodyHtml
    })
  };
};
