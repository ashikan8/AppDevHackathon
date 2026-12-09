import { useState, useEffect } from 'react';
import { useAuth } from '../accounts/auth';
import { updateAvailability, getReportSummary } from './api';
import type { Availability, ReportSummary } from './api';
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
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [reportError, setReportError] = useState('');
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let cancelled = false;

    setSummary(null);
    setReportError('');

    if (user) {
      getReportSummary(postId)
        .then((data) => {
          if (!cancelled) setSummary(data);
        })
        .catch(() => {
          if (!cancelled) {
            setReportError('Could not load student reports.');
          }
        });
    }

    return () => {
      cancelled = true;
    };
  }, [postId, user, refresh]);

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

      <div className="student-feedback">
        <h3>Student feedback</h3>

        {reportError && <p role="alert">{reportError}</p>}

        {!summary && !reportError && user && (
          <p>Loading student reports...</p>
        )}

        {!user && <p>Sign in to view reports.</p>}

        {summary && (
          <>
            <div className="feedback-counts">
              <div className="feedback-available">
                <strong>{summary.available}</strong>
                <span>Still plenty</span>
              </div>

              <div className="feedback-low">
                <strong>{summary.low}</strong>
                <span>Running low</span>
              </div>

              <div className="feedback-gone">
                <strong>{summary.gone}</strong>
                <span>All gone</span>
              </div>
            </div>

            <p>
              {summary.total === 0
                ? 'No student reports yet.'
                : `${summary.total} student reports`}
            </p>
          </>
        )}

        <small>
          Advisory feedback only. Reports may be outdated.
          Organizers control official availability.
        </small>

        <button
          type="button"
          disabled={!user}
          onClick={() => setRefresh((value) => value + 1)}
        >
          Refresh reports
        </button>
      </div>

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