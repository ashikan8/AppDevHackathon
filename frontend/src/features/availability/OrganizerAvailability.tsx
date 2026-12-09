import { useState } from 'react';
import { useAuth } from '../accounts/auth';
import { updateAvailability } from './api';
import type { Availability } from './api';
import './availability.css';

interface Props {
  postId: string;
  availability: Availability;
  onUpdated: (status: Availability) => void;
}

export default function OrganizerAvailability({
  postId,
  availability,
  onUpdated,
}: Props) {
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  async function handleUpdate(status: Availability) {
    setSaving(true);
    setMessage('');

    try {
      await updateAvailability(postId, status);
      onUpdated(status);
      setMessage('Availability updated!');
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Could not update availability.'
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="organizer-availability">
      <h3>Update food status</h3>
      <p>Current status: <strong>{availability}</strong></p>

      <div className="report-buttons">
        <button
          type="button"
          disabled={saving || !user}
          onClick={() => handleUpdate('available')}
        >
          Available
        </button>

        <button
          type="button"
          disabled={saving || !user}
          onClick={() => handleUpdate('low')}
        >
          Running low
        </button>

        <button
          type="button"
          disabled={saving || !user}
          onClick={() => handleUpdate('gone')}
        >
          All gone
        </button>
      </div>

      <p role="status">{message}</p>
    </div>
  );
}