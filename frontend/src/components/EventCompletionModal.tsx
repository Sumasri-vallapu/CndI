import { useState } from 'react';
import { hostApi } from '../utils/hostApi';
import { markEventComplete } from '../utils/speakerApi';

interface EventCompletionModalProps {
  event: any;
  userRole: 'host' | 'speaker';
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const EventCompletionModal = ({ event, userRole, isOpen, onClose, onSuccess }: EventCompletionModalProps) => {
  const [completionNotes, setCompletionNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async () => {
    setError('');
    setLoading(true);

    try {
      if (userRole === 'host') {
        await hostApi.markEventComplete(event.id, completionNotes);
      } else {
        await markEventComplete(event.id, completionNotes);
      }

      alert('Event marked as completed successfully!');
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to mark event as complete');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg p-6 max-w-md w-full">
        <h3 className="text-xl font-bold mb-4">Mark Event as Completed</h3>

        <div className="mb-4">
          <p className="text-gray-700 mb-2">
            <strong>Event:</strong> {event.title}
          </p>
          <p className="text-gray-700 mb-2">
            <strong>Date:</strong> {new Date(event.event_date).toLocaleDateString()}
          </p>
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium mb-2">
            Completion Notes (Optional)
          </label>
          <textarea
            value={completionNotes}
            onChange={(e) => setCompletionNotes(e.target.value)}
            className="w-full p-2 border rounded"
            rows={4}
            placeholder="Add any notes about how the event went..."
          />
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
            {error}
          </div>
        )}

        <div className="flex gap-2">
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="flex-1 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:bg-gray-400"
          >
            {loading ? 'Marking Complete...' : 'Confirm Completion'}
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 border rounded hover:bg-gray-50"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default EventCompletionModal;
