# From Signup to First Payment

Independent work sample by Mehmet Emin Mayda, built with Codex. All people, campaign costs and results in the study are fictional. EukaPay has no affiliation with this example.

Open [index.html](index.html) in a browser with JavaScript enabled. The entire study works offline. Only the optional documentation links need internet access. No backend, tracking, account, real funds or email delivery is involved.

## A one-minute walkthrough

1. Select **Compare signup costs**. At $2,400 per channel, paid social brought in 240 merchants and creator referrals brought in 120.
2. Select **Link created**. Both groups reached 72 merchants. Select **First payment**. By day 14 only 24 of the social group received a payment, compared with 48 of the creator group.
3. Choose **30 days**. The gap falls from 24 merchants to six. Payment timing could affect the decision. Neither channel’s profitability is known.
4. Return to **14 days** and choose **Match creators at 32**. In the social group, 16 paid merchants are outside the email audience. Matching the creator total of 48 requires 32 of the 80 eligible merchants to receive a payment, up from eight. The slider replaces the outcomes of the whole eligible group. It assumes no change to spend or other merchants.
5. Read **Campaign brief** for the proposed second creator placement, newsletter and measurement plan. Open **Preview the email** and **Test plan** for the separate onboarding pilot. No marketing experiment has run.

## How to audit the numbers

**View numbers** shows the selected window and exports one CSV row per merchant. Hours start at signup. A blank means the event was absent by the cutoff. Count nonblank values for each source to reproduce the chart. Divide each $2,400 spend by unique merchants at that stage. Visitor totals of 4,000 and 1,000 are separate fictional campaign inputs. Everyone receives the full 7, 14 or 30 days of observation.

The example follows merchants using payment links. It counts each merchant once when a live invoice reaches Paid and the balance has been credited. Duplicate notifications, subsequent invoices, test events and unresolved states cannot add activations. Bank settlement can occur later. The underlying product references are EukaPay’s [payment link guide](https://support.eukapay.com/use-payment-links), [merchant terms](https://eukapay.com/legal/terms) and [webhooks](https://docs.eukapay.com/docs/webhooks). The data model is illustrative.

## Maintenance

Use a recent Node.js version with the built-in test runner. No packages are required. Edit `template.html`, `style.css`, `model.js` or `app.js`, then run

```sh
node build.cjs
node build.cjs --check
node --test test.cjs
```

The model generates 360 deterministic merchant histories. Tests cover credit timing, event ordering, duplicate events, permission and support exclusions, all 243 slider scenarios, CSV reconciliation and offline use. The embedded DM Sans font includes its [SIL Open Font License](fonts/dmsans.txt).
