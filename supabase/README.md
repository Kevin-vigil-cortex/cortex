# Supabase (optional accounts and progress sync)

Accounts are optional. Study progress lives in the browser (`localStorage`, `cs-*` keys);
signing in backs that whole document up to one row per user and syncs it across devices.
Without Supabase the app runs fully offline.

## Sign-in methods

All of them open the same account for the same email address, so a learner's saved work does
not depend on which one they use.

- **Email and password.** "Create account" sends a confirmation email; "Sign in" checks the
  password. Until 2.45.0 the only method was an emailed one-tap link, which the site no
  longer offers. An account from that time has no password until its owner sets one through
  "Forgot password?" (the dialog says so); "Set a password" in the account dialog changes it
  afterwards. The
  site asks for at least 8 characters; the project's own minimum and its leaked-password
  check (dashboard, below) still apply on top.
- **Google.** The "Sign in with Google" button is shown only while the project's Google
  provider is on: `auth.js` asks the public `/auth/v1/settings` endpoint when the dialog
  opens. Switching the provider off in the dashboard removes the button without a deploy.
  Setup: a Google Cloud OAuth client (type "Web application") whose authorised redirect URI is
  `https://<project>.supabase.co/auth/v1/callback`, then its client ID and secret pasted into
  Authentication → Sign In / Providers → Google. The secret never goes in this repository.

Confirmation and reset emails return to the Site URL, so they always land on the live site,
never on a pull-request preview.

## Schema

`schema.sql` is the complete database: `public.progress`, with row-level security so a user
can only read and write their own row and a 16 MB cap on one account's document, and
`public.preview_access` (below). A visitor who is not signed in can read and write nothing,
and that is enforced twice: every policy names the `authenticated` role, and the `anon` role
holds no privilege on either table. A signed-in account holds only what the app uses (select,
insert and update on `progress`; select on `preview_access`), so one mistaken policy cannot
open a table by itself. The file runs as one transaction and is safe to run again.

| column       | type        | notes                                             |
| ------------ | ----------- | ------------------------------------------------- |
| `user_id`    | uuid (PK)   | references `auth.users`, cascades on delete       |
| `data`       | jsonb       | the `cs-*` key/value document (strings as stored) |
| `updated_at` | timestamptz | set by the client; used as a compare-and-set token |

Sync protocol (`auth-progress.js`): the client reads the row, records `updated_at` as its
base revision, and only writes with `UPDATE … WHERE updated_at = <base>`. A zero-row
update, a duplicate insert, or a remote row that disappeared is surfaced to the person as
a conflict with both copies downloadable; nothing is overwritten silently. Guest work and
each account's work are kept in separate archived copies in the browser.

## One-time project setup

1. Create a project at supabase.com.
2. SQL Editor: run `schema.sql`.
3. Settings → API: the project URL and the **publishable** key go into the two constants at
   the top of `auth.js`. That key is meant to be public; row-level security is the
   protection, not key secrecy.
4. Authentication → URL Configuration: Site URL `https://cortexmedical.academy`; add
   `http://127.0.0.1:8765` to Redirect URLs for local testing.

## Reviewer preview access

`public.preview_access` lets Kevin open a closed course (`available: false` in `academy.js`)
for one person before it is public. It holds one row per reviewer email with the course ids
they may open. Row-level security lets a signed-in account read only the row for its own
email; nobody can write it through the publishable key. Grants are SQL:

```sql
-- grant (works before or after the reviewer's first sign-in)
insert into public.preview_access (email, courses, note)
values ('reviewer@example.com', '{socrates}', 'Learn to Learn contributor')
on conflict (email) do update set courses = excluded.courses, note = excluded.note;
-- add a course
update public.preview_access set courses = array_append(courses, 'anatomy') where email = 'reviewer@example.com';
-- revoke (closes the course on their next page load)
delete from public.preview_access where email = 'reviewer@example.com';
```

