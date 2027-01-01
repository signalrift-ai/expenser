# Expenser

A mobile expense tracker and budget manager. It runs in the phone's browser and installs to the home screen like a normal app. It works offline, and all data stays on the device.

## What it does

**Expenses**
- A new expense asks for five things, in order: amount, category, what it was for (optional), paid with (optional) and date. Category and Paid with are drop-down lists, and you can create a new one from inside the list.
- To add an **Expected** amount, a due date, a receivable, a payable or a note, save the expense, tap it to open it, then open **More options**.
- The **Sheet view** on the Expenses tab shows the month as columns: Item · Expected · Actual · Diff, with totals.
- **Reusable titles**: save titles such as "Petrol" or "Electricity Bill" with a default category, payment method and expected amount. Tapping one under Quick add on Home fills the form in for you.
- **Categories**: Fuel, Grocery, Eat Outs Friends, Eat Outs Family, Clothing, School Fees, Mobile Bills, Utility Bills and Other. You can add your own, each with an icon, a colour and a budget.
- **Paid with**: Debit Card, Credit Card, Cash and Direct Bank Account. You can add others such as JazzCash, Easypaisa or Cheque.
- **Due dates**: add a bill from More → Due dates, or set a due date on a saved expense. Unpaid ones show on Home and under More → Due dates (Overdue, Next 7 days, Later), each with a one-tap "Mark paid".
- **Receivables**: when you pay for something someone owes you back, open the saved expense, tap **More options** and pick **Receivable**. Write who owes you, then tick **Received** when the money comes back.
- **Payables**: when someone pays for you, or you buy on credit, pick **Payable** in the same place and write who you owe. Tick **Paid back** once you have paid them.
- **Loans**: money you lent or borrowed with no purchase behind it. Add one from More → Receivables (**Add money you lent**) or More → Payables (**Add money you borrowed**). Loans never count as spending. Record repayments as they come, in parts if needed; a loan closes once it is fully repaid.
- More → Receivables and More → Payables group open items and loans by person, with a "Mark all" button. Home shows both totals under **To do**.
- **CSV export** (a month, or everything) lists expenses first, then loans under their own heading with what has been repaid.

**Barakah in Rizq**
- More → Barakah in Rizq: ten points on blessing in your provision. Tap a point to open it, tap again to close it.

**Suggestions box**
- More → Suggestions box: people say what is working well, what is not, what features they want and what to improve. The message opens ready to send in WhatsApp or email to Wonder Works (set in `js/suggest.js`).

**Insights**
- **Monthly**: totals and percentages by category on a donut chart, with budget progress, expected vs actual for each category, a payment-method breakdown and a six-month trend.
- **Date range**: pick any From and To dates and any categories, for example *Grocery from 2nd Nov 2025 to 8th Aug 2026*. You see the amount, its share of all spending in that period, the number of entries, the average per month and per day, a month-by-month chart, the top items and how you paid.

**Budget manager**
- A monthly budget, either for every month or for one month only. Home shows how much is left and a safe amount to spend per day.
- A budget for each category, with warnings when you go over.
- Income per month, with the amount saved or overspent.
- **Plan a month** from your saved titles, or **copy last month** as expected amounts.
- **Savings goals** with progress rings and the amount to save per month to reach each goal.

**Data**
- **Daily backup reminder**: a popup the first time the app is opened each day, with a **Back up now** button. It is skipped if there is nothing to back up yet or a backup was already made that day. More → Back up data shows the date of the last backup.
- Back up to a `.json` file and restore from it. Export to CSV for Excel or Google Sheets.
- Light and dark mode. The currency is configurable (Rs by default).

## Run it on your computer

```bash
cd "Expenser"
python3 -m http.server 5178
```

Then open http://localhost:5178

## Install it on your phone

The app needs to be served over **https** before a phone can install it. The easiest way is GitHub Pages, which is how IM-PROVE is hosted:

1. Create a repository, for example `expenser`, and upload everything in this folder.
2. In the repository, go to **Settings → Pages**, set the source to **Deploy from a branch**, choose `main` and `/ (root)`, then save.
3. Open `https://YOUR-USERNAME.github.io/expenser/` on your phone.
   - **iPhone (Safari)**: tap Share, then **Add to Home Screen**.
   - **Android (Chrome)**: tap ⋮, then **Install app**.

Netlify Drop or Vercel also work: drag this folder onto either and open the URL they give you.

> Your data lives on the phone, in that browser's storage. Use **More → Back up data** now and then, and restore the file if you change phones.

## Updating

When you change any file, bump the version in three places so installed copies pick it up: `VERSION` in `sw.js` (for example `expenser-v1.2.1`), `APP_VERSION` in `js/core.js`, and the `?v=` on every script and stylesheet link in `index.html`. The `?v=` gives each release new file addresses, so a phone can't mix old cached scripts with new ones.

## Files

```
index.html              App shell
styles.css              Design system and components
app.js                  Router, actions, start-up
js/icons.js             Icon set
js/core.js              Data model, storage, calculations, sample data
js/ui.js                Bottom sheets, toasts, charts, shared components
js/screens.js           Home, Expenses, Insights
js/pages.js             More, Budget, Receivables, Payables, Due dates, Goals, lists
js/forms.js             Expense form and all editors
js/promo.js             Wonder Works sponsor messages
js/barakah.js           Barakah in Rizq page
js/suggest.js           Suggestions box
js/backup.js            Backups and the daily reminder
sw.js                   Offline support
manifest.webmanifest    Install settings
icons/                  App icons (SVG + PNG)
brand/                  Logo files and the brand sheet (open brand/index.html)
```
