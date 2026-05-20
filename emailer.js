const nodemailer = require('nodemailer');

function buildEmailHTML(scanResult) {
  const { items, scannedAt, summary } = scanResult;
  const date = new Date(scannedAt).toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  });

  const urgColor = u => u === 'high' ? '#E24B4A' : u === 'medium' ? '#BA7517' : '#1D9E75';
  const typeLabel = t => t === 'new' ? '🟢 New' : t === 'updated' ? '🟡 Updated' : '🔵 Policy directive';

  const urgent = items.filter(i => i.urgency === 'high');
  const rest = items.filter(i => i.urgency !== 'high');

  const renderItem = item => `
    <div style="border:1px solid #e5e5e5;border-radius:8px;padding:16px 20px;margin-bottom:12px;background:#fff;">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:6px;">
        <div style="font-size:14px;font-weight:600;color:#111;line-height:1.4;flex:1;">${item.title}</div>
        <div style="font-size:11px;white-space:nowrap;color:#666;">${typeLabel(item.type)}</div>
      </div>
      <div style="font-size:12px;color:#888;margin-bottom:8px;">
        <span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:${urgColor(item.urgency)};vertical-align:2px;margin-right:4px;"></span>
        ${item.source} &nbsp;·&nbsp; ${item.date}
      </div>
      <div style="font-size:13px;color:#444;line-height:1.6;">${item.summary}</div>
      <div style="margin-top:10px;">
        ${(item.topics || []).map(t => `<span style="display:inline-block;font-size:11px;padding:2px 8px;border-radius:20px;background:#f0f0f0;color:#555;margin-right:4px;margin-bottom:4px;">${t}</span>`).join('')}
      </div>
      ${item.url ? `<div style="margin-top:8px;"><a href="${item.url}" style="font-size:12px;color:#185FA5;">Read more →</a></div>` : ''}
    </div>
  `;

  return `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f5f5f0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <div style="max-width:620px;margin:0 auto;padding:24px 16px;">

    <div style="background:#fff;border-radius:12px;padding:24px 28px;margin-bottom:16px;border:1px solid #e5e5e5;">
      <div style="font-size:11px;color:#888;text-transform:uppercase;letter-spacing:1px;margin-bottom:4px;">NY Medicaid Monitor</div>
      <div style="font-size:22px;font-weight:700;color:#111;margin-bottom:4px;">Daily digest</div>
      <div style="font-size:13px;color:#888;">${date}</div>

      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:20px;">
        <div style="background:#f5f5f0;border-radius:8px;padding:12px 14px;">
          <div style="font-size:11px;color:#888;margin-bottom:4px;">New items</div>
          <div style="font-size:22px;font-weight:700;color:#0F6E56;">${summary.newItems}</div>
        </div>
        <div style="background:#f5f5f0;border-radius:8px;padding:12px 14px;">
          <div style="font-size:11px;color:#888;margin-bottom:4px;">Policy directives</div>
          <div style="font-size:22px;font-weight:700;color:#111;">${summary.policyDirectives}</div>
        </div>
        <div style="background:#f5f5f0;border-radius:8px;padding:12px 14px;">
          <div style="font-size:11px;color:#888;margin-bottom:4px;">Urgent flags</div>
          <div style="font-size:22px;font-weight:700;color:#A32D2D;">${summary.urgent}</div>
        </div>
      </div>
    </div>

    ${urgent.length > 0 ? `
    <div style="background:#FFF5F5;border:1px solid #F7C1C1;border-radius:12px;padding:16px 20px;margin-bottom:16px;">
      <div style="font-size:12px;font-weight:600;color:#A32D2D;margin-bottom:12px;">⚠ Urgent — action may be needed</div>
      ${urgent.map(renderItem).join('')}
    </div>` : ''}

    <div style="margin-bottom:8px;">
      <div style="font-size:12px;font-weight:600;color:#888;margin-bottom:12px;text-transform:uppercase;letter-spacing:0.5px;">All updates</div>
      ${rest.map(renderItem).join('')}
    </div>

    <div style="text-align:center;font-size:11px;color:#aaa;padding:16px 0;">
      NY Medicaid Monitor · Powered by Claude AI<br>
      Sources: NY Health Access · DOH · OTDA · NYS Medicaid · CMS/Federal
    </div>
  </div>
</body>
</html>`;
}

async function sendDigest(scanResult) {
  const { DIGEST_EMAIL, GMAIL_USER, GMAIL_APP_PASSWORD } = process.env;

  if (!DIGEST_EMAIL || !GMAIL_USER || !GMAIL_APP_PASSWORD) {
    console.log('[email] Email not configured — skipping digest send');
    return;
  }

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD }
  });

  const date = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

  await transporter.sendMail({
    from: `"NY Medicaid Monitor" <${GMAIL_USER}>`,
    to: DIGEST_EMAIL,
    subject: `NY Medicaid digest — ${date} (${scanResult.summary.total} updates, ${scanResult.summary.urgent} urgent)`,
    html: buildEmailHTML(scanResult)
  });

  console.log(`[email] Digest sent to ${DIGEST_EMAIL}`);
}

module.exports = { sendDigest, buildEmailHTML };
