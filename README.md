# lendify.today

Static lander + DigitalOcean Function that posts leads to Lead Prosper (campaign 37946).
Same fields, flow and Lead Prosper values as the Sea of Loans form.

- `public/` — site (home, `/apply` 25-step form, thank-you, privacy, terms). Free App Platform static site.
- `do-functions/packages/lead/submit/index.js` — Function served at `/api/lead/submit`: validates, maps to Lead Prosper fields, posts to `https://api.leadprosper.io/direct_post`.
- `.do/app.yaml` — App Platform spec (static site at `/`, functions at `/api`).

## Function env vars
`LP_CAMPAIGN_ID=37946`, `LP_SUPPLIER_ID=143952`, `LP_KEY=<supplier key>` (Secret), `LP_TEST=1` while testing (set to 0 to go live).

## Tracking
Everflow landing URL: `https://lendify.today/apply?click_id={transaction_id}&aff_id={affiliate_id}&sub1={sub1}&sub2={sub2}&sub3={sub3}`
`click_id` goes to Lead Prosper as `click_id`, which the campaign trigger posts back to Everflow on a sale.
