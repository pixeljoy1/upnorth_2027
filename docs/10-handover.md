# Looking after the website

For Chandan Sharma, or whoever UpNorth asks to do it. You do not need to write code. You tell Claude what you want in plain words, look at the result, and say yes.

## Set up once (about an hour)

### 1. The website folder
Unzip `upnorth-website-handover.zip` somewhere you will keep it, such as Documents. It is the whole website: pages, photographs, 3D routes, design rules, brochure and full history.

### 2. Claude
Your Claude Pro plan includes Claude Code. Install the Claude app for Windows or Mac from claude.com/download and sign in with your Pro account. Open Claude Code in it, choose the unzipped folder, and paste:

> Read CLAUDE.md, START-HERE.md and docs/10-handover.md. Set up what this computer needs, run the website and show it to me. Explain things simply, I am not a programmer.

### 3. GitHub
GitHub keeps every version safe and publishes the site. Make a free account at github.com, with two-step sign-in. Best is an account in UpNorth's name, on an email UpNorth will always own. Then tell Claude:

> Create a private GitHub repository called upnorth-website in my account, push this folder's main branch to it, and tell me when its check is green.

### 4. Publishing to the hosting
This makes every approved change go live by itself. Until it is done, changes can be uploaded by hand as in docs/09-launch.md.

1. In cPanel, FTP Accounts: make a new account only for this. Set its Directory to the document root of upnorth.co.in.
2. On GitHub, in the repository: Settings, Secrets and variables, Actions. Type these yourself. Never paste a password into a chat, not even to Claude.

| Tab | Name | Value |
|---|---|---|
| Secrets | `HOST_SERVER` | the server name, such as `md-in-45.webhostbox.net` (cPanel, FTP Accounts, Configure FTP Client shows it) |
| Secrets | `HOST_USER` | the new FTP account's full name |
| Secrets | `HOST_PASSWORD` | its password |
| Variables | `HOST_FOLDER` | `/` |

3. Do this only after the launch in docs/09-launch.md, with the old site already moved out. Then tell Claude: "Run the publish workflow and check the live site."

If it cannot connect, the hosting may be blocking GitHub, or want another server name. Tell Claude what the failed run says, or ask the hosting company: "Is FTP over TLS open to outside addresses, and what is the exact server name?"

## Every change after that
1. Open the folder in Claude Code and say what you want.
2. Look at it on your computer, wide and phone size.
3. Say: "Run the checks and publish it." The site is live a few minutes after the push, and only if every check passes.
4. Something wrong? Say: "Put the live site back to the version before this one."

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
The full list is in docs/07-content-status.md. The ones visitors could trip over:
- **Terms:** the refund text speaks of credit cards and a hotel, while booking is by bank transfer or cash. No advance or cancellation terms are stated for treks, rides, climbs and jeep journeys.
- **Privacy:** the text says visits are recorded automatically. This site records nothing.
- **Figures:** heights of Hanuman Tibba and Jagatsukh Peak; distances on the Manali to Leh page; 27 or 28 years.
- **Safety page:** guide qualifications, guide-to-guest ratio and evacuation plan are missing, so the page leaves them out.
- **Film on the home page:** stock clips that play from Pexels, until UpNorth's own footage arrives.
- **Brochure PDF:** shows some older figures than the website.