Course ids: `socrates` (Learn to Learn), `anatomy`, `reference` (Medicine), `neuro`, `lab`
(Alzheimer's Histology Lab). After sign-in, `auth.js` reads the row once and caches the course
list in the browser under
`cortex-preview-access-v1` (not a `cs-` key, so it never syncs or enters a backup);
`app.js` honours the cache only while that account owns the browser's saved work.

This is a presentation gate, not secrecy. The site is static and the repository is public, so
a closed course's files are downloadable by anyone who looks for them. The grant decides what
the site shows on cortexmedical.academy; keeping material off `main` is the only way to keep
it unpublished.

## Checks

`node scripts/check-auth-rls-readonly.mjs` proves read isolation between two dedicated
test accounts using tokens from `CORTEX_TEST_ACCOUNT_A_TOKEN` and
`CORTEX_TEST_ACCOUNT_B_TOKEN`. It performs no writes. The write policies were exercised
directly in the SQL Editor on 2026-09-06 (see `context/STATE.md`, local only), and again on
2026-12-04 after the privileges were trimmed, as a signed-in identity with no account: it saw
none of the existing rows, its own-row read, insert and update passed the privilege and policy
checks, and its delete was refused.

A signed-out visitor's view can be checked from any terminal without reading a row. Both
lines must end in `401` (the reply says "permission denied for table …"). A `200`, even with
an empty list, means the `anon` role has been handed a privilege back:

```sh
URL=https://<project>.supabase.co; KEY=<the publishable key from auth.js>
for t in progress preview_access; do
  curl -s -o /dev/null -w "$t %{http_code}\n" "$URL/rest/v1/$t?select=*&limit=1" -H "apikey: $KEY"
done
```

## Dashboard settings the repository cannot see

These live in the Supabase dashboard, so nothing here can test them. Check them after any
change to sign-in:

- **Authentication → URL Configuration.** Site URL `https://cortexmedical.academy`. Redirect
  URLs: the site's own address only. Nothing that covers another host: a wildcard that reaches
  Netlify preview addresses lets a stranger's pull-request preview receive a real sign-in
  link. Add a localhost entry while testing sign-in locally and remove it afterwards.
- **Authentication → Rate Limits.** Keep the email limits on; they bound how many sign-in,
  confirmation and reset emails the project will send.
- **Authentication → Sign In / Providers → Email.** "Confirm email" stays on, so nobody can
  create an account for an address they do not control. Minimum password length 8 or more
  (the site's form asks for 8) and "Prevent use of leaked passwords" on. "Enable magic links
  and email OTP" off: the site retired the emailed link in 2.45.0, and while the switch is on
  anyone can still ask the project to email a sign-in link to any address.
- **Authentication → Attack Protection → Enable CAPTCHA protection.** A CAPTCHA stops the
  sign-in form ("Create account" and "Forgot password?") from being used to
  send mail to strangers. It is a code change
  first: `auth.js` has to pass a `captchaToken` with the sign-in request (and the provider's
  script and host have to be added to the Content-Security-Policy). Turning the toggle on
  before that ships breaks sign-in for everyone.
- **Database → Settings.** Network restrictions set to "Restrict all access" unless something
  really connects to Postgres directly: the site, the dashboard and the SQL Editor do not, so
  the database port does not need to be reachable from the internet at all. "Enforce SSL on
  incoming connections" is a second lock for the day that port is reopened; switching it
  restarts the database, so choose a quiet moment.
- **Email sender.** The project sends through Supabase's built-in mailer, not from this
  domain. Only Google Workspace (the kevin@ mailbox) may send as `cortexmedical.academy`, so
  Netlify DNS has the TXT records `v=spf1 include:_spf.google.com ~all`, a DKIM key at
  `google._domainkey`, and `_dmarc` `v=DMARC1; p=reject; sp=reject`. That tells mail services
  to reject forged mail. Before giving the project a custom SMTP sender on this domain, add
  that sender to SPF and DKIM, or the site's own confirmation and reset emails will be rejected.
- **Database → Policies.** "Automatically enable Row Level Security on new tables" set up.
- **Advisors → Security.** It lists any table without row-level security.
- **Account.** Two-step sign-in on whatever signs in to Supabase (today a GitHub account); it
  can read every row. The same goes for the Netlify and GitHub accounts: either one can
  publish code to the site, and published code can read whatever a signed-in learner types.

## Retired: `usage_events`

An earlier analytics table (`usage_events`) was only written by the retired UTSA Genetics,
CCMA and Cognitive Psychology modules. No shipped code references it. Its one policy lets
anyone holding the public key insert rows without limit, which can fill the database and stop
progress from saving. It must not exist in the live project with that policy.

Close it without losing the rows already collected (they stay readable in the dashboard):

```sql
drop policy if exists "anon insert events" on public.usage_events;
revoke all on table public.usage_events from anon, authenticated;
```

Or, once the old rows are exported or no longer wanted, remove it entirely:

```sql
drop table if exists public.usage_events;
```
