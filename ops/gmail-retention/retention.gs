/**
 * Deletes correspondence sent to or from contact@datawithnela.com three years
 * after the last message in the conversation, as the privacy policy promises.
 *
 * Runs in Google Apps Script under the mailbox owner's account; nothing leaves
 * Google. Threads go to the Gmail trash, which Gmail empties after 30 days.
 * A thread labelled `retention-hold` is kept, for example while a claim is open.
 *
 * Setup: see README.md in this folder.
 */

const ADDRESS = 'contact@datawithnela.com';
const RETENTION_YEARS = 3;
const HOLD_LABEL = 'retention-hold';
// Gmail returns at most 100 threads per call to moveThreadsToTrash.
const BATCH = 100;

function deleteExpiredCorrespondence() {
  const cutoff = new Date();
  cutoff.setFullYear(cutoff.getFullYear() - RETENTION_YEARS);

  // older_than narrows the search to threads with an old message. A thread is
  // deleted only when its newest message is past the cutoff, because the
  // retention period starts when the conversation ends.
  const query =
    `{to:${ADDRESS} cc:${ADDRESS} from:${ADDRESS}} ` +
    `older_than:${RETENTION_YEARS}y -label:${HOLD_LABEL}`;

  let start = 0;
  let deleted = 0;
  for (;;) {
    const threads = GmailApp.search(query, start, BATCH);
    if (threads.length === 0) break;
    const expired = threads.filter((thread) => thread.getLastMessageDate() < cutoff);
    if (expired.length > 0) GmailApp.moveThreadsToTrash(expired);
    deleted += expired.length;
    // Trashed threads leave the results, so only the kept ones move the offset.
    start += threads.length - expired.length;
  }
  console.log(`Moved ${deleted} expired thread(s) to the trash.`);
}

/** Run once by hand: schedules the clean-up every Monday at about 03:00. */
function installWeeklyTrigger() {
  const handler = 'deleteExpiredCorrespondence';
  const exists = ScriptApp.getProjectTriggers().some(
    (trigger) => trigger.getHandlerFunction() === handler,
  );
  if (exists) {
    console.log('The weekly trigger is already installed.');
    return;
  }
  ScriptApp.newTrigger(handler)
    .timeBased()
    .everyWeeks(1)
    .onWeekDay(ScriptApp.WeekDay.MONDAY)
    .atHour(3)
    .create();
  console.log('Weekly trigger installed.');
}
