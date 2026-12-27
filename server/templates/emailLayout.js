export const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export const renderEmailLayout = ({ title, preheader = '', bodyHtml }) => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F3F6F4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1A241E;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F3F6F4;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#FFFFFF;border:1px solid #DCE5DF;border-radius:8px;overflow:hidden;">
          <tr>
            <td style="background-color:#14532D;padding:22px 28px;border-bottom:3px solid #0F3D22;">
              <div style="font-size:18px;font-weight:700;letter-spacing:0.4px;color:#FFFFFF;">CHEMBROS PHARMA</div>
              <div style="font-size:11px;font-weight:500;letter-spacing:1.1px;text-transform:uppercase;color:#C7E3D1;margin-top:4px;">Administration Security</div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background-color:#F8FAF9;padding:16px 28px;border-top:1px solid #E5ECE7;font-size:12px;line-height:1.5;color:#5B6B61;">
              This is an automated security message from Chembros Pharma. Please do not reply directly to this email.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
