# Sahkarmi website

A static website: plain HTML, CSS and JavaScript. No build step, no server code.

```
index.html          the page and all its words
privacy.html        privacy policy  } separate pages, styled by the same styles.css;
terms.html          terms of use    } assets/legal.js runs their theme toggle and contents
assets/styles.css   all styling; colours and fonts are the tokens at the top
assets/main.js      settings (SITE), interactions and scroll motion (GSAP from cdnjs)
assets/flow.js      the 3D flow of spend behind the note (three.js from jsDelivr)
assets/favicon.png  browser tab icon
assets/share.png    preview image shown when the link is shared (1200 x 630)
robots.txt          } for search engines; add any new page
sitemap.xml         } to the sitemap
apps-script/contact.gs  stores contact-form enquiries in a Google Sheet (runs in Google, not on the site)
```

## Settings

1. **Contact email.** `contactEmail` in `SITE` at the top of `assets/main.js` is set to `ai@sahkarmi.ai`. It's also written in the three HTML pages.
2. **Enquiry form.** Enquiries go to a Google Sheet in the Sahkarmi Google account, with an email alert for each one. One-time setup, signed in to that account:
   1. Create a Google Sheet, e.g. "Sahkarmi enquiries".
   2. In the Sheet: **Extensions → Apps Script**. Delete what's there, paste in all of `apps-script/contact.gs`, and save.
   3. **Deploy → New deployment**. Under "Select type" (gear icon), pick **Web app**. Set **Execute as: Me** and **Who has access: Anyone**, then **Deploy**.
   4. Approve the permissions it asks for: editing this Sheet and sending email as you. Google may say the app isn't verified: choose **Advanced → Go to (project name)**. It's your own script.
   5. Copy the **Web app URL** (it ends in `/exec`) into `formEndpoint` in `assets/main.js`.

   The first enquiry adds the column headings. Alerts go to the account that deployed the script, with Reply set to the person who wrote in. If you change the script later, publish it with **Deploy → Manage deployments → Edit → New version**; the URL stays the same.
   Until `formEndpoint` is filled in, the form shows your email address instead of sending.
3. **Optional links.** Add `bookingUrl` (calendar booking page) and `founderLinkedIn` in `SITE`. Each stays hidden until filled in.
4. **Domain and name.** The site is built for `sahkarmi.ai`. Before printing anything with the name, search the trademark registries (India, WIPO, USPTO) for "Sahkarmi". The name appears in `index.html` (title, nav, footer) and in the `sahkarmi-theme` storage key.

## Hosting

Live at **https://www.sahkarmi.ai** on Netlify (`sahkarmi.ai` redirects there), from the `main` branch's files as they are: no build command.

## Editing

- Words: edit `index.html` directly. Each section starts with a comment like `<!-- HOW WE WORK -->`.
- Colours and fonts: the tokens at the top of `assets/styles.css`; the dark theme redefines the same names right below.
- After changing `styles.css`, `main.js` or `flow.js`, raise its `?v=` number in the HTML so browsers fetch the new copy.
- The morning note's figures are example data; keep them consistent (daily waste = monthly savings ÷ 30).
  The flow's labels split yesterday's $1,642 bill by source and by team (`SRC` and `TEAM` in flow.js); each set must add up to it.
- Worker names must mean something tied to the job (Hisaab = the accounts, Kursi = chair, seat, and so on).
