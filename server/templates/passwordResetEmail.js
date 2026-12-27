import { escapeHtml, renderEmailLayout } from './emailLayout.js';

export const buildPasswordResetEmail = ({ resetUrl, expiryMinutes = 15, adminName = 'Administrator' }) => {
  const safeUrl = escapeHtml(resetUrl);
  const safeName = escapeHtml(adminName);
  const safeMinutes = escapeHtml(expiryMinutes);

  const subject = 'Chembros Pharma — Password Reset Request';
  const text = [
    `Hello ${adminName},`,
    '',
    'We received a request to reset the password for your Chembros Pharma Administration account.',
    `Reset your password using this link (valid for ${expiryMinutes} minutes):`,
    resetUrl,
    '',
    'If you did not request a password reset, you can safely ignore this email. Your password will remain unchanged.'
  ].join('\n');

  const bodyHtml = `
    <h1 style="margin:0 0 12px;font-size:20px;font-weight:700;color:#14532D;">Password Reset Request</h1>
    <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#2E3B33;">
      Hello ${safeName},<br />
      We received a request to reset the password for your Chembros Pharma Administration Portal account.
    </p>
    <div style="margin:24px 0;text-align:center;">
      <a href="${safeUrl}" style="display:inline-block;background-color:#14532D;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:600;padding:12px 26px;border-radius:6px;">
        Reset Administrator Password
      </a>
    </div>
    <p style="margin:0 0 12px;font-size:13px;line-height:1.6;color:#2E3B33;">
      This link will expire in <strong>${safeMinutes} minutes</strong> and can only be used once.
    </p>
    <p style="margin:0 0 16px;font-size:12px;line-height:1.5;color:#5B6B61;word-break:break-all;">
      If the button above does not work, copy and paste this URL into your browser:<br />
      <a href="${safeUrl}" style="color:#166534;">${safeUrl}</a>
    </p>
    <div style="padding:12px 14px;background-color:#F8FAF9;border-left:3px solid #14532D;font-size:12px;line-height:1.5;color:#3E4C43;">
      If you did not request a password reset, please ignore this email. No changes have been made to your account.
    </div>
  `;

  return {
    subject,
    text,
    html: renderEmailLayout({
      title: subject,
      preheader: `Reset your Chembros Pharma admin password within ${expiryMinutes} minutes.`,
      bodyHtml
    })
  };
};
