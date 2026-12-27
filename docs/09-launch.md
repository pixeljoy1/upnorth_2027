# Launch

The site is plain files. It needs no database, no WordPress and no PHP, and runs on the hosting UpNorth already has.

## What is known about the hosting (checked 27 December 2026)
- `upnorth.co.in` and `www` point to 119.18.58.130. Its name servers are ns1 and ns2.md-in-45.webhostbox.net, so the hosting company also holds the domain's records.
- webhostbox.net is used by a group of hosting brands that includes HostGator India, BigRock and ResellerClub. The bill or welcome email says which. They normally give cPanel.
- Email for upnorth.co.in is on Google, not on this server. It depends on the MX and TXT records at the name servers above.
- treetopscottage.com is on the same server, perhaps in the same hosting account.

**So nothing about the domain changes at launch.** Do not touch the name servers, MX or TXT records, and do not cancel the hosting: email would stop.

## A test copy first, on a subdomain
**Where it stands (27 December 2026):** the new site runs as a test copy at https://newsite.upnorth.co.in. The old site stays at upnorth.co.in, untouched, until UpNorth is fully confident in the updates and the final treks. Joydeep and Chandan decide when. All work and publishing goes to the test copy until then.

The hosting is with HostGator. The same `upnorth-live-site.zip` works unchanged on a subdomain of upnorth.co.in, such as `test.upnorth.co.in`:
1. Make a new folder, such as `upnorth1`, and unpack the zip straight into it: `index.html` and `.htaccess` sit directly inside.
2. Make the subdomain with that folder as its Document Root. The site must be opened by the subdomain: `upnorth.co.in/upnorth1/` looks broken.
3. The old site stays where it is. The rules file keeps the test copy out of search engines, and old addresses forward within the test copy.
4. When all is well, follow the launch steps below, then remove the subdomain and its folder.

## Launch day, by hand in cPanel (about half an hour)
Only when Joydeep and Chandan say the site is final. Make a fresh zip that day, because the one from 27 December lacks every later change: `npm run build:live`, then zip what is inside `dist/`, including the hidden `.htaccess` files. Name it `upnorth-live-site.zip`.

1. **Find the folder.** cPanel, Domains: note the Document Root of upnorth.co.in, usually `public_html`. Note the one of treetopscottage.com too, if it is listed. If that folder is inside the first one, it must stay where it is.
2. **Back up.** cPanel, Backup: download the home directory and the upnorth database. Keep them off the server.
3. **Switch on hidden files.** File Manager, Settings, Show Hidden Files.
4. **Upload the zip** to the home folder, above `public_html`, so it is ready.
5. **Move the old site out.** Make a folder `old-upnorth-site` in the home folder, above `public_html`. Move every old UpNorth file into it: `wp-admin`, `wp-content`, `wp-includes`, `index.php`, every `wp-*.php`, `xmlrpc.php`, `.htaccess` and anything else of the old site. Leave `.well-known`, `cgi-bin` and any folder that belongs to another website. Do not unpack the new site on top of the old one.
6. **Unpack the new site.** Extract the zip into the document root. `index.html` and `.htaccess` must sit directly in it, not in a folder of their own.
7. **Look.** Open https://upnorth.co.in in a private window. Then run `npm run check:live`, or ask Claude Code to: it opens every page, all 50 old addresses and the brochure.
8. **Try the real things once.** Scan the brochure's printed codes, send one enquiry by WhatsApp and one by email, open the site on a phone.

9. **Point publishing at the main site.** Make a new FTP account whose Directory is the document root of upnorth.co.in, and put it in the GitHub secrets. Set the variable `SITE_ADDRESS` to `https://upnorth.co.in`. From then on every approved change goes to the main site. Remove the test subdomain, its folder and its FTP account.

**If something is wrong:** move the new files out and the old ones back. Nothing has been deleted.

## The week after
- cPanel, SSL/TLS Status: the certificate for upnorth.co.in and www is valid and renews by itself.
- Google Search Console: add `https://upnorth.co.in/sitemap.xml`.
- cPanel: change the hosting password, remove FTP accounts nobody uses, and remove cron jobs of the old site.
- After a month without trouble, delete `old-upnorth-site` and the old upnorth database. Check first that no other website uses that database.

## A preview for others
Ask Claude Code for one when it is needed. `npm run build` without `SITE_STAGE=live` makes the preview version: unconfirmed things carry labels and search engines are told to stay away.
