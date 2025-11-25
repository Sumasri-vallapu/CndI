import { useState } from 'react';
import { hostApi } from '../utils/hostApi';

interface EventRatingModalProps {
  event: any;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const EventRatingModal = ({ event, isOpen, onClose, onSuccess }: EventRatingModalProps) => {
  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState('');
  const [wouldRecommend, setWouldRecommend] = useState(true);
  const [communicationRating, setCommunicationRating] = useState(5);
  const [contentQualityRating, setContentQualityRating] = useState(5);
  const [professionalismRating, setProfessionalismRating] = useState(5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async () => {
    setError('');

    if (rating < 1 || rating > 5) {
      setError('Please provide a rating between 1 and 5');
      return;
    }

    setLoading(true);

    try {
      await hostApi.submitEventRating(
        event.id,
        rating,
        feedback,
        wouldRecommend,
        communicationRating,
        contentQualityRating,
        professionalismRating
      );

      alert('Rating submitted successfully!');
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to submit rating');
    } finally {
      setLoading(false);
    }
  };

  const StarRating = ({ value, onChange, label }: { value: number; onChange: (val: number) => void; label: string }) => (
    <div className="mb-4">
      <label className="block text-sm font-medium mb-2">{label}</label>
      <div className="flex gap-2">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            className="text-2xl focus:outline-none"
          >
            {star <= value ? '⭐' : '☆'}
          </button>
        ))}
        <span className="ml-2 text-gray-600">{value}/5</span>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-lg p-6 max-w-2xl w-full my-8">
        <h3 className="text-xl font-bold mb-4">Rate Your Experience</h3>

        <div className="mb-4 p-3 bg-blue-50 rounded">
          <p className="text-gray-700">
            <strong>Event:</strong> {event.title}
          </p>
          <p className="text-gray-700">
            <strong>Speaker:</strong> {event.speaker_name}
          </p>
        </div>

        <StarRating value={rating} onChange={setRating} label="Overall Rating *" />

        <StarRating value={communicationRating} onChange={setCommunicationRating} label="Communication" />

        <StarRating value={contentQualityRating} onChange={setContentQualityRating} label="Content Quality" />

        <StarRating value={professionalismRating} onChange={setProfessionalismRating} label="Professionalism" />

        <div className="mb-4">
          <label className="block text-sm font-medium mb-2">
            Detailed Feedback
          </label>
          <textarea
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            className="w-full p-2 border rounded"
            rows={4}
            placeholder="Share your experience with this speaker..."
          />
        </div>

        <div className="mb-6">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={wouldRecommend}
              onChange={(e) => setWouldRecommend(e.target.checked)}
              className="w-4 h-4"
            />
            <span className="text-sm font-medium">I would recommend this speaker to others</span>
          </label>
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
            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400"
          >
            {loading ? 'Submitting...' : 'Submit Rating'}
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

export default EventRatingModal;
