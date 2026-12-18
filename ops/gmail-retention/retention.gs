/**
 * Deletes correspondence exchanged through contact@datawithnela.com three years
 * after the last such message in the conversation, as the privacy policy
 * promises. Nothing else in the mailbox is ever touched.
 *
 * Safety gates, all of which must pass before a message is deleted:
 * 1. The conversation carries the Gmail label CONTACT_LABEL, applied by a Gmail
 *    filter, or it contains mail sent from the contact address.
 * 2. The message itself has the contact address as an exact sender or
 *    recipient (From, To or Cc). Other messages in the same conversation, such
 *    as a private forward, stay where they are.
 * 3. The conversation has no HOLD_LABEL.
 * 4. The newest contact message in the conversation is older than three years.
 * 5. DELETION_ENABLED is true. Until then the script can only preview.
 *
 * Deleted messages go to the Gmail trash, from which Gmail removes them
 * permanently after 30 days, so a mistake can still be undone within that time.
 *
 * Setup and the preview run: see README.md in this folder.
 */

const ADDRESS = 'contact@datawithnela.com';
const CONTACT_LABEL = 'datawithnela-contact';
const HOLD_LABEL = 'retention-hold';
const RETENTION_YEARS = 3;
// Set to true only after previewCorrespondence() has listed exactly the right mail.
const DELETION_ENABLED = false;
const PAGE = 100;

/**
 * Email addresses in a header such as `"Ann" <ann@example.com>, bob@example.com`,
 * lower-cased. Display names are ignored, so a name that merely contains the
 * address does not count.
 */
function addressesIn(header) {
  if (!header) return [];
  return header.split(',').map((part) => {
    const angle = part.match(/<([^>]+)>/);
    return (angle ? angle[1] : part).trim().toLowerCase();
  });
}

/** Gate 2: the message was sent from or to the contact address, exactly. */
function isContactMessage(message) {
  return [message.getFrom(), message.getTo(), message.getCc()]
    .flatMap(addressesIn)
    .includes(ADDRESS);
}

function cutoffDate() {
  const cutoff = new Date();
  cutoff.setFullYear(cutoff.getFullYear() - RETENTION_YEARS);
  return cutoff;
}

/**
 * Every conversation that passes gates 1 to 3, with its contact messages and
 * whether it has expired (gate 4).
 */
function findContactConversations() {
  // Gate 1. The search only narrows the candidates; gate 2 decides per message.
  const query = `{label:${CONTACT_LABEL} from:${ADDRESS}} -label:${HOLD_LABEL} -in:trash`;
  const cutoff = cutoffDate();
  const conversations = [];
  for (let start = 0; ; start += PAGE) {
    const threads = GmailApp.search(query, start, PAGE);
    if (threads.length === 0) break;
    for (const thread of threads) {
      const messages = thread.getMessages().filter(isContactMessage);
      if (messages.length === 0) continue;
      const newest = messages.reduce((a, b) => (a.getDate() > b.getDate() ? a : b));
      conversations.push({ thread, messages, expired: newest.getDate() < cutoff });
    }
  }
  return conversations;
}

/**
 * Deletes nothing. Logs every conversation the script considers contact
 * correspondence and marks the ones it would delete today. Run it after setup
 * and whenever the filter or this script changes.
 */
function previewCorrespondence() {
  const conversations = findContactConversations();
  for (const { thread, messages, expired } of conversations) {
    const last = thread.getLastMessageDate().toISOString().slice(0, 10);
    console.log(
      `${expired ? 'WOULD DELETE' : 'keep        '} | last ${last} | ` +
        `${messages.length}/${thread.getMessageCount()} messages | ${thread.getFirstMessageSubject()}`,
    );
  }
  const expired = conversations.filter((c) => c.expired).length;
  console.log(
    `${conversations.length} contact conversation(s), ${expired} past ${RETENTION_YEARS} years. ` +
      `Nothing was deleted.`,
  );
}

/** Moves expired contact messages to the trash. Runs weekly once enabled. */
function deleteExpiredCorrespondence() {
  // Gate 5.
  if (!DELETION_ENABLED) {
    throw new Error(
      'Deletion is disabled. Run previewCorrespondence() first, then set DELETION_ENABLED.',
    );
  }
  let deleted = 0;
  for (const { messages, expired } of findContactConversations()) {
    if (!expired) continue;
    for (const message of messages) {
      message.moveToTrash();
      deleted += 1;
    }
  }
  console.log(`Moved ${deleted} expired contact message(s) to the trash.`);
}

/** Run once by hand after enabling deletion: schedules it every Monday at about 03:00. */
function installWeeklyTrigger() {
  if (!DELETION_ENABLED) {
    throw new Error('Enable deletion first, after a correct preview.');
  }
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
