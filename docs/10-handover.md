# Looking after the website

For Chandan Sharma, or whoever UpNorth asks to do it. You do not need to write code. You tell Claude what you want in plain words, look at the result, and say yes.

## Set up once (about an hour)

### 1. The website folder
On Windows:
1. Copy `upnorth-website-handover.zip` into the folder you already use for Claude Code. Avoid a folder that OneDrive syncs: the thousands of small files slow it down.
2. Right-click the zip, choose **Extract All**, and wait until it finishes. Opening the zip by double-clicking is not enough.
3. Find the folder `upnorth-website` with `START-HERE.md` directly inside it. Extract All may put it one level down. That folder is the project.

It is the whole website: pages, photographs, 3D routes, design rules, brochure and full history.

### 2. Claude
Your Claude Pro plan includes Claude Code.
1. Open the Claude desktop app and choose the **Code** tab.
2. Start a new session. Under the message box choose **Local**, then the folder control, **Open folder**, and pick `upnorth-website` itself, not the folder around it.
3. Paste:

> Read CLAUDE.md, START-HERE.md, docs/10-handover.md and docs/11-owner-decisions.md. This is a Windows computer and I am not a programmer. Check whether Node.js 24 and Git are installed, and install what is missing after asking me. Then set up the project, run the website and show it to me. Run the checks, and tell me in plain words whether everything works.

Windows may ask for permission to install Node.js and Git: these two are expected. If Claude cannot find them right after installing, close the Claude app completely, open it again and say "continue". The first setup downloads a few hundred megabytes.

It works when you see the same website as the test copy, https://newsite.upnorth.co.in, with small "to come" labels here and there. Those labels show only on your computer, never on the live site.

### 3. GitHub
GitHub keeps every version safe and publishes the site. Make a free account at github.com, with two-step sign-in. Best is an account in UpNorth's name, on an email UpNorth will always own. Then tell Claude:

> Create a private GitHub repository called upnorth-website in my account, push this folder's main branch to it, and tell me when its check is green.

### 4. Publishing to the hosting
This makes every approved change appear by itself on the **test copy**, https://newsite.upnorth.co.in. The old site at upnorth.co.in is not touched. Moving to the main address comes later, when UpNorth is confident the site is final: docs/09-launch.md.

1. In cPanel, FTP Accounts: make a new account only for this. Set its Directory to the Document Root of **newsite.upnorth.co.in**, as shown under Domains. Do not choose `public_html` or the folder of upnorth.co.in: that is the old site, still in use.
2. On GitHub, in the repository: Settings, Secrets and variables, Actions. Type these yourself. Never paste a password into a chat, not even to Claude.

| Tab | Name | Value |
|---|---|---|
| Secrets | `HOST_SERVER` | the server name, such as `md-in-45.webhostbox.net` (cPanel, FTP Accounts, Configure FTP Client shows it) |
| Secrets | `HOST_USER` | the new FTP account's full name |
| Secrets | `HOST_PASSWORD` | its password |
| Variables | `HOST_FOLDER` | `/` |

3. Tell Claude: "Run the publish workflow and check the test copy."

As a safeguard, publishing stops without changing anything if it finds the old WordPress site in the folder.

If it cannot connect, the hosting may be blocking GitHub, or want another server name. Tell Claude what the failed run says, or ask the hosting company: "Is FTP over TLS open to outside addresses, and what is the exact server name?"

## Every change after that
1. Open the folder in Claude Code and say what you want.
2. Look at it on your computer, wide and phone size.
3. Say: "Run the checks and publish it." The change is on the test copy a few minutes after the push, and only if every check passes. After the move to upnorth.co.in it goes there instead.
4. Something wrong? Say: "Put the published site back to the version before this one."

Things you can say:
- "Change the second phone number everywhere to ..."
- "Here is a photo of Beas Kund. Use it on that trek's page."
- "Add this person to Meet the team: name, role, two lines, photo."
- "The Hampta Pass season now starts in July. Update every place that says otherwise."
- "Replace the brochure with this new PDF."
- "Run check:content and take me through what is still open, five at a time."

## Keep safe
- The hosting plan and the domain must be renewed. Both carry the website, and the domain carries the email.
- Leave name servers, MX and TXT records alone. Email for upnorth.co.in is on Google and depends on them.
- Once a year ask Claude: "Update the packages, run all checks and publish."
- If the website changes hands, change the hosting, FTP, GitHub and Google passwords.

## Still open at handover
Settle these before the move to upnorth.co.in. Work through them with Claude: say "Take me through docs/07-content-status.md, five at a time." The full list is there. The ones visitors could trip over:
- **Terms:** the refund text speaks of credit cards and a hotel, while booking is by bank transfer or cash. No advance or cancellation terms are stated for treks, rides, climbs and jeep journeys.
- **Privacy:** the text says visits are recorded automatically. This site records nothing.
- **Figures:** heights of Hanuman Tibba and Jagatsukh Peak; distances on the Manali to Leh page; 27 or 28 years.
- **Safety page:** guide qualifications, guide-to-guest ratio and evacuation plan are missing, so the page leaves them out.
- **Film on the home page:** stock clips that play from Pexels, until UpNorth's own footage arrives.
- **Brochure PDF:** shows some older figures than the website.
