/* Expenser — Suggestions box: what works, what doesn't, and what people would like to see */
'use strict';

const SUGGEST = {
  // Wonder Works contact details, as listed on wonderworks.systems/contact
  whatsapp: '923130001375',
  email: 'hello@wonderworks.systems',
  channels: ['whatsapp', 'email'], // the first one is the main button
  questions: [
    { id: 'good', label: "What's working well?", icon: 'heart', color: 'var(--mint)', ph: 'Something you like about Expenser' },
    { id: 'bad', label: "What's not working well?", icon: 'alert', color: '#E5484D', ph: 'Anything confusing, slow or broken' },
    { id: 'feature', label: 'What features would you like added?', icon: 'sparkles', color: 'var(--brand)', ph: 'Something Expenser should do' },
    { id: 'improve', label: 'What would you like to see improved?', icon: 'trendUp', color: '#F97316', ph: 'Something that could be better' },
  ],
};
const CHANNEL = {
  whatsapp: { name: 'WhatsApp', icon: 'message', thanks: 'Thank you! Tap send in WhatsApp to finish.' },
  email: { name: 'Email', icon: 'mail', thanks: 'Thank you! Tap send in your email app to finish.' },
};

// Kept while the app is open, so closing the sheet by mistake loses nothing.
const suggestDraft = { good: '', bad: '', feature: '', improve: '', name: '' };

function suggestMessage() {
  const answers = SUGGEST.questions.filter((q) => suggestDraft[q.id].trim()).map((q) => `${q.label}\n${suggestDraft[q.id].trim()}`);
  if (!answers.length) return '';
  const name = suggestDraft.name.trim();
  return [`Expenser suggestions (v${APP_VERSION})`, ...answers, name ? `From: ${name}` : ''].filter(Boolean).join('\n\n');
}
function suggestLink(via, msg) {
  return via === 'whatsapp'
    ? `https://wa.me/${SUGGEST.whatsapp}?text=${encodeURIComponent(msg)}`
    : `mailto:${SUGGEST.email}?subject=${encodeURIComponent('Expenser suggestions')}&body=${encodeURIComponent(msg)}`;
}

function openSuggestions() {
  const body = `
    <p class="hint" style="margin:0 2px 16px">Tell us what you think. Answer any of these, as much or as little as you like.</p>
    ${SUGGEST.questions.map((q) => `
    <div class="field">
      <label class="lbl sg-lbl" for="sg-${q.id}">${bubble(q.icon, q.color, 'xs', 14)}${esc(q.label)}</label>
      <textarea class="input" id="sg-${q.id}" name="${q.id}" rows="3" maxlength="1000" placeholder="${esc(q.ph)}">${esc(suggestDraft[q.id])}</textarea>
    </div>`).join('')}
    <label class="field"><span class="lbl">Your name <span class="opt">optional</span></span><input class="input" name="name" value="${esc(suggestDraft.name)}" maxlength="60" autocomplete="name" placeholder="So we know who to thank"></label>
    <div class="sg-err" data-sg-err role="alert"></div>`;
  const button = (via, i) => `<a class="btn ${i === 0 ? 'primary' : 'secondary'} block" data-send="${via}" href="#" ${via === 'whatsapp' ? 'target="_blank" rel="noopener"' : ''}>${ic(CHANNEL[via].icon, 18, 2.4)}${SUGGEST.channels.length > 1 ? CHANNEL[via].name : `Send by ${CHANNEL[via].name.toLowerCase()}`}</a>`;
  const foot = SUGGEST.channels.length > 1
    ? `<div class="sg-send">Send with</div><div class="btn-row">${SUGGEST.channels.map(button).join('')}</div>`
    : button(SUGGEST.channels[0], 0);

  openSheet({
    title: 'Suggestions box', body, foot, full: true,
    onMount(sheet) {
      const root = sheet.el;
      const err = $('[data-sg-err]', root);
      const sends = $$('[data-send]', root);
      // Links carry the message, so the tap itself opens WhatsApp or the email app.
      const refresh = () => { const msg = suggestMessage(); sends.forEach((a) => { a.href = msg ? suggestLink(a.dataset.send, msg) : '#'; }); };
      refresh();
      root.addEventListener('input', (ev) => {
        const name = ev.target.name;
        if (name in suggestDraft) { suggestDraft[name] = ev.target.value; err.textContent = ''; refresh(); }
      });
      sends.forEach((a) => a.addEventListener('click', (ev) => {
        if (!suggestMessage()) {
          ev.preventDefault();
          err.textContent = 'Write at least one answer first.';
          $('textarea', root).focus();
          return;
        }
        const via = a.dataset.send;
        setTimeout(() => {
          Object.keys(suggestDraft).forEach((k) => { suggestDraft[k] = ''; });
          sheet.close();
          toast(CHANNEL[via].thanks, { icon: 'heart' });
        }, 300);
      }));
    },
  });
}
