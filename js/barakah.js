/* Expenser — Barakah in Rizq: ten points, each opening on tap and closing on a second tap */
'use strict';

// Block kinds: quote (with optional lead and source), dua (Arabic, transliteration, meaning), p, list.
const BARAKAH = {
  intro: `Rizq (provision) is not only money. It also includes health, family, peace, opportunities, knowledge, protection and wealth.`,
  items: [
    { title: `Taqwa`, sub: `consciousness of Allah`, blocks: [
      { quote: `And whoever fears Allah, He will make for him a way out, and will provide for him from where he does not expect.`, src: `Surah At-Talaq 65:2–3` },
      { list: [`Avoid haram earnings.`, `Be honest in business.`, `Fulfil your responsibilities.`, `Make decisions that please Allah, even when they're difficult.`] },
    ] },
    { title: `Istighfar`, sub: `seeking forgiveness`, blocks: [
      { quote: `Ask forgiveness of your Lord. Indeed, He is ever a Perpetual Forgiver. He will send rain upon you in abundance, and give you increase in wealth and children…`, src: `Surah Nuh 71:10–12` },
      { lead: `Make a habit of saying:`, dua: { ar: `أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ`, tr: `Astaghfirullaha wa atubu ilayh`, en: `I seek forgiveness from Allah and repent to Him.` } },
    ] },
    { title: `Shukr`, sub: `gratitude`, blocks: [
      { quote: `If you are grateful, I will surely increase you.`, src: `Surah Ibrahim 14:7` },
      { list: [`Appreciate what you already have.`, `Don't keep comparing your life with other people's.`, `Thank Allah for blessings big and small.`] },
    ] },
    { title: `Sadaqah`, sub: `charity`, blocks: [
      { quote: `And whatever you spend of anything, He will replace it, and He is the best of providers.`, src: `Surah Saba 34:39` },
      { lead: `The Prophet ﷺ said:`, quote: `Charity does not decrease wealth.`, src: `Sahih Muslim 2588` },
      { p: `Give what you can. Even a small amount counts.` },
    ] },
    { title: `Tawakkul`, sub: `trusting Allah while you make the effort`, blocks: [
      { quote: `If you were to rely upon Allah with true reliance, He would provide for you as He provides for the birds. They go out hungry in the morning and return full in the evening.`, src: `Jami' at-Tirmidhi 2344 (Hasan Sahih)` },
      { p: `The birds still leave their nests to look for food. Tawakkul means trusting Allah and also doing your part.` },
    ] },
    { title: `Keeping family ties`, sub: `Silat-ur-Rahim`, blocks: [
      { quote: `Whoever wishes that his provision be increased and his lifespan extended, let him maintain family ties.`, src: `Sahih al-Bukhari 5986; Sahih Muslim 2557` },
      { list: [`Stay close to your parents.`, `Help relatives when you can.`, `Avoid family disputes that don't need to happen.`, `Don't cut ties out of anger or pride.`] },
    ] },
    { title: `Honesty and integrity in business`, blocks: [
      { quote: `If both parties speak the truth and make everything clear, they will be blessed in their transaction. But if they conceal and lie, the blessing of their transaction will be erased.`, src: `Sahih al-Bukhari 2079; Sahih Muslim 1532` },
      { list: [`Never deceive customers, and don't hide defects.`, `Be open about product quality.`, `Honour your agreements.`, `Pay employees and suppliers what they're owed.`] },
      { p: `Barakah in a business matters more than turnover alone.` },
    ] },
    { title: `Establishing Salah`, blocks: [
      { quote: `And enjoin prayer upon your family and be steadfast therein. We ask you not for provision; We provide for you.`, src: `Surah Taha 20:132` },
      { list: [`Guard your five daily prayers.`, `Never give up Salah for business.`, `Make time for dua after prayer.`] },
    ] },
    { title: `Starting work early`, blocks: [
      { lead: `The Prophet ﷺ prayed:`, dua: { ar: `اللَّهُمَّ بَارِكْ لِأُمَّتِي فِي بُكُورِهَا`, tr: `Allahumma barik li-ummati fi bukuuriha`, en: `O Allah, bless my Ummah in its early mornings.` }, src: `Jami' at-Tirmidhi 1212 (Hasan); Sunan Abi Dawud 2606` },
      { p: `The narrator, Sakhr al-Ghamidi, was a trader. He always sent out his caravans early in the day, and his wealth grew a great deal.` },
      { list: [`Start your day early, and begin work with Bismillah.`, `Use the morning hours, the most productive part of the day, well.`] },
    ] },
    { title: `Spending on your family`, blocks: [
      { quote: `When a Muslim spends something on his family, seeking reward for it from Allah, it is counted as charity for him.`, src: `Sahih al-Bukhari 5351; Sahih Muslim 1002` },
      { p: `Providing for your wife, children and dependants is not just a financial burden. Done with the right intention, it is an act of worship.` },
    ] },
  ],
};

// Which points are open, so a re-render while reading keeps them open.
const barakahOpen = new Set();
document.addEventListener('toggle', (ev) => {
  const d = ev.target;
  if (!(d instanceof HTMLDetailsElement) || d.dataset.acc == null) return;
  if (d.open) barakahOpen.add(d.dataset.acc); else barakahOpen.delete(d.dataset.acc);
}, true);

function barakahBlock(b) {
  const lead = b.lead ? `<div class="bk-lead">${esc(b.lead)}</div>` : '';
  const src = b.src ? `<figcaption>${esc(b.src)}</figcaption>` : '';
  if (b.dua) return `<figure class="bk-dua">${lead}
      <p class="ar" lang="ar" dir="rtl">${esc(b.dua.ar)}</p>
      <p class="tr">${esc(b.dua.tr)}</p>
      <p class="en">“${esc(b.dua.en)}”</p>${src}</figure>`;
  if (b.quote) return `<figure class="bk-quote">${lead}<blockquote>“${esc(b.quote)}”</blockquote>${src}</figure>`;
  if (b.list) return `<ul class="bk-list">${b.list.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`;
  return `<p class="bk-p">${esc(b.p)}</p>`;
}

function renderBarakah() {
  return `<div class="screen">
    ${subbar('Barakah in Rizq')}
    <section class="card bk-intro">
      ${bubble('sparkles', '#0D9488', 'sm', 18)}
      <p>${esc(BARAKAH.intro)}</p>
    </section>
    <div class="bk-items mt-16">
      ${BARAKAH.items.map((it, i) => `
      <details class="bk-item" data-acc="${i}" ${barakahOpen.has(String(i)) ? 'open' : ''}>
        <summary>
          <span class="bk-n num">${i + 1}</span>
          <span class="bk-t"><span class="t">${esc(it.title)}</span>${it.sub ? `<span class="s">${esc(it.sub)}</span>` : ''}</span>
          <span class="bk-chev" aria-hidden="true">${ic('down', 18, 2.4)}</span>
        </summary>
        <div class="bk-body">${it.blocks.map(barakahBlock).join('')}</div>
      </details>`).join('')}
    </div>
  </div>`;
}
