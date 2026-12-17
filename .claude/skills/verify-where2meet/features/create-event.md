# Create an event

An organizer names a meetup, picks a poster, sets a time or leaves it for later, and lands on the event page with an invite link to send to friends.

## Sub-features

- `create-desktop` creates an event with a time from `/create` at desktop width.
- `create-phone` creates an event with no time from `/create` on a phone.
- `create-invite` shows the short invite link `/m/<code>` in the share dialog.
- `invite-poster` shows a guest the poster and title font the organizer chose.

## How to get to it (user POV)

- Open `/` and choose `Plan a meetup`. This opens `/create`.
- Choose a poster on `/`. This opens `/create?poster=<id>` with that poster and its name filled in.
- Choose a plan link in a guide. This opens `/create?title=<occasion>`, with `place` for a place card.

## Driving it with drive.mjs

Preconditions:

- Doctor exits 0.

- **Desktop.** Run `node .claude/skills/verify-where2meet/scripts/drive.mjs create-event`. The flow chooses link `Plan a meetup`, fills textbox `Meetup name`, chooses poster `Book club` and font `Fancy`, opens button `Set a date, or decide later`, chooses `Go to the Next Month`, the first enabled day and `6:00 PM`, fills textbox `Your name`, and chooses `Start and share the link`. The URL becomes `/meet/evt_<id>` and the document title starts with the event title.
- **Phone.** Run `node .claude/skills/verify-where2meet/scripts/drive.mjs create-event --phone`. The flow is the same without a date.
- **Invite.** Both runs choose the banner button `Share event` (desktop) or `Share` (phone), read the text that ends in `/m/<code>`, and open it as a guest. `result.json` holds the link as `invite`, and `invite.png` shows the poster in the invitation.
- **Proof.** Run `.claude/skills/verify-where2meet/scripts/sql.sh "select id, title, meeting_time, poster, title_font from event order by created_at desc limit 1"`. The row has the `title` and `eventId` from `result.json`, poster `book` and font `fancy`. `meeting_time` is empty after a phone run.

## Gotchas

- `/create` reads its query after hydration. Wait for network idle before typing.
- Days before today are disabled in the calendar, so the flow picks a day in the next month.
- A typed address with no suggestion chosen blocks the form. Suggestions need a Maps key.
- A `Save this plan` sign-in dialog can open on the event page. The flow chooses `Not now`.
