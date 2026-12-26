# Preview and launch

## Preview on GitHub Pages
1. Push to a repository. Settings, Pages, Source: GitHub Actions.
2. Every pull request runs the checks. Every push to the default branch runs them and publishes. The workflow finds the address by itself.
3. Leave the variable `SITE_STAGE` empty. Labels show and search engines are told to stay out. A preview link is still open to anyone who has it.

## Before launch
- [ ] `npm run check:content` read through with Up North, wrong facts fixed
- [ ] openers and trek photos replaced
- [ ] terms approved
- [ ] quotes: permission in writing, or left out (they are hidden without it)
- [ ] the page tried on a cheap Android phone on mobile data
- [ ] WhatsApp and email buttons sent once for real

## Go live
1. Repository variable `SITE_STAGE` = `live`. Run the workflow and look at every page once.
2. Settings, Pages, Custom domain: `upnorth.co.in`. GitHub shows the DNS records to set where the domain is registered. **Change only the web records. Leave the MX and TXT records alone, or contact@upnorth.co.in stops receiving mail.**
3. Tick Enforce HTTPS when it becomes available.
4. Scan every printed code in `reference/codes` with a phone.
