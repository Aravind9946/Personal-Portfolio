import type { ReadStatus } from '@portfolio/shared';
import { Archive, Inbox, Mail, MailOpen, Reply, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ApiError, fallbackErrorMessage } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import { reasonLabels, readStatusLabels, sideLabels } from '../../lib/labels';
import type { ContactMessage } from '../../lib/types';
import { Button, buttonClasses, ConfirmDialog, Modal, useToast } from '../ui';
import { useMessageActions } from './use-message-actions';

/** One message (DESIGN.md §4.4 "detail drawer"). Opening a new message marks it read. */
export function MessageDrawer({
  message,
  onClose,
}: {
  message: ContactMessage | null;
  onClose: () => void;
}) {
  return (
    <Modal open={message !== null} title="Message" onClose={onClose} placement="right">
      {message && <DrawerBody key={message.id} initial={message} onClose={onClose} />}
    </Modal>
  );
}

function DrawerBody({ initial, onClose }: { initial: ContactMessage; onClose: () => void }) {
  const toast = useToast();
  const { setStatus, remove } = useMessageActions();
  const [message, setMessage] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const markedRead = useRef(false);

  const change = async (readStatus: ReadStatus, note?: string) => {
    setBusy(true);
    try {
      setMessage(await setStatus(message, readStatus));
      if (note) toast.success(note);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : fallbackErrorMessage);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (initial.readStatus !== 'new' || markedRead.current) return;
    markedRead.current = true;
    void change('read');
    // Only when the drawer first opens a new message.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const confirmDelete = async () => {
    setBusy(true);
    try {
      await remove(message);
      toast.success('Message deleted.');
      onClose();
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : fallbackErrorMessage);
      setBusy(false);
      setConfirming(false);
    }
  };

  const reply = `mailto:${message.senderEmail}?subject=${encodeURIComponent(
    `Re: ${reasonLabels[message.reasonForContact]}`,
  )}`;
  const facts: [string, string][] = [
    ['Email', message.senderEmail],
    ['Reason', reasonLabels[message.reasonForContact]],
    ['Side', sideLabels[message.interestedIn]],
    ['Received', formatDateTime(message.receivedAt)],
    ['Status', readStatusLabels[message.readStatus]],
    ...(message.senderBrowser ? [['Browser', message.senderBrowser] as [string, string]] : []),
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="t-card-title text-text">{message.senderName}</p>
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 t-small">
          {facts.map(([term, value]) => (
            <div key={term} className="contents">
              <dt className="text-subtle">{term}</dt>
              <dd className="break-words text-text">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <p className="rounded-md border border-border bg-surface-2 p-4 t-body-sm whitespace-pre-wrap text-text">
        {message.messageText}
      </p>
      <div className="flex flex-wrap gap-2">
        <a href={reply} className={buttonClasses({ variant: 'primary' })}>
          <Reply aria-hidden="true" className="size-4" strokeWidth={1.5} />
          Reply by email
        </a>
        {message.readStatus === 'read' && (
          <Button disabled={busy} onClick={() => void change('new', 'Marked as unread.')}>
            <Mail aria-hidden="true" className="size-4" strokeWidth={1.5} />
            Mark as unread
          </Button>
        )}
        {message.readStatus === 'new' && (
          <Button disabled={busy} onClick={() => void change('read')}>
            <MailOpen aria-hidden="true" className="size-4" strokeWidth={1.5} />
            Mark as read
          </Button>
        )}
        {message.readStatus === 'archived' ? (
          <Button disabled={busy} onClick={() => void change('read', 'Moved to the inbox.')}>
            <Inbox aria-hidden="true" className="size-4" strokeWidth={1.5} />
            Move to inbox
          </Button>
        ) : (
          <Button disabled={busy} onClick={() => void change('archived', 'Archived.')}>
            <Archive aria-hidden="true" className="size-4" strokeWidth={1.5} />
            Archive
          </Button>
        )}
        <Button
          variant="ghost"
          className="text-danger"
          disabled={busy}
          onClick={() => setConfirming(true)}
        >
          <Trash2 aria-hidden="true" className="size-4" strokeWidth={1.5} />
          Delete
        </Button>
      </div>
      <ConfirmDialog
        open={confirming}
        title="Delete this message?"
        message={`The message from ${message.senderName} will be deleted for good. This can't be undone.`}
        confirmLabel="Delete"
        destructive
        busy={busy}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setConfirming(false)}
      />
    </div>
  );
}
