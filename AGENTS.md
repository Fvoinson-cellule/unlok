<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->
- Coaching prices are computed only in src/lib/pricing.ts (shared by browser and checkout server function) so displayed and charged amounts never diverge.
- Book checkout and download UI lives in a shared component with a configurable return path so funnels reuse the existing payment behavior.
- Video excerpt leads use a shared Zod schema and store explicit consent with its server timestamp in customers.detail because the existing lead tables have no consent columns.
- Video excerpt entry forms share ExtraitVideoForm and book-scoped access helpers so Coach and standalone funnels validate, save and unlock identically, including when browser storage is unavailable.
- Optional fields on ExtraitVideoConfig (pdfUrl, formLabel, consentSubject) keep the shared video funnel identical when absent, so funnels without a PDF retain their existing behavior.
- Excerpt emails use book-scoped session storage with an in-memory fallback and hydrate checkout without overwriting user edits; automatic PDF downloads consume a one-shot successful-unlock signal persisted across navigation and use blobs to keep the page open.
- Excerpt funnels prioritize their configured PDF above the supplementary video; manual downloads use same-origin asset links to retain click activation.
- Purchased PDFs auto-download through the shared BookDownload only after successful payment verification, once per checkout session, using blobs to keep the confirmation page open and retaining manual links for browser restrictions.
- Canonical URLs live on leaf routes through src/lib/seo.ts; product structured data uses the shared pricing function so indexed and charged prices agree.
- The sitemap derives public paths from route staticData.sitemap decisions; private subtrees, redirects, noindex funnels and payment pages stay excluded, and lastmod is omitted without authoritative content dates.
- Shared book testimonials retain their actual product topic label on excerpt funnels, so a review for one book is never presented as a review for the other.
- Grouped book follow-ups derive recipients and record IDs from the existing due list, deduplicate emails in Bcc, and reuse the existing mark function only after explicit send confirmation; this keeps eligibility and manual delivery behavior consistent without new server permissions.
- Standalone book sales pages share book-sales-ui for consent, PDF unlock, checkout and live price refresh; scoped sales styles preserve existing routes.
- Sales discount references use bookPriceCents at the offer end date and the shared live clock so crossed prices and promotion labels disappear with the discount.
- All book sales and excerpt pages use useBookClock for live offer refresh and bookPriceCents for displayed prices, preventing stale prices across sibling funnels.
- All checkout session creators use checkoutPaymentMethods for the same card and wallet policy, avoiding secondary methods on sibling flows.
- Post Black Friday follow-ups use email-level exclusive segments in bf-follow-up, recheck eligibility before bulk marking followed_up_bf_at, and leave J+2 unchanged; this prevents duplicate recipients and stale purchase targeting.
- Post Black Friday automated follow-ups send individual multipart HTML+text emails with HTTPS CDN visuals through the Gmail connector gateway and mark followed_up_bf_at only for succeeded recipients, keeping manual Gmail composition and downloads as fallback.
- Admin yesterday statistics use admin-stats and the shared Paris calendar day helper, deduplicating normalized emails to match the existing contact counter.
- Book promo codes are decided only by checkBookPromo in pricing.ts with a server-supplied time; the browser displays the server result and bookCheckoutParams refuses checkout for a rejected code, so displayed and charged prices match and the browser clock never sets a price.
- Promo eligibility and product-specific price caps stay in checkBookPromo; shared checkout exposes the field for eligible products with product-scoped input IDs, so sibling funnels use the same server decision without duplicate labels.
- A validated promo code travels in Stripe session metadata and the payment webhook appends it to customers.detail, because the sales table has no dedicated column and existing readers match detail by substring.
- Admin dashboard aggregates first normalized-email inscriptions separately from all positive-amount sales, using Paris calendar days; filters and navigation live in URL search parameters so viewing never deletes event history or claims purchase attribution.
- Each promo code is one entry in the BOOK_PROMOS table read by checkBookPromo (window with exclusive end, accepted products with their price, refusal messages); adding a code never touches the decision logic, so earlier codes keep their exact behavior.
- A dated permanent price change lives in pricing.ts as a cutoff read by bookPriceCents; pages, structured data, checkout and follow-up emails resolve the price from the current date, and BOOK_PACK.formerPrice stays as the reference for past offers, so nothing shows the old price after the cutoff.
- Follow-up templates and visuals are read through bfTemplate and bfVisuals with a date, never from the raw tables, because the price text and the price image depend on the sending date.
