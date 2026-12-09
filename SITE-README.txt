TEPOS website setup
===================

Demo request form
-----------------

All pages use the shared site.js form handler and submit JSON to submission.php.
The endpoint validates every field, verifies Google reCAPTCHA v3, and sends the
request through PHPMailer.

Before deployment, configure:

1. The public reCAPTCHA v3 site key near the top of site.js.
2. Upload teposcloud-config.php (SMTP login, private reCAPTCHA key, recipients) to the
   folder ABOVE public_html, e.g. /home/teposcloudco/. See config.example.php. It is never
   deployed or stored in Git, and submission.php finds it automatically.
3. The permitted hostnames and score threshold are in the same config file.

For SMTP port 587, use PHPMailer::ENCRYPTION_STARTTLS. For port 465, use
PHPMailer::ENCRYPTION_SMTPS. The sender address should normally match the
authenticated SMTP mailbox.

Register teposcloud.co.uk in the Google reCAPTCHA Admin Console and keep domain
validation enabled. Add localhost to both Google and allowed_hostnames only when
local end-to-end testing is required.

The server must provide PHP 8.1 or newer with the cURL extension enabled. Keep
the phpmailer directory beside submission.php.

Static site files
-----------------

The HTML files contain the website pages. styles.css provides the shared design,
site.js handles navigation and the demo form, and demo.js powers the interactive
product demonstrations.

After changing styles.css, site.js, or demo.js, increase its ?v= cache version
in every HTML page or purge the relevant CDN/browser cache.

Search engines
--------------

sitemap.xml and robots.txt use https://www.teposcloud.co.uk. When you add a page,
add it to sitemap.xml, then resubmit the sitemap in Google Search Console.
