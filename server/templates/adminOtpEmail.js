import { escapeHtml, renderEmailLayout } from './emailLayout.js';

export const buildAdminOtpEmail = ({ otp, expiryMinutes = 5, adminName = 'Administrator' }) => {
  const safeOtp = escapeHtml(otp);
  const safeName = escapeHtml(adminName);
  const safeMinutes = escapeHtml(expiryMinutes);

  const subject = 'Chembros Pharma — Admin Login Verification Code';
  const text = [
    `Hello ${adminName},`,
    '',
    'A sign-in attempt was made to the Chembros Pharma Administration Portal.',
    `Your 6-digit verification code is: ${otp}`,
    '',
    `This code expires in ${expiryMinutes} minutes and can only be used once.`,
    'Security Notice: Never share this code with anyone. If you did not attempt to sign in, please change your administrator password immediately.'
  ].join('\n');

  const bodyHtml = `
    <h1 style="margin:0 0 12px;font-size:20px;font-weight:700;color:#14532D;">Admin Login Verification</h1>
    <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#2E3B33;">
      Hello ${safeName},<br />
      Use the one-time verification code below to complete your sign-in to the Chembros Pharma Administration Portal.
    </p>
    <div style="margin:22px 0;padding:18px;background-color:#F2F8F4;border:1px solid #B7DEC5;border-radius:6px;text-align:center;">
      <div style="font-size:11px;font-weight:600;letter-spacing:1.2px;text-transform:uppercase;color:#166534;margin-bottom:6px;">One-Time Verification Code</div>
      <div style="font-size:32px;font-weight:700;letter-spacing:8px;color:#14532D;font-family:'Courier New',Courier,monospace;">${safeOtp}</div>
    </div>
    <p style="margin:0 0 14px;font-size:13px;line-height:1.6;color:#2E3B33;">
      This code will expire in <strong>${safeMinutes} minutes</strong> and can only be used once.
    </p>
    <div style="padding:12px 14px;background-color:#FEF7EC;border-left:3px solid #B45309;font-size:12px;line-height:1.5;color:#78350F;">
      <strong>Security Warning:</strong> Chembros Pharma staff will never ask for this code. If you did not initiate this sign-in, ignore this code and update your password immediately.
    </div>
  `;

  return {
    subject,
    text,
    html: renderEmailLayout({
      title: subject,
      preheader: `Your Chembros Pharma verification code is valid for ${expiryMinutes} minutes.`,
      bodyHtml
    })
  };
};
