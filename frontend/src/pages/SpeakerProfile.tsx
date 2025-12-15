import { useNavigate, useParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { ENDPOINTS } from '../utils/api';
import { Loader2, MapPin, Globe, Star, Clock, Calendar, MessageSquare, Bookmark } from 'lucide-react';

interface Speaker {
  id: number;
  user_name: string;
  user_email: string;
  bio: string;
  expertise: string;
  speaking_topics: string;
  experience_years: number;
  hourly_rate: number | null;
  availability_status: string;
  profile_image: string;
  website: string;
  social_media: any;
  average_rating: number;
  location: string;
  languages: string;
  industry: string;
}

export default function SpeakerProfile() {
  const navigate = useNavigate();
  const { speakerId } = useParams<{ speakerId: string }>();
  const [speaker, setSpeaker] = useState<Speaker | null>(null);
  const [similarSpeakers, setSimilarSpeakers] = useState<Speaker[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSpeaker = async () => {
      if (!speakerId) return;

      try {
        setLoading(true);
        const response = await fetch(ENDPOINTS.SPEAKER_DETAIL(parseInt(speakerId)));

        if (!response.ok) {
          throw new Error('Failed to fetch speaker');
        }

        const data = await response.json();
        setSpeaker(data);

        // Fetch similar speakers with same expertise
        if (data.expertise) {
          try {
            const similarResponse = await fetch(`${ENDPOINTS.SPEAKERS}?expertise=${data.expertise}`);
            if (similarResponse.ok) {
              const similarData = await similarResponse.json();
              // Filter out current speaker and limit to 3
              const filtered = (Array.isArray(similarData) ? similarData : similarData.results || [])
                .filter((s: Speaker) => s.id !== data.id)
                .slice(0, 3);
              setSimilarSpeakers(filtered);
            }
          } catch (err) {
            console.error('Error fetching similar speakers:', err);
          }
        }
      } catch (error) {
        console.error('Error fetching speaker:', error);
        setSpeaker(null);
      } finally {
        setLoading(false);
      }
    };

    fetchSpeaker();
  }, [speakerId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#27465C] to-[#1e3a4a] flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-white animate-spin" />
      </div>
    );
  }

  if (!speaker) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#27465C] to-[#1e3a4a] flex items-center justify-center">
        <div className="text-white text-xl">Speaker not found</div>
      </div>
    );
  }

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`w-5 h-5 ${i < Math.floor(rating) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`}
      />
    ));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#27465C] to-[#1e3a4a]">
      {/* Navigation */}
      <nav className="w-full py-4 px-4 md:px-8 border-b border-white/10 bg-white/5 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="cursor-pointer flex items-center gap-3" onClick={() => navigate('/')}>
            <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center">
              <span className="text-[#27465C] font-bold text-lg">C&I</span>
            </div>
            <div>
              <div className="text-white text-lg font-bold">Connect & Inspire</div>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/find-speaker')}
              className="text-white/90 hover:text-white font-medium text-sm transition-colors"
            >
              ← Back to Search
            </button>
            <button
              onClick={() => navigate('/host-login')}
              className="bg-white text-[#27465C] px-5 py-2 rounded-lg hover:bg-gray-100 transition-all font-semibold text-sm shadow-lg"
            >
              Sign in
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-4 py-8">
        {/* Profile Card */}
        <div className="bg-white rounded-2xl shadow-2xl p-8 mb-6">
          {/* Profile Photo - Centered */}
          <div className="flex flex-col items-center">
            {speaker.profile_image ? (
              <img
                src={speaker.profile_image}
                alt={speaker.user_name}
                className="w-32 h-32 rounded-full object-cover shadow-xl border-4 border-gray-100"
                onError={(e) => {
                  e.currentTarget.src = 'https://ui-avatars.com/api/?name=' + encodeURIComponent(speaker.user_name) + '&size=128&background=27465C&color=fff&bold=true';
                }}
              />
            ) : (
              <div className="w-32 h-32 rounded-full bg-gradient-to-br from-[#27465C] to-[#1e3a4a] flex items-center justify-center shadow-xl border-4 border-gray-100">
                <span className="text-white text-4xl font-bold">
                  {speaker.user_name.charAt(0).toUpperCase()}
                </span>
              </div>
            )}

            {/* Name and Title */}
            <h1 className="text-3xl font-bold text-gray-900 mt-6 text-center">{speaker.user_name}</h1>
            <h2 className="text-xl text-[#27465C] font-semibold mt-2 capitalize text-center">{speaker.expertise}</h2>

            {/* Action Buttons */}
            <div className="flex flex-wrap justify-center gap-3 mt-4 w-full max-w-2xl">
              <button
                onClick={() => navigate(`/send-request/${speaker.id}`)}
                className="bg-[#27465C] text-white font-semibold py-2.5 px-5 rounded-lg hover:bg-[#1e3a4a] transition-all duration-300 shadow-lg hover:shadow-xl text-sm"
              >
                Send Request
              </button>
              <button
                onClick={() => navigate(`/host/view-speaker-calendar/${speaker.id}`)}
                className="bg-white text-[#27465C] border-2 border-[#27465C] font-semibold py-2.5 px-5 rounded-lg hover:bg-[#27465C] hover:text-white transition-all duration-300 shadow-lg hover:shadow-xl text-sm"
              >
                View Calendar
              </button>
              <button className="flex items-center justify-center gap-2 bg-gray-100 text-gray-700 border-2 border-gray-200 font-semibold py-2.5 px-5 rounded-lg hover:bg-gray-200 hover:border-gray-300 transition-all duration-300 shadow-lg hover:shadow-xl text-sm">
                <Bookmark className="w-4 h-4" />
                Save
              </button>
            </div>

            <p className="text-gray-600 mt-4 text-center">{speaker.industry}</p>

            {/* Rating */}
            <div className="flex items-center gap-2 mt-4">
              <div className="flex">{renderStars(speaker.average_rating)}</div>
              <span className="text-gray-700 font-semibold">{speaker.average_rating.toFixed(1)}</span>
              <span className="text-gray-500 text-sm">(Rating)</span>
            </div>

            {/* About Section */}
            <div className="w-full max-w-3xl text-center mt-6">
              <p className="text-gray-700 leading-relaxed text-base">{speaker.bio}</p>
            </div>

            {/* Info Box */}
            <div className="mt-6 w-full max-w-2xl bg-gray-50 border-2 border-gray-200 rounded-xl p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {speaker.location && (
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <MapPin className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <div className="text-xs text-gray-500 font-medium">Location</div>
                      <div className="text-sm text-gray-900 font-semibold">{speaker.location}</div>
                    </div>
                  </div>
                )}
                {speaker.languages && (
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Globe className="w-5 h-5 text-purple-600" />
                    </div>
                    <div>
                      <div className="text-xs text-gray-500 font-medium">Languages</div>
                      <div className="text-sm text-gray-900 font-semibold">{speaker.languages}</div>
                    </div>
                  </div>
                )}
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Clock className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 font-medium">Experience</div>
                    <div className="text-sm text-gray-900 font-semibold">{speaker.experience_years}+ years</div>
                  </div>
                </div>
                {speaker.hourly_rate && (
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <span className="text-amber-600 font-bold text-lg">$</span>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500 font-medium">Hourly Rate</div>
                      <div className="text-sm text-gray-900 font-semibold">${speaker.hourly_rate}/hour</div>
                    </div>
                  </div>
                )}
                <div className="flex items-center gap-3 md:col-span-2">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    speaker.availability_status === 'available' ? 'bg-green-100' :
                    speaker.availability_status === 'busy' ? 'bg-yellow-100' :
                    'bg-red-100'
                  }`}>
                    <div className={`w-3 h-3 rounded-full ${
                      speaker.availability_status === 'available' ? 'bg-green-500' :
                      speaker.availability_status === 'busy' ? 'bg-yellow-500' :
                      'bg-red-500'
                    }`}></div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 font-medium">Availability Status</div>
                    <div className={`text-sm font-semibold capitalize ${
                      speaker.availability_status === 'available' ? 'text-green-700' :
                      speaker.availability_status === 'busy' ? 'text-yellow-700' :
                      'text-red-700'
                    }`}>{speaker.availability_status}</div>
                  </div>
                </div>

                {/* Speaking Topics */}
                <div className="md:col-span-2 pt-4 border-t border-gray-300">
                  <div className="text-xs text-gray-500 font-medium mb-3">Speaking Topics</div>
                  <div className="flex flex-wrap gap-2">
                    {speaker.speaking_topics.split(',').map((topic, index) => (
                      <span
                        key={index}
                        className="bg-[#27465C]/10 text-[#27465C] px-3 py-1.5 rounded-lg font-medium border border-[#27465C]/20 text-sm"
                      >
                        {topic.trim()}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Similar Speakers */}
        {similarSpeakers.length > 0 && (
          <div className="bg-white rounded-2xl shadow-xl p-6 max-w-2xl mx-auto">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Similar Speakers</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {similarSpeakers.map((similarSpeaker) => (
                <div
                  key={similarSpeaker.id}
                  onClick={() => navigate(`/speaker/${similarSpeaker.id}`)}
                  className="flex flex-col items-center cursor-pointer hover:bg-gray-50 p-4 rounded-lg transition-all border border-transparent hover:border-gray-200"
                >
                  <div className="w-16 h-16 rounded-full overflow-hidden bg-gray-200 flex-shrink-0 mb-3">
                    {similarSpeaker.profile_image ? (
                      <img
                        src={similarSpeaker.profile_image}
                        alt={similarSpeaker.user_name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xl font-bold bg-gradient-to-br from-[#27465C] to-[#1e3a4a] text-white">
                        {similarSpeaker.user_name.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className="text-center">
                    <div className="text-gray-900 font-semibold text-sm">{similarSpeaker.user_name}</div>
                    <div className="text-gray-600 text-xs capitalize mt-1">{similarSpeaker.expertise}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
