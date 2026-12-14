const header = document.querySelector('header');
const menu = header.querySelector('.menu');
const nav = document.getElementById('navigation');

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  header.classList.toggle('open', open);
}

header.classList.add('interactive');
menu.addEventListener('click', () => {
  const open = !header.classList.contains('open');
  setMenu(open);
  if (open) nav.querySelector('a').focus({ preventScroll: true });
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && header.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
header.addEventListener('focusout', event => {
  if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false);
});

const languageLinks = document.querySelectorAll('.languages a');
const localFile = location.protocol === 'file:';
if (localFile) {
  for (const link of languageLinks) link.href += 'index.html';
}

function syncLanguageLinks() {
  for (const link of languageLinks) link.hash = location.hash;
}
syncLanguageLinks();
window.addEventListener('hashchange', syncLanguageLinks);

const viewer = document.querySelector('.image-viewer');
if (viewer?.showModal) {
  for (const link of document.querySelectorAll('.credentials a')) {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const image = link.querySelector('img').cloneNode();
      viewer.setAttribute('aria-label', image.alt);
      viewer.append(image);
      viewer.showModal();
    });
  }
  viewer.addEventListener('click', event => {
    if (event.target === viewer || event.target.closest('button')) viewer.close();
  });
  viewer.addEventListener('close', () => viewer.querySelector('img')?.remove());
}

const modal = document.querySelector('dialog[aria-labelledby="film-title"]');
const screenArea = modal.querySelector('.screen');
const title = modal.querySelector('strong');
const fallback = modal.querySelector('a');
modal.querySelector('button').addEventListener('click', () => modal.close());
modal.addEventListener('click', event => {
  if (event.target === modal) modal.close();
});
modal.addEventListener('close', () => screenArea.replaceChildren());

const banner = document.getElementById('cookie-banner');
const policy = document.getElementById('privacy');
const settings = document.getElementById('cookie-settings');
const permission = document.getElementById('video-permission');
const videoSwitch = document.getElementById('allow-videos');
const externalVideo = document.getElementById('external-video');
const choiceKey = 'ftt-privacy-v1';
const choiceLifetime = 15 * 24 * 60 * 60 * 1000;
let temporaryChoice;
let expiryTimer;

const analyticsSwitch = document.getElementById('allow-analytics');
const isLoopback = ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname);
const preview = localFile || isLoopback;
let analyticsEnabled = false;
let tagLoaded = false;

window.dataLayer = window.dataLayer || [];
function gtag() { window.dataLayer.push(arguments); }
gtag('consent', 'default', {
  analytics_storage: 'denied',
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied'
});

function syncAnalytics(allowed) {
  if (preview || allowed === analyticsEnabled) return;
  analyticsEnabled = allowed;
  gtag('consent', 'update', { analytics_storage: allowed ? 'granted' : 'denied' });
  if (!allowed) {
    const domains = ['', location.hostname];
    if (location.hostname === 'www.fibroidtreatmentturkey.com') domains.push('fibroidtreatmentturkey.com');
    for (const cookie of document.cookie.split(';')) {
      const name = cookie.trim().split('=')[0];
      if (!/^(_ga(_[A-Za-z0-9]+)?|_gid|_gat(_[A-Za-z0-9_-]+)?)$/.test(name)) continue;
      for (const domain of domains) {
        document.cookie = name + '=; Max-Age=0; Path=/' + (domain ? '; Domain=' + domain : '');
      }
    }
    return;
  }
  if (tagLoaded) return;
  tagLoaded = true;
  gtag('js', new Date());
  window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  const tag = document.createElement('script');
  tag.async = true;
  tag.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-PJFNLN3R';
  document.head.append(tag);
}

function reflectChoice() {
  const choice = readChoice();
  videoSwitch.checked = choice?.videos === true;
  analyticsSwitch.checked = choice?.analytics === true;
}

