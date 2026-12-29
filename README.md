# CampusSync

CampusSync runs a React interface, a Node.js API, and SQLite on one origin. Use Node.js 24 or newer. Run commands from the directory containing this file. On Windows PowerShell you can substitute `npm.cmd` for `npm`.

## Run

For a fresh checkout run `npm ci`, then `npm run build` and `npm start`. Open [CampusSync](http://127.0.0.1:4173). The Windows launcher `Start CampusSync.cmd` builds and starts the app. For development use `npm run dev` and [port 5173](http://127.0.0.1:5173). Both modes serve the API and share the database. Run one at a time.

SQLite creates `.data/campus.sqlite` on first use. Keep that directory private and persistent. Stop the server before copying the entire directory for a backup. The former prototype's browser-only accounts and passwords are not imported.

## Access

- Students and coordinators can [create accounts](http://127.0.0.1:4173/register). Sign in from separate browser profiles to test several roles at once.
- Administrators use [admin login](http://127.0.0.1:4173/admin/login). To create a new administrator on a fresh database, run `npm run admin -- create admin@example.edu` at the server console. The command prints a random password once. Change it in **Dashboard → Profile**.
- To recover an account without email, verify the user's identity and run `npm run admin -- reset student@example.edu`. Give the user the resulting single-use code privately. They can enter it on [Forgot password](http://127.0.0.1:4173/forgot-password) within 15 minutes. Add an administrator contact under **Settings**.
- For email recovery, copy `.env.example` to `.env`, set `SMTP_URL` and `MAIL_FROM`, and restart. Use a real address for email-based recovery. The local administrator address has no inbox.

## Campus workflow

1. A coordinator submits a club. In **Clubs**, the admin reviews it. The four starter groups are editable CampusSync communities.
2. The coordinator creates an event under **Events** using an approved club. Add optional sessions one per line. An administrator can approve, reject or return the proposal to pending. Administrators can also publish directly.
3. Students can join clubs, search and bookmark events, and register for campus events. The app uses the student's profile details. Registration records lock the event against edits and deletion. A student can cancel before check-in through **My events**.
4. On the event date in India, the host starts a 15-minute QR session from **Registrations** or checks in a student manually. Students can scan the QR with a phone camera or enter the code in **Attendance**. A phone needs a URL that reaches the same server. A loopback URL only works on the host computer.
5. Checked-in students can print or save certificates as PDFs. Students have a **20-credit hackathon goal**, separate from course credits. Each approved campus hackathon awards 1–10 credits on check-in. On **Credits**, students can submit an HTTPS link to a participation certificate or project for a listed external hackathon once it starts. Administrators review requests under **Credits** and can approve 1–10 credits or reject the request for resubmission. The tracker preserves credits above 20 and marks the goal complete. The default course plan applies until an administrator saves an individual plan. Resetting an individual plan returns that student to the default.
6. Coordinators and admins can export event totals under **Reports**. Changes appear on refresh, when returning to the window, or during the next 45-second refresh.

## External events

The initial directory in [server/catalog.mjs](server/catalog.mjs) contains 18 listings checked in December 2026. Each listing links to the source. **External listings** lets admins add, revise or remove entries. Those changes persist in SQLite. The directory uses inclusive calendar dates and the India time zone to label ongoing events and hide expired listings. Source changes and registration availability require manual updates. Registration, fees, deadlines and eligibility remain with the external organizer. The local images are illustrative.

## Verification

- `npm test` runs API tests using temporary SQLite databases.
- `npm run test:ui` builds the app and runs headless browser tests with locally installed Chrome. Set `BROWSER_CHANNEL=msedge` to use Edge. Screenshots and test databases go to ignored `test-results/`.
- `npm run build` type-checks TypeScript and bundles production assets.

## Hosting

The default configuration runs locally. For shared use, host the Node process with persistent storage and HTTPS, preserve the request host at the reverse proxy, and set `COOKIE_SECURE=true`. Review access policies and rate limits for your campus before exposing the service. Registration currently accepts self-reported college details. Configure institutional identity verification if your campus requires verified enrollment. Keep the database, credentials, test results, and environment files out of public hosting.

