# Automatic deletion of contact correspondence

The privacy policy promises that email exchanged through
`contact@datawithnela.com` is kept for three years after the conversation ends.
Mail to that address is forwarded by Cloudflare Email Routing to a personal
Gmail mailbox that also holds private mail, so the deletion must be precise:
**it may touch contact correspondence only, never anything else.**

The deletion runs in that mailbox as a
[Google Apps Script](https://developers.google.com/apps-script) under the
owner's account. No data leaves Google and no extra service is needed.

## Safety gates

A message is moved to the trash only when **all** of these hold:

1. **Label.** Its conversation has the label `datawithnela-contact`, applied by
   a Gmail filter, or contains mail sent from the contact address (replies sent
   with Gmail's "Send mail as").
2. **Exact address in the message itself.** `contact@datawithnela.com` is the
   sender or a To/Cc recipient of that very message. Display names do not
   count, and lookalikes such as `xcontact@…` do not match. Other messages in
   the same conversation, for example a private forward, stay untouched.
3. **No hold.** The conversation does not have the label `retention-hold`.
4. **Expired.** The newest contact message in the conversation is older than
   three years.
5. **Enabled.** `DELETION_ENABLED` is `true`. It ships as `false`, so the
   script can only preview until the owner has checked the preview.

Trashed mail can be restored for 30 days; after that Gmail deletes it
permanently. `tests/gmail-retention.test.ts` checks gates 2, 4 and 5 against a
fake mailbox on every CI run.

## Setup (once, about 10 minutes)

### 1. Gmail filter

1. Gmail > Settings > **See all settings** > **Filters and blocked addresses** >
   **Create a new filter**.
2. In **To**, enter `contact@datawithnela.com` and click **Create filter**.
3. Tick **Apply the label** > **New label…** > `datawithnela-contact`.
4. Tick **Also apply filter to matching conversations** and click
   **Create filter**.
5. Open the label in the sidebar: it should contain only contact mail.

### 2. Script in preview mode

1. Open [script.google.com](https://script.google.com) signed in to the mailbox
   account and create a project, for example `datawithnela retention`.
2. Replace the content of `Code.gs` with [`retention.gs`](retention.gs) and
   save. Leave `DELETION_ENABLED = false`.
3. **Project settings**: set the time zone to `Europe/Warsaw`.
4. Select `previewCorrespondence` and click **Run**. Google asks for permission
   to read and modify Gmail; allow it for your own account.
5. Read the log. Each line is one conversation: `keep` or `WOULD DELETE`, the
   date of the last message, how many of its messages are contact messages,
   and the subject. **Check that every listed conversation is contact
   correspondence.** Nothing was deleted.

### 3. Enable deletion

Only when the preview is right:

1. Change `DELETION_ENABLED` to `true` and save.
2. Run `installWeeklyTrigger`. Under **Triggers** (clock icon) one weekly
   trigger for `deleteExpiredCorrespondence` should appear (Mondays, about
   03:00).

Run `previewCorrespondence` again whenever the filter or the script changes.

## Limits

Consumer accounts get 90 minutes of trigger runtime a day and 6 minutes per
run ([Apps Script quotas](https://developers.google.com/apps-script/guides/services/quotas)).
One weekly run on a contact mailbox stays far below both.

## Related settings outside the repository

| Service | Setting                                                                                 | Why                                                                      |
| :------ | :-------------------------------------------------------------------------------------- | :----------------------------------------------------------------------- |
| Gmail   | The filter above and this script with its weekly trigger                                | Three-year retention of contact correspondence only                      |
| Brevo   | Settings > Transactional emails > Retention rules: logs **1 month**, previews **never** | By default Brevo keeps sending logs indefinitely; 1 month is the minimum |
