# Automatic deletion of contact correspondence

The privacy policy promises that email exchanged through
`contact@datawithnela.com` is kept for three years after the conversation ends.
The mailbox is a personal Gmail account, so the deletion runs there, as a
[Google Apps Script](https://developers.google.com/apps-script) under the
mailbox owner's account. No data leaves Google and no extra service is needed.

## How it works

- Every Monday at about 03:00 (the script's time zone), `deleteExpiredCorrespondence`
  searches for threads to, from or copied to the contact address.
- A thread is moved to the trash only when its **newest** message is older than
  three years. Gmail deletes trashed mail permanently after 30 days.
- A thread with the Gmail label `retention-hold` is skipped, for example while a
  claim is open. Remove the label when the reason ends.

## Setup (once)

1. Open [script.google.com](https://script.google.com) signed in to the mailbox
   account and create a new project, for example `datawithnela retention`.
2. Replace the content of `Code.gs` with [`retention.gs`](retention.gs) and save.
3. In **Project settings**, set the time zone to `Europe/Warsaw`.
4. Select `installWeeklyTrigger` and click **Run**. Google asks for permission
   to read and delete Gmail messages; allow it for your own account.
5. Check **Triggers** (clock icon): one weekly trigger for
   `deleteExpiredCorrespondence` should be listed.
6. Optionally run `deleteExpiredCorrespondence` by hand and read the log under
   **Executions**. On a young mailbox it moves 0 threads.

## Limits

Consumer accounts get 90 minutes of trigger runtime a day and 6 minutes per
run ([Apps Script quotas](https://developers.google.com/apps-script/guides/services/quotas)).
One weekly run on a contact mailbox stays far below both.

## Related settings outside the repository

| Service | Setting                                                                                 | Why                                                                      |
| :------ | :-------------------------------------------------------------------------------------- | :----------------------------------------------------------------------- |
| Gmail   | This script with its weekly trigger                                                     | Three-year retention of correspondence                                   |
| Brevo   | Settings > Transactional emails > Retention rules: logs **1 month**, previews **never** | By default Brevo keeps sending logs indefinitely; 1 month is the minimum |
