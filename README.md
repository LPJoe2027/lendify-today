# lendify.today

Static lander + Cloudflare Pages Function that posts leads to Lead Prosper (campaign 37946).
Same fields, flow and Lead Prosper values as the Sea of Loans form.

- `public/` — site (home, `/apply` 25-step form, thank-you, privacy, terms)
- `functions/api/lead.js` — validates, maps to Lead Prosper fields, posts to `https://api.leadprosper.io/direct_post`

## Cloudflare Pages settings
- Framework preset: None · Build command: (blank) · Build output directory: `public`
- Environment variables: `LP_CAMPAIGN_ID=37946`, `LP_SUPPLIER_ID=<Lendify Today supplier id>`, `LP_KEY=<supplier key>` (secret), `LP_TEST=1` while testing (delete to go live)

## Tracking
Everflow landing URL: `https://lendify.today/apply?click_id={transaction_id}&aff_id={affiliate_id}&sub1={sub1}&sub2={sub2}&sub3={sub3}`
`click_id` is sent to Lead Prosper as `click_id`, which the existing campaign trigger posts back to Everflow on a sale.