function readChoice() {
  let choice = temporaryChoice;
  if (!choice) {
    try {
      choice = JSON.parse(localStorage.getItem(choiceKey));
    } catch {
      return null;
    }
  }
  if (typeof choice?.videos !== 'boolean' || !Number.isFinite(choice.time)) return null;
  const age = Date.now() - choice.time;
  if (age >= 0 && age < choiceLifetime) return choice;
  temporaryChoice = null;
  try { localStorage.removeItem(choiceKey); } catch {}
  return null;
}

function refreshChoice() {
  const choice = readChoice();
  syncAnalytics(choice?.analytics === true);
  banner.hidden = Boolean(choice);
  clearTimeout(expiryTimer);
  if (choice) expiryTimer = setTimeout(refreshChoice, choice.time + choiceLifetime - Date.now() + 1);
  if (!choice?.videos && modal.open && modal.dataset.once !== 'true') {
    screenArea.replaceChildren();
    modal.close();
  }
}

function saveChoice(videos, analytics) {
  const choice = { videos, analytics, time: Date.now() };
  try {
    localStorage.setItem(choiceKey, JSON.stringify(choice));
    temporaryChoice = null;
  } catch {
    temporaryChoice = choice;
    try { localStorage.removeItem(choiceKey); } catch {}
  }
  refreshChoice();
}

window.addEventListener('storage', event => {
  if (event.key !== choiceKey && event.key !== null) return;
  temporaryChoice = null;
  refreshChoice();
  if (settings.open) reflectChoice();
});
window.addEventListener('pageshow', refreshChoice);
refreshChoice();

function openNotice(dialog) {
  if (dialog === policy) policy.querySelector('[data-settings]').hidden = settings.open;
  if (dialog === settings) reflectChoice();
  dialog.showModal();
  dialog.querySelector('.notice-body').scrollTop = 0;
}

for (const dialog of document.querySelectorAll('.notice')) {
  dialog.querySelector('.close-form').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
}

