import { useState } from 'react';
import { useAuth } from '../accounts/auth';
import type { FoodPost } from '../posts/types';
import { reportAvailability } from './api';
import type { Availability } from './api';
import './availability.css';

export default function PostAvailability({
  post,
  demo = false,
}: {
  post: FoodPost;
  demo?: boolean;
}) {
  const { user } = useAuth();

  const [report, setReport] =
    useState<Availability | null>(null);

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const expired = Date.parse(post.expires_at) <= Date.now();
  const upcoming = Date.parse(post.starts_at) > Date.now();

  async function handleReport(status: Availability) {
    if (demo) {
      setReport(status);
      setMessage('Demo report only — not saved.');
      return;
    }

    if (!user) {
      setMessage('Please sign in to report food availability.');
      return;
    }

    setSaving(true);
    setMessage('');

    try {
      await reportAvailability(post.id, status);
      setReport(status);
      setMessage('Thanks for helping your fellow Terps!');
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Could not submit report. Try again.'
      );
    } finally {
      setSaving(false);
    }
  }

  if (expired || upcoming || post.availability === 'gone') {
    return null;
  }

  return (
    <div className="post-availability">
      <div className="student-report">
        <p><strong>Still got food?</strong></p>
        <small>Help your fellow Terps out.</small>

        <div className="report-buttons">
          <button
            type="button"
            disabled={saving}
            onClick={() => handleReport('available')}
          >
            Still plenty!
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleReport('low')}
          >
            Running low
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleReport('gone')}
          >
            All gone
          </button>
        </div>

        {report && (
          <p>
            {demo ? 'Demo selection' : 'Your submitted report'}: {report}
          </p>
        )}

        <p role="status">{message}</p>

        <small>
          Student reports are advisory.
          Official availability is managed by the organizer.
        </small>
      </div>
    </div>
  );
}