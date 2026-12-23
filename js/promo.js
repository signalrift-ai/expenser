/* Expenser — sponsor messages from Wonder Works Systems
   1. Launch: a sheet with a quick summary of services, each time the app is opened.
   2. Savings goals: after a goal is created, edited or topped up (once per app open). */
'use strict';

const PROMO = {
  site: 'https://wonderworks.systems/',
  // Shown again when the app comes back after being in the background this long.
  relaunchAfterMs: 30 * 60 * 1000,
  services: [
    { icon: 'globe', name: 'Websites & Web Apps', color: '#6A5CFF' },
    { icon: 'sparkles', name: 'AI Tools & SaaS', color: '#D946EF' },
    { icon: 'users', name: 'CRM & Business Systems', color: '#0891B2' },
    { icon: 'bot', name: 'AI Automation & Agents', color: '#12C08E' },
  ],
};
const promoState = { launchShown: false, goalShown: false, hiddenAt: 0 };

// utm tags let Wonder Works' analytics show which clicks came from Expenser.
const promoLink = (campaign) => `${PROMO.site}?utm_source=expenser&utm_medium=app&utm_campaign=${campaign}`;

const promoWordmark = () => `<img class="ww-logo" src="img/wonderworks-logo.png" alt="Wonder Works Systems" width="600" height="159">`;

function openPromoSheet({ label, body, cta, campaign, later }) {
  $('#toasts').innerHTML = ''; // a leftover toast would sit on top of the button
  return openSheet({
    title: 'Sponsored',
    cls: 'promo',
    body,
    foot: `<a class="btn primary block" href="${promoLink(campaign)}" target="_blank" rel="noopener" data-promo-go>${esc(cta)}${ic('external', 18, 2.4)}</a>
      <button type="button" class="promo-later" data-close>${esc(later)}</button>`,
    onMount(s) {
      $('.sheet', s.el).setAttribute('aria-label', label);
      $('[data-promo-go]', s.el).addEventListener('click', () => setTimeout(s.close, 250));
    },
  });
}

/* ---------- 1. on launch ---------- */
function showLaunchPromo() {
  promoState.launchShown = true;
  const tiles = PROMO.services.map((x) => `
    <div class="promo-svc">${bubble(x.icon, x.color, 'sm', 18)}<b>${esc(x.name)}</b></div>`).join('');
  openPromoSheet({
    label: 'Sponsored: Wonder Works Systems',
    campaign: 'launch',
    cta: 'Visit wonderworks.systems',
    later: 'Not now',
    body: `
      <div class="promo-hero">
        ${promoWordmark()}
        <h3>Systems that work wonders.</h3>
        <p>A small studio building the websites, AI tools, CRMs and automations that businesses actually run on. Designed with care, built end to end.</p>
      </div>
      <div class="promo-services">${tiles}</div>
      <p class="promo-note">You talk to the person who builds it. No hand-offs, no account managers.</p>`,
  });
}

/* ---------- 2. after writing in savings goals ---------- */
function showGoalPromo() {
  const point = (t) => `<li><span class="promo-tick">${ic('check', 14, 3)}</span><span>${t}</span></li>`;
  openPromoSheet({
    label: 'Sponsored: grow your savings with Wonder Works',
    campaign: 'savings_goal',
    cta: 'Get my website',
    later: 'Maybe later',
    body: `
      <div class="promo-hero grow">
        ${promoWordmark()}
        <svg class="promo-art" viewBox="0 0 220 92" aria-hidden="true">
          <defs><linearGradient id="wwBar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8C80FF"/><stop offset="1" stop-color="#4433E0"/></linearGradient>
          <linearGradient id="wwCoin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6BFFD8"/><stop offset="1" stop-color="#12C08E"/></linearGradient></defs>
          <rect x="6" y="62" width="30" height="28" rx="7" fill="url(#wwBar)" opacity=".55"/>
          <rect x="46" y="48" width="30" height="42" rx="7" fill="url(#wwBar)" opacity=".7"/>
          <rect x="86" y="32" width="30" height="58" rx="7" fill="url(#wwBar)" opacity=".85"/>
          <rect x="126" y="14" width="30" height="76" rx="7" fill="url(#wwBar)"/>
          <path d="M16 52 61 38l40-16 40-14" fill="none" stroke="#6BFFD8" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="190" cy="34" r="22" fill="url(#wwCoin)"/>
          <circle cx="190" cy="34" r="15" fill="none" stroke="#0D0B1F" stroke-opacity=".22" stroke-width="2.5"/>
          <path d="M190 25v18M184 30l6-6 6 6" fill="none" stroke="#0D0B1F" stroke-opacity=".7" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <h3>Would you like to grow your savings?</h3>
        <p>Do what you've always wanted to do. Get your website from Wonder Works, and let us help you promote it and make you money.</p>
      </div>
      <ul class="promo-points">
        ${point('Your website, designed and built end to end')}
        ${point('We help you promote it and get found')}
        ${point('Turn visitors into customers and income')}
      </ul>`,
  });
}

// Waits for open sheets (the goal form, a confirm) to finish closing before showing.
function showPromoWhenClear(fn, delay = 1300, tries = 8) {
  setTimeout(() => {
    if (!S.onboarded) return;
    if (sheetStack.length) { if (tries > 0) showPromoWhenClear(fn, 700, tries - 1); return; }
    fn();
  }, delay);
}

function promoOnLaunch() {
  let skip = false;
  try { skip = sessionStorage.getItem('expenser.skipLaunchPromo') === '1'; sessionStorage.removeItem('expenser.skipLaunchPromo'); } catch (_) {}
  if (S.onboarded && !skip) showPromoWhenClear(showLaunchPromo, 700, 0);
}

function promoAfterGoal() {
  if (promoState.goalShown) return;
  promoState.goalShown = true;
  showPromoWhenClear(showGoalPromo);
}

// An installed app on a phone often resumes instead of reloading; a long break counts as a new launch.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { promoState.hiddenAt = Date.now(); return; }
  if (promoState.hiddenAt && Date.now() - promoState.hiddenAt >= PROMO.relaunchAfterMs) {
    promoState.hiddenAt = 0;
    promoState.goalShown = false;
    launchSheets();
  } else launchSheets({ promo: false }); // a short break can still cross midnight
});