for (const link of document.querySelectorAll('[data-privacy]')) {
  link.addEventListener('click', event => {
    if (!policy.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openNotice(policy);
  });
}
for (const button of document.querySelectorAll('[data-settings]')) {
  button.hidden = false;
  button.addEventListener('click', () => openNotice(settings));
}
for (const button of document.querySelectorAll('[data-choice]')) {
  button.addEventListener('click', () => {
    const action = button.dataset.choice;
    const allow = action === 'yes' || (action === 'save' && videoSwitch.checked);
    const analytics = action === 'yes' || (action === 'save' && analyticsSwitch.checked);
    saveChoice(allow, analytics);
    if (settings.open) settings.close();
    if (permission.open && !policy.open) {
      permission.close();
      if (allow) playVideo(selectedVideo, false);
    }
  });
}

function openLinkedNotice() {
  const linked = location.hash === '#privacy' ? policy
    : location.hash === '#cookie-settings' ? settings : null;
  if (!linked || !linked.showModal) return;
  openNotice(linked);
  history.replaceState(history.state, '', location.href.split('#')[0]);
  syncLanguageLinks();
}
window.addEventListener('hashchange', openLinkedNotice);
openLinkedNotice();

let selectedVideo;
document.getElementById('play-once').addEventListener('click', () => {
  permission.close();
  playVideo(selectedVideo, true);
});

function playVideo(link, once) {
  modal.dataset.once = String(once);
  const id = link.dataset.video;
  const poster = document.querySelector('.films [data-video="' + id + '"]');
  modal.classList.toggle('vertical', poster.classList.contains('short'));
  title.textContent = poster.textContent.trim();
  fallback.href = poster.href;
  const player = document.createElement('iframe');
  player.title = title.textContent;
  player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  player.referrerPolicy = 'strict-origin-when-cross-origin';
  player.src = 'https://www.youtube-nocookie.com/embed/' + id
    + '?autoplay=1&playsinline=1&hl=' + document.documentElement.lang;
  screenArea.replaceChildren(player);
  modal.showModal();

}

for (const link of document.querySelectorAll('[data-video]')) {
  if (localFile) {
    link.target = '_blank';
    link.rel = 'noopener';
    continue;
  }
  link.addEventListener('click', event => {
    if (!modal.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (readChoice()?.videos) {
      playVideo(link, false);
    } else {
      selectedVideo = link;
      externalVideo.href = link.href;
      openNotice(permission);
    }
  });
}

const consultation = document.getElementById('consultation');
const appointment = document.getElementById('appointmentForm');
const formStatus = appointment.querySelector('.form-status');
const fields = appointment.querySelector('fieldset');
const submitLabel = appointment.querySelector('button[type="submit"] span');
const locale = document.documentElement.lang;
const messages = locale === 'de' ? {
  required: 'Bitte füllen Sie das markierte Feld aus.',
  email: 'Bitte geben Sie eine gültige E-Mail-Adresse ein.',
  phone: 'Bitte prüfen Sie die Telefonnummer.',
  consent: 'Bitte bestätigen Sie den markierten Hinweis.',
  preview: 'Lokale Vorschau. Hier werden nur Ihre Eingaben geprüft.',
  checked: 'Die Eingaben sind gültig. In der Vorschau wurde keine E-Mail gesendet.',
  check: 'Eingaben prüfen',
  sending: 'Anfrage wird gesendet …',
  sent: 'Vielen Dank. Ihre Anfrage wurde an die Klinik gesendet.',
  unavailable: 'Der Versand ist derzeit nicht verfügbar. Bitte kontaktieren Sie die Klinik direkt.',
  verification: 'Die Sicherheitsprüfung ist fehlgeschlagen. Bitte versuchen Sie es erneut.',
  uncertain: 'Der Versand konnte nicht bestätigt werden. Bitte fragen Sie direkt bei der Klinik nach.'
} : {
  required: 'Please fill in the highlighted field.',
  email: 'Please enter a valid email address.',
  phone: 'Please check your phone number.',
  consent: 'Please confirm the highlighted statement.',
  preview: 'Local preview. You can check your entries here.',
  checked: 'Your entries look good. No email was sent in preview mode.',
  check: 'Check entries',
  sending: 'Sending request…',
  sent: 'Thank you. Your request has been sent to the clinic.',
  unavailable: 'Sending is currently unavailable. Please contact the clinic directly.',
  verification: 'The security check failed. Please try again.',
  uncertain: 'We could not confirm delivery. Please check with the clinic directly.'
};

const sendLabel = submitLabel.textContent;
const endpoint = '/api/forms/';
let sending = false;
let captchaLoader;

function showStatus(message, kind = '') {
  formStatus.className = 'form-status ' + kind;
  formStatus.textContent = message;
}

function showPreview() {
  submitLabel.textContent = messages.check;
  showStatus(messages.preview);
}

function validateAppointment() {
  for (const input of appointment.querySelectorAll('input, textarea')) {
    input.removeAttribute('aria-invalid');
    const value = input.value.trim();
    let error;
    if (input.type === 'checkbox' && !input.checked) error = messages.consent;
    else if (input.required && !value) error = messages.required;
    else if (input.type === 'email' && (!input.validity.valid || !/^[a-z0-9.!#$%&'*+/=?^_{}|~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(value))) error = messages.email;
    else if (input.name === 'phone' && value && (!/^[+\d(). /-]+$/.test(value) || value.replace(/\D/g, '').length < 6)) error = messages.phone;
    if (error) {
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      input.setCustomValidity(error);
      input.reportValidity();
      input.setCustomValidity('');
      return false;
    }
  }
  return true;
}

function loadCaptcha(key, enterprise) {
  if (!captchaLoader) {
    const script = document.createElement('script');
    captchaLoader = new Promise((resolve, reject) => {
      const client = enterprise ? 'enterprise.js' : 'api.js';
      script.src = 'https://www.google.com/recaptcha/' + client + '?render=' + encodeURIComponent(key) + '&hl=' + locale;
      script.addEventListener('load', () => {
        const api = enterprise ? window.grecaptcha?.enterprise : window.grecaptcha;
        if (!api?.ready) return reject(new Error('captcha'));
        api.ready(() => resolve(api));
      });
      script.addEventListener('error', reject);
      document.head.append(script);
    }).catch(error => {
      script.remove();
      captchaLoader = null;
      throw error;
    });
  }
  return captchaLoader;
}

async function verifyRequest(key, enterprise) {
  let timeout;
  const deadline = new Promise((_, reject) => {
    timeout = setTimeout(() => reject(new Error('timeout')), 15000);
  });
  try {
    return await Promise.race([
      loadCaptcha(key, enterprise).then(api => api.execute(key, { action: 'appointment_submit' })),
      deadline
    ]);
  } finally {
    clearTimeout(timeout);
  }
}

function openConsultation() {
  if (fields.hidden) {
    fields.hidden = false;
    showStatus('');
  }
  if (preview) showPreview();
  consultation.showModal();
  consultation.scrollTop = 0;
}

for (const link of document.querySelectorAll('[data-consultation]')) {
  link.addEventListener('click', event => {
    if (!consultation.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (nav.contains(link)) menu.focus({ preventScroll: true });
    setMenu(false);
    openConsultation();
  });
}
consultation.querySelector('.close-form').addEventListener('click', () => consultation.close());
consultation.addEventListener('click', event => {
  if (event.target !== consultation) return;
  const box = consultation.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) {
    consultation.close();
  }
});
appointment.addEventListener('input', event => {
  event.target.removeAttribute('aria-invalid');
  showStatus(preview ? messages.preview : '');
});

appointment.addEventListener('submit', async event => {
  event.preventDefault();
  if (sending || !validateAppointment()) return;
  if (preview) {
    showStatus(messages.checked);
    formStatus.scrollIntoView({ block: 'nearest' });
    return;
  }

  const data = new FormData(appointment);
  const payload = { locale, formType: 'appointment', privacy: data.has('privacy'), kvkk: data.has('kvkk') };
  for (const name of ['firstName', 'lastName', 'email', 'phone', 'notes']) {
    payload[name] = data.get(name).trim();
  }
  sending = true;
  fields.disabled = true;
  submitLabel.textContent = messages.sending;
  showStatus('');
  let failure = messages.unavailable;
  try {
    const config = await fetch(endpoint, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
    if (!config.ok) throw new Error('configuration');
    const { siteKey, enterprise } = await config.json();
    if (!siteKey) throw new Error('configuration');
    failure = messages.verification;
    payload.recaptchaToken = await verifyRequest(siteKey, enterprise);
    if (!payload.recaptchaToken) throw new Error('verification');
    failure = messages.uncertain;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(30000)
    });
    const result = await response.json();
    if (!response.ok || result.ok !== true) {
      if (result.code === 'verification') failure = messages.verification;
      if (result.code === 'unavailable') failure = messages.unavailable;
      throw new Error('submission');
    }
    appointment.reset();
    fields.hidden = true;
    showStatus(messages.sent, 'sent');
    if (consultation.open) consultation.querySelector('.close-form').focus();
  } catch {
    showStatus(failure, 'error');
  } finally {
    fields.disabled = false;
    submitLabel.textContent = preview ? messages.check : sendLabel;
    sending = false;
    if (consultation.open) formStatus.scrollIntoView({ block: 'nearest' });
  }
});

function openLinkedConsultation() {
  if (location.hash !== '#consultation' || !consultation.showModal) return;
  openConsultation();
  history.replaceState(history.state, '', location.href.split('#')[0]);
  syncLanguageLinks();
}
window.addEventListener('hashchange', openLinkedConsultation);
openLinkedConsultation();
