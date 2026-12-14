// Only the public reCAPTCHA site key is returned to the browser.
const SITE = 'fibroidtreatmentturkey.com';
const FROM = 'Web İletişim Formu';

function readForm(body) {
  if (body?.formType !== 'appointment' || !['en', 'de'].includes(body.locale)
    || body.privacy !== true || body.kvkk !== true) return null;

  const data = { locale: body.locale };
  const limits = { firstName: 80, lastName: 80, email: 254, phone: 32, notes: 1500, recaptchaToken: 8192 };
  for (const [name, limit] of Object.entries(limits)) {
    const value = body[name] ?? '';
    if (typeof value !== 'string' || value.length > limit) return null;
    if (name !== 'notes' && /[\x00-\x1f\x7f\u2028\u2029]/.test(value)) return null;
    data[name] = value.trim();
  }
  if (!data.firstName || !data.lastName || !data.recaptchaToken) return null;
  if (!/^[a-z0-9.!#$%&'*+/=?^_{}|~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(data.email)) return null;
  if (data.phone && (!/^[+\d(). /-]+$/.test(data.phone) || data.phone.replace(/\D/g, '').length < 6)) return null;
  return data;
}

const ACTION = 'appointment_submit';
const ALLOWED_HOSTS = new Set([SITE, 'www.' + SITE, 'fibroidtreatmentturkeycom.vercel.app']);

async function verify(token, enterprise) {
  const signal = AbortSignal.timeout(6000);
  let valid, action, hostname, score;
  if (enterprise) {
    const project = encodeURIComponent(process.env.RECAPTCHA_PROJECT_ID.trim());
    const response = await fetch('https://recaptchaenterprise.googleapis.com/v1/projects/' + project + '/assessments', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': process.env.RECAPTCHA_API_KEY.trim()
      },
      body: JSON.stringify({ event: {
        token, siteKey: process.env.RECAPTCHA_SITE_KEY.trim(), expectedAction: ACTION
      } }),
      signal
    });
    if (!response.ok) throw new Error('Assessment unavailable');
    const result = await response.json();
    ({ valid, action, hostname } = result.tokenProperties || {});
    score = result.riskAnalysis?.score;
  } else {
    const response = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret: process.env.RECAPTCHA_SECRET_KEY.trim(), response: token }),
      signal
    });
    if (!response.ok) throw new Error('SiteVerify unavailable');
    const result = await response.json();
    if (result['error-codes']?.some(code => ['invalid-input-secret', 'missing-input-secret'].includes(code))) {
      throw new Error('Verification configuration');
    }
    ({ success: valid, action, hostname, score } = result);
  }

  // Log only a category, never tokens, form fields or provider responses.
  if (valid !== true) return 'token';
  if (action !== ACTION) return 'action';
  if (!ALLOWED_HOSTS.has(hostname)) return 'hostname';
  if (!Number.isFinite(score) || score < 0.5 || score > 1) return 'score';
  return null;
}


function escapeHtml(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

function buildMail(data) {
  // Never use browser-supplied site, recipient, subject or page URL.
  const language = data.locale.toUpperCase();
  const pageUrl = 'https://' + SITE + (data.locale === 'de' ? '/de/' : '/');
  const subject = '[' + SITE + '] [' + language + '] Randevu Talebi - ' + data.firstName + ' ' + data.lastName;
  const rows = [
    ['Kaynak site', SITE], ['Form türü', 'Randevu Talebi'], ['Dil', language],
    ['Ad', data.firstName], ['Soyad', data.lastName], ['E-posta', data.email],
    ['Telefon', data.phone || '–'], ['Mesaj', data.notes || '–'],
    ['Sayfa', pageUrl], ['Zaman (UTC)', new Date().toISOString()]
  ];
  const htmlBody = '<table style="border-collapse:collapse;font:15px/1.5 Arial,sans-serif;color:#071f41">'
    + rows.map(([label, value], index) =>
      '<tr style="background:' + (index === 0 ? '#165fc7;color:white' : '#f2f8fe') + '">'
      + '<th align="left" style="padding:10px;vertical-align:top">' + label + '</th>'
      + '<td style="padding:10px;white-space:pre-wrap">' + escapeHtml(value) + '</td></tr>'
    ).join('') + '</table>';
  return {
    secret: process.env.GOOGLE_APPS_SCRIPT_SHARED_SECRET,
    to: process.env.FORM_TO_EMAIL, from: FROM, replyTo: data.email, subject, htmlBody,
    textBody: rows.map(([label, value]) => label + ': ' + value).join('\n'),
    metadata: { formType: 'appointment', locale: data.locale, pageUrl, site: SITE }
  };
}

async function sendMail(data) {
  const response = await fetch(process.env.GOOGLE_APPS_SCRIPT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(buildMail(data)),
    signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) return false;
  const result = (await response.text()).trim();
  if (/^(ok|success)$/i.test(result)) return true;
  return JSON.parse(result)?.ok === true;
}

module.exports = async function forms(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const fail = (status, code) => res.status(status).json({ ok: false, code });
  if (!['GET', 'POST'].includes(req.method)) {
    res.setHeader('Allow', 'GET, POST');
    return fail(405, 'method');
  }
  const { RECAPTCHA_SITE_KEY, RECAPTCHA_SECRET_KEY, GOOGLE_APPS_SCRIPT_URL,
    GOOGLE_APPS_SCRIPT_SHARED_SECRET, FORM_TO_EMAIL } = process.env;
  // Choose one verifier per deployment. Never retry a rejected assessment via SiteVerify.
  const enterprise = Boolean(process.env.RECAPTCHA_PROJECT_ID || process.env.RECAPTCHA_API_KEY);
  const credentials = enterprise
    ? [process.env.RECAPTCHA_PROJECT_ID, process.env.RECAPTCHA_API_KEY]
    : [RECAPTCHA_SECRET_KEY];
  if (![RECAPTCHA_SITE_KEY, ...credentials, GOOGLE_APPS_SCRIPT_SHARED_SECRET, FORM_TO_EMAIL]
      .every(value => value?.trim())
    || !/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(GOOGLE_APPS_SCRIPT_URL)) {
    return fail(503, 'unavailable');
  }
  if (req.method === 'GET') {
    const siteKey = RECAPTCHA_SITE_KEY.trim();
    return res.status(200).json(enterprise ? { siteKey, enterprise } : { siteKey });
  }
  if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) return fail(415, 'invalid');

  let data;
  try {
    const body = req.body;
    data = readForm(typeof body === 'string' ? JSON.parse(body) : body);
  } catch {
    return fail(400, 'invalid');
  }
  if (!data) return fail(400, 'invalid');
  try {
    const rejection = await verify(data.recaptchaToken, enterprise);
    if (rejection) {
      console.warn('reCAPTCHA rejected:', rejection);
      return fail(403, 'verification');
    }
  } catch {
    console.warn('reCAPTCHA service or configuration unavailable');
    return fail(503, 'unavailable');
  }
  try {
    if (await sendMail(data)) return res.status(200).json({ ok: true });
  } catch {
    // Do not log patient information or the relay response.
  }
  return fail(502, 'uncertain');
};
