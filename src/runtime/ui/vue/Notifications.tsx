import { defineComponent } from 'vue';
import type { UIMessage } from '../UI.types.js';

interface NotificationsProps {
  messages: UIMessage[];
  dismiss: (id: string) => void;
}

export const Notifications = defineComponent(
  (props: NotificationsProps) => () => (
    <section class="igra-notifications" aria-label="Notifications">
      {props.messages.map((entry) => (
        <div
          key={entry.id}
          class={['igra-notification', `igra-notification-${entry.type}`]}
          role={entry.type === 'error' || entry.type === 'warning' ? 'alert' : 'status'}
          data-message-id={entry.id}
        >
          <span class="igra-notification-type">{entry.type}</span>
          <span class="igra-notification-message">{entry.message}</span>
          <button
            type="button"
            class="igra-notification-close"
            aria-label="Dismiss notification"
            onClick={() => props.dismiss(entry.id)}
          >
            {'\u00d7'}
          </button>
        </div>
      ))}
    </section>
  ),
  { name: 'IgraNotifications', props: ['messages', 'dismiss'] },
);
