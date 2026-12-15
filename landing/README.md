# Polyvo landing page

Static one-page site with a waitlist form, English and Turkish (EN/TR toggle).

| File | Purpose |
| --- | --- |
| `index.html` | The whole page (styles, copy, script inline) |
| `favicon.png` | Browser tab icon |
| `waitlist.php` | Waitlist endpoint for PHP hosting (cPanel) |

## Deploy to cPanel hosting (e.g. Güzel Hosting)

1. In cPanel, open **File Manager** → `public_html` (or the folder of the domain/subdomain).
2. Upload `index.html`, `favicon.png` and `waitlist.php`.
3. Turn on SSL for the domain (cPanel → **SSL/TLS Status** → Run AutoSSL) so the page loads over https.
4. Open the site, sign up with a test email, and check that `polyvo-data/waitlist.csv`
   appeared **one level above** `public_html` (not inside it). Open it to see sign-ups;
   it opens in Excel / Google Sheets.

If the parent folder is not writable, the script stores the file in `public_html/data/`
and protects it with an `.htaccess` deny rule. Check that
`https://YOUR-DOMAIN/data/waitlist.csv` returns 403.

Needs PHP 8.0 or newer (cPanel → **Select PHP Version**).

## Waitlist storage (current: Supabase)

The page now saves sign-ups to the Polyvo Supabase project (`public.waitlist`).
Upload only `index.html` and `favicon.png`; `waitlist.php` is not needed.
To switch back to the CSV file on PHP hosting, set `CONFIG.endpoint` to `"waitlist.php"`.

## Using Supabase (setup)

Run `supabase/migrations/0002_waitlist.sql`, then in `index.html` set
`CONFIG.endpoint` to `""` and fill `supabaseUrl` and `supabaseAnonKey`.
The table only accepts inserts from visitors; nobody can read it with the anon key.
With all three values empty the form runs in preview mode and saves nothing.
