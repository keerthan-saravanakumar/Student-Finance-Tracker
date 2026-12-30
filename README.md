# Student Finance Tracker

[**Open the live app ↗**](https://student-finance-tracker-project.vercel.app/)

Track allowances, part-time earnings and everyday expenses in Indian rupees. The tracker calculates your balance as you add transactions and keeps the ledger in your browser.

![Student Finance Tracker showing ₹9,500 in income, ₹2,735.50 in expenses and a ₹6,764.50 balance](docs/tracker.png)

*The screenshot uses sample transactions. Your first visit starts with an empty ledger.*

## Using the tracker

1. Choose **Income** or **Expense**, enter the amount and category, and select a date.
2. Select **Add transaction**. The newest entry appears first and the balance updates immediately.
3. Use **All**, **Income** or **Expenses** to narrow the list. The summary always covers the entire ledger.
4. Select **×** to delete a transaction. **Undo** restores the last deletion until you change the ledger again or reload.

The green and orange segments show how much of the total money recorded came in and went out. For example, ₹1,000 of income and ₹500 of expenses leave a ₹500 balance, with income taking up two thirds of the bar.

## How it works

The app uses semantic HTML, responsive CSS and vanilla JavaScript. It runs as a static site on Vercel with no build step or external packages.

| Area | Implementation |
| --- | --- |
| Currency | Converts amounts to integer paise before adding them and formats totals with `Intl.NumberFormat`. |
| Validation | Requires a positive amount with up to two decimal places, a nonblank category and a valid date. |
| Rendering | Inserts categories as plain text with `textContent` and uses one delegated click handler for row deletion. |
| Persistence | Stores entries under the `fin` key in `localStorage`. Checks for changes from other tabs before writing and blocks overwrites if saved data is unreadable. |
| Accessibility | Provides labelled controls, keyboard focus indicators and live announcements for balance changes and transaction actions. |

### Where your data lives

Transactions stay in the browser profile and site where you entered them. The live site and a local copy have separate ledgers. Anyone using the same browser profile can access the entries, and clearing site data removes them.

## Run locally

```sh
git clone https://github.com/keerthan-saravanakumar/Student-Finance-Tracker-Project.git
cd Student-Finance-Tracker-Project
```

Open [index.html](index.html) from the cloned folder in a modern browser. To use a local web server with Python 3, run `python -m http.server 8000 --bind 127.0.0.1` and visit [localhost:8000](http://localhost:8000/).

## Quick verification

Start with an empty ledger in a fresh browser profile.

| Action | Expected result |
| --- | --- |
| Add ₹100.10 of income and ₹0.20 of expenses | The balance is ₹99.90. |
| Filter by **Expenses** | Only the expense appears. The balance stays at ₹99.90. |
| Delete the expense, then select **Undo** | The balance rises to ₹100.10 and returns to ₹99.90. |
| Reload the page | Both entries and the ₹99.90 balance remain. |
| Try a negative amount, three decimal places or a blank category | The form rejects the entry and preserves the ledger. |
