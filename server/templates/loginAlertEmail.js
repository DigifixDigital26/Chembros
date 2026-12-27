import { escapeHtml, renderEmailLayout } from './emailLayout.js';

export const buildLoginAlertEmail = ({
  adminName = 'Administrator',
  loginDate,
  loginTime,
  browser = 'Unavailable',
  ipAddress = 'Unavailable'
}) => {
  const safeName = escapeHtml(adminName);
  const safeDate = escapeHtml(loginDate);
  const safeTime = escapeHtml(loginTime);
  const safeBrowser = escapeHtml(browser);
  const safeIp = escapeHtml(ipAddress);

  const subject = 'Chembros Pharma — Successful Admin Login Alert';
  const text = [
    `Hello ${adminName},`,
    '',
    'A successful sign-in to the Chembros Pharma Administration Portal was completed.',
    `Date: ${loginDate}`,
    `Time: ${loginTime}`,
    `Browser: ${browser}`,
    `IP Address: ${ipAddress}`,
    '',
    'If this was not you, reset your administrator password immediately.'
  ].join('\n');

  const bodyHtml = `
    <h1 style="margin:0 0 12px;font-size:20px;font-weight:700;color:#14532D;">Successful Admin Login Alert</h1>
    <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#2E3B33;">
      Hello ${safeName},<br />
      A sign-in to the Chembros Pharma Administration Portal was successfully verified and completed.
    </p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:16px 0;border:1px solid #DCE5DF;border-radius:6px;background-color:#F8FAF9;">
      <tr>
        <td style="padding:10px 14px;font-size:12px;font-weight:600;color:#5B6B61;border-bottom:1px solid #E5ECE7;width:130px;">Date</td>
        <td style="padding:10px 14px;font-size:13px;color:#1A241E;border-bottom:1px solid #E5ECE7;">${safeDate}</td>
      </tr>
      <tr>
        <td style="padding:10px 14px;font-size:12px;font-weight:600;color:#5B6B61;border-bottom:1px solid #E5ECE7;">Time</td>
        <td style="padding:10px 14px;font-size:13px;color:#1A241E;border-bottom:1px solid #E5ECE7;">${safeTime}</td>
      </tr>
      <tr>
        <td style="padding:10px 14px;font-size:12px;font-weight:600;color:#5B6B61;border-bottom:1px solid #E5ECE7;">Browser</td>
        <td style="padding:10px 14px;font-size:13px;color:#1A241E;border-bottom:1px solid #E5ECE7;word-break:break-word;">${safeBrowser}</td>
      </tr>
      <tr>
        <td style="padding:10px 14px;font-size:12px;font-weight:600;color:#5B6B61;">IP Address</td>
        <td style="padding:10px 14px;font-size:13px;color:#1A241E;">${safeIp}</td>
      </tr>
    </table>
    <div style="padding:12px 14px;background-color:#FEF7EC;border-left:3px solid #B45309;font-size:12px;line-height:1.5;color:#78350F;">
      If you do not recognize this sign-in, please reset your administrator password immediately.
    </div>
  `;

  return {
    subject,
    text,
    html: renderEmailLayout({
      title: subject,
      preheader: `Successful admin login on ${loginDate} at ${loginTime}.`,
      bodyHtml
    })
  };
};
