# Habiba Asghar portfolio

Static site served by GitHub Pages: https://habiba-ctrl1.github.io/habiba-portfolio/

No build step. Edit the HTML and push.

| Path | What it is |
| --- | --- |
| `index.html` | Homepage: demos, common problems, work, services, CRM and ERP, AI agents, SEO, process, about, enquiry form |
| `work/*.html` | Case studies |
| `style.css` | All styles. Colours for both themes are variables at the top |
| `site.js` | Theme switch, mobile menu, lead desk demo, chat-to-booking demo, chart readout, enquiry form |
| `assets/` | Self-hosted fonts and compressed images |

## Preview locally

    python3 -m http.server 8000

## Content rules

- Publish a number only with its source and date range.
- Publish a testimonial only with the client's written permission.
- Name a client project only when the role is agreed with the client or agency.

The enquiry form posts to Web3Forms. Its access key is a public form identifier, not a secret.
