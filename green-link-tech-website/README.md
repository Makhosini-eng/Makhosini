# GREEN LINK TECH Website

Responsive single-page company marketing website built with plain HTML, CSS and JavaScript. No framework or paid build tools required.

## Free-first deployment target
Cloudflare Pages is the recommended hosting target for this commercial brochure/lead-generation site: it supports Git-based deployment, HTTPS and a free plan suitable for static pages. See current plan details before deployment: https://pages.cloudflare.com/ and https://developers.cloudflare.com/pages/

## Current state
- Website source: `index.html`
- Includes services, process, FAQ, quote enquiry form UI, responsive styling and basic SEO metadata.
- No fabricated customer testimonials, contact number, email address, address, certifications or client list.
- Enquiry form is currently front-end only. It deliberately does not transmit or store customer information. Connect and test a secure form endpoint or verified business contact channel before treating enquiries as live.
- No payment processing, login, database or paid third-party service included.

## Deployment checklist
1. Create a Cloudflare Pages project connected to this repository and branch `feat/green-link-tech-website` (or merge approved changes to the production branch first).
2. Configure root directory as `green-link-tech-website`; no build command; output directory `.`.
3. Verify generated pages, mobile layout, links, accessibility, HTTPS and search metadata.
4. Configure a real enquiry endpoint, privacy notice and business contact details before marketing the site.
5. Test one enquiry end-to-end and confirm it reaches the correct inbox/CRM; then publish the live URL.
6. Add custom domain only when owned/approved; do not buy anything without explicit approval.

## Business accuracy
Service descriptions are introductory and subject to scope, availability, assessment and agreement. Cybersecurity work is authorization-gated; the site does not promise penetration testing or guaranteed security.
