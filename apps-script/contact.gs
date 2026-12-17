/* Sahkarmi contact form: each enquiry becomes a row in this Google Sheet, and the account that deployed
   the script gets an email. A message not in English arrives translated, with the original below it.
   Paste into the Sheet's Extensions → Apps Script; setup steps in README.md. */
const FIELDS = ['name', 'company', 'email', 'phone', 'track', 'message'];
const HEADERS = ['Received', 'Name', 'Company', 'Email', 'Phone', 'Looking for', 'Message', 'Message (English)'];

function doPost(e) {
  const p = e.parameter;
  if (p._gotcha) return reply(true); // a bot filled the hidden field: pretend it worked, store nothing
  const [name, company, email, phone, track, message] = FIELDS.map(f => clean(p[f]));
  if (!name || !email || !message) return reply(false);
  const english = toEnglish(message);

  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  // Write the headings on a new Sheet, and add the English column to one made before it existed
  if (sheet.getRange(1, HEADERS.length).getValue() !== HEADERS[HEADERS.length - 1]) sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
  sheet.appendRow([new Date(), ...[name, company, email, phone, track, message, english].map(asText)]);

  try { // the enquiry is already stored; a bad reply-to address shouldn't turn it into an error
    MailApp.sendEmail({ to: Session.getEffectiveUser().getEmail(), replyTo: email,
      subject: `New enquiry: ${name}, ${company}${english ? ' (translated to English)' : ''}`,
      body: `${name} (${company})\n${email}${phone ? ' · ' + phone : ''}\n${track}\n\n` +
        (english ? `${english}\n\n--- Original message ---\n${message}` : message) });
  } catch (err) {}
  return reply(true);
}

/* The message in English, or '' when it already is English. Google detects the language itself.
   If translation fails (e.g. the daily quota), '' sends the original as it is rather than losing the enquiry. */
function toEnglish(text) {
  const same = (a, b) => a.replace(/\s+/g, ' ').trim().toLowerCase() === b.replace(/\s+/g, ' ').trim().toLowerCase();
  try { const en = LanguageApp.translate(text, '', 'en'); return same(en, text) ? '' : en; }
  catch (err) { return ''; }
}

const clean = v => String(v || '').trim().slice(0, 5000);
const asText = v => v.replace(/^[=+\-@]/, "'$&"); // stop Sheets reading "=…", "+91…" etc. as a formula; the ' isn't shown
const reply = ok => ContentService.createTextOutput(JSON.stringify({ ok })).setMimeType(ContentService.MimeType.JSON);
