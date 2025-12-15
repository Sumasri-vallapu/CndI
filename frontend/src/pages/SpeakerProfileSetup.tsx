import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import {
  getSpeakerProfile,
  updateSpeakerProfile,
  createPortfolioItem,
  createPricingPackage,
  publishProfile
} from '../utils/speakerApi';

const SpeakerProfileSetup = () => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [profileData, setProfileData] = useState<any>(null);
  const [successMessage, setSuccessMessage] = useState('');

  // Form state
  const [basicInfo, setBasicInfo] = useState({
    bio: '',
    expertise: '',
    speaking_topics: '',
    experience_years: 0,
    profile_image: '',
    location: '',
    languages: '',
    industry: '',
    website: '',
  });

  const [pricing, setPricing] = useState({
    pricing_type: 'hourly',
    hourly_rate: '',
    per_event_rate: '',
  });

  const [portfolioVideos, setPortfolioVideos] = useState<any[]>([]);
  const [portfolioImages, setPortfolioImages] = useState<string[]>([]);
  const [pastEvents, setPastEvents] = useState<any[]>([]);

  const [pricingPackages, setPricingPackages] = useState<any[]>([]);

  const totalSteps = 5;

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      console.log('🔍 Fetching speaker profile...');
      const data = await getSpeakerProfile();
      console.log('✅ Profile loaded:', data);
      setProfileData(data);

      // Pre-fill form with existing data
      setBasicInfo({
        bio: data.bio || '',
        expertise: data.expertise || '',
        speaking_topics: data.speaking_topics || '',
        experience_years: data.experience_years || 0,
        profile_image: data.profile_image || '',
        location: data.location || '',
        languages: data.languages || '',
        industry: data.industry || '',
        website: data.website || '',
      });

      setPricing({
        pricing_type: data.pricing_type || 'hourly',
        hourly_rate: data.hourly_rate || '',
        per_event_rate: data.per_event_rate || '',
      });

      setPortfolioVideos(data.portfolio_videos || []);
      setPortfolioImages(data.portfolio_images || []);
      setPastEvents(data.past_events || []);
    } catch (err: any) {
      console.error('❌ Error loading profile:', err);
      setError('Failed to load profile. Please try refreshing the page.');
    }
  };

  const handleNext = async () => {
    setError('');
    setSuccessMessage('');

    // Save current step data
    try {
      setLoading(true);

      if (currentStep === 1) {
        // Save basic info
        console.log('💾 Saving basic info...', basicInfo);
        const result = await updateSpeakerProfile(basicInfo);
        console.log('✅ Basic info saved:', result);
        setSuccessMessage('Basic information saved successfully!');
        setProfileData(result); // Update profile data with saved result
      } else if (currentStep === 2) {
        // Save pricing
        console.log('💾 Saving pricing...', pricing);
        const result = await updateSpeakerProfile(pricing);
        console.log('✅ Pricing saved:', result);
        setSuccessMessage('Pricing information saved successfully!');
        setProfileData(result);
      } else if (currentStep === 3) {
        // Save portfolio
        console.log('💾 Saving portfolio...');
        const result = await updateSpeakerProfile({
          portfolio_videos: portfolioVideos,
          portfolio_images: portfolioImages,
          past_events: pastEvents,
        });
        console.log('✅ Portfolio saved:', result);
        setSuccessMessage('Portfolio saved successfully!');
        setProfileData(result);
      } else if (currentStep === 4) {
        // Pricing packages are created separately
        // Just move to next step
      }

      // Clear success message after 3 seconds
      setTimeout(() => setSuccessMessage(''), 3000);

      if (currentStep < totalSteps) {
        setCurrentStep(currentStep + 1);
      }
    } catch (err: any) {
      console.error('❌ Save error:', err);
      setError(err.response?.data?.error || err.message || 'Failed to save');
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handlePublish = async () => {
    try {
      setLoading(true);
      const result = await publishProfile();
      alert(result.message);
      navigate('/speaker/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.message || err.response?.data?.error || 'Failed to publish profile');
    } finally {
      setLoading(false);
    }
  };

  const addVideo = () => {
    setPortfolioVideos([...portfolioVideos, { title: '', url: '', thumbnail_url: '', description: '' }]);
  };

  const updateVideo = (index: number, field: string, value: string) => {
    const updated = [...portfolioVideos];
    updated[index][field] = value;
    setPortfolioVideos(updated);
  };

  const removeVideo = (index: number) => {
    setPortfolioVideos(portfolioVideos.filter((_, i) => i !== index));
  };

  const addImage = () => {
    setPortfolioImages([...portfolioImages, '']);
  };

  const updateImage = (index: number, value: string) => {
    const updated = [...portfolioImages];
    updated[index] = value;
    setPortfolioImages(updated);
  };

  const removeImage = (index: number) => {
    setPortfolioImages(portfolioImages.filter((_, i) => i !== index));
  };

  const addPastEvent = () => {
    setPastEvents([...pastEvents, { title: '', organization: '', date: '', description: '', audience_size: '' }]);
  };

  const updatePastEvent = (index: number, field: string, value: string) => {
    const updated = [...pastEvents];
    updated[index][field] = value;
    setPastEvents(updated);
  };

  const removePastEvent = (index: number) => {
    setPastEvents(pastEvents.filter((_, i) => i !== index));
  };

  const addPricingPackage = () => {
    setPricingPackages([
      ...pricingPackages,
      {
        package_name: '',
        package_type: 'talk',
        description: '',
        price: '',
        duration_hours: '',
        includes_qa: true,
        includes_materials: false,
        includes_recording: false,
      },
    ]);
  };

  const updatePricingPackage = (index: number, field: string, value: any) => {
    const updated = [...pricingPackages];
    updated[index][field] = value;
    setPricingPackages(updated);
  };

  const removePricingPackage = (index: number) => {
    setPricingPackages(pricingPackages.filter((_, i) => i !== index));
  };

  const savePricingPackages = async () => {
    try {
      for (const pkg of pricingPackages) {
        if (pkg.package_name && pkg.price) {
          await createPricingPackage(pkg);
        }
      }
    } catch (err) {
      console.error('Error saving pricing packages:', err);
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return renderBasicInfoStep();
      case 2:
        return renderPricingStep();
      case 3:
        return renderPortfolioStep();
      case 4:
        return renderPricingPackagesStep();
      case 5:
        return renderPreviewStep();
      default:
        return null;
    }
  };

  const renderBasicInfoStep = () => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Step 1: Basic Information</h2>

      <div>
        <label className="block text-sm font-medium mb-2">Profile Image URL</label>
        <input
          type="url"
          value={basicInfo.profile_image}
          onChange={(e) => setBasicInfo({ ...basicInfo, profile_image: e.target.value })}
          className="w-full p-2 border rounded"
          placeholder="https://..."
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Bio *</label>
        <textarea
          value={basicInfo.bio}
          onChange={(e) => setBasicInfo({ ...basicInfo, bio: e.target.value })}
          className="w-full p-2 border rounded"
          rows={4}
          required
          placeholder="Tell us about yourself..."
          maxLength={1000}
        />
        <p className="text-sm text-gray-500 mt-1">{basicInfo.bio.length}/1000 characters</p>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Expertise *</label>
        <select
          value={basicInfo.expertise}
          onChange={(e) => setBasicInfo({ ...basicInfo, expertise: e.target.value })}
          className="w-full p-2 border rounded"
          required
        >
          <option value="">Select...</option>
          <option value="technology">Technology</option>
          <option value="healthcare">Healthcare</option>
          <option value="business">Business</option>
          <option value="education">Education</option>
          <option value="science">Science</option>
          <option value="arts">Arts & Culture</option>
          <option value="sports">Sports</option>
          <option value="government">Government</option>
          <option value="social">Social Issues</option>
          <option value="other">Other</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Speaking Topics *</label>
        <input
          type="text"
          value={basicInfo.speaking_topics}
          onChange={(e) => setBasicInfo({ ...basicInfo, speaking_topics: e.target.value })}
          className="w-full p-2 border rounded"
          placeholder="AI, Machine Learning, Leadership (comma-separated)"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Years of Experience *</label>
        <input
          type="number"
          value={basicInfo.experience_years}
          onChange={(e) => setBasicInfo({ ...basicInfo, experience_years: parseInt(e.target.value) })}
          className="w-full p-2 border rounded"
          min="0"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Location *</label>
        <input
          type="text"
          value={basicInfo.location}
          onChange={(e) => setBasicInfo({ ...basicInfo, location: e.target.value })}
          className="w-full p-2 border rounded"
          placeholder="City, State/Country"
          required
          maxLength={200}
        />
        <p className="text-sm text-gray-500 mt-1">{basicInfo.location.length}/200 characters</p>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Languages *</label>
        <input
          type="text"
          value={basicInfo.languages}
          onChange={(e) => setBasicInfo({ ...basicInfo, languages: e.target.value })}
          className="w-full p-2 border rounded"
          placeholder="English, Telugu, Hindi (comma-separated)"
          required
          maxLength={200}
        />
        <p className="text-sm text-gray-500 mt-1">{basicInfo.languages.length}/200 characters</p>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Industry</label>
        <input
          type="text"
          value={basicInfo.industry}
          onChange={(e) => setBasicInfo({ ...basicInfo, industry: e.target.value })}
          className="w-full p-2 border rounded"
          placeholder="e.g., Software Development"
          maxLength={100}
        />
        <p className="text-sm text-gray-500 mt-1">{basicInfo.industry.length}/100 characters</p>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Website</label>
        <input
          type="url"
          value={basicInfo.website}
          onChange={(e) => setBasicInfo({ ...basicInfo, website: e.target.value })}
          className="w-full p-2 border rounded"
          placeholder="https://yourwebsite.com"
        />
        <p className="text-sm text-gray-500 mt-1">Must be a valid URL starting with http:// or https://</p>
      </div>
    </div>
  );

  const renderPricingStep = () => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Step 2: Pricing</h2>

      <div>
        <label className="block text-sm font-medium mb-2">Pricing Type *</label>
        <select
          value={pricing.pricing_type}
          onChange={(e) => setPricing({ ...pricing, pricing_type: e.target.value })}
          className="w-full p-2 border rounded"
          required
        >
          <option value="hourly">Hourly Rate</option>
          <option value="per_event">Per Event</option>
          <option value="both">Both</option>
          <option value="package">Package Deals</option>
        </select>
      </div>

      {(pricing.pricing_type === 'hourly' || pricing.pricing_type === 'both') && (
        <div>
          <label className="block text-sm font-medium mb-2">Hourly Rate (₹) *</label>
          <input
            type="number"
            value={pricing.hourly_rate}
            onChange={(e) => setPricing({ ...pricing, hourly_rate: e.target.value })}
            className="w-full p-2 border rounded"
            min="0"
            step="100"
            required
          />
        </div>
      )}

      {(pricing.pricing_type === 'per_event' || pricing.pricing_type === 'both') && (
        <div>
          <label className="block text-sm font-medium mb-2">Base Per Event Rate (₹) *</label>
          <input
            type="number"
            value={pricing.per_event_rate}
            onChange={(e) => setPricing({ ...pricing, per_event_rate: e.target.value })}
            className="w-full p-2 border rounded"
            min="0"
            step="500"
            required
          />
        </div>
      )}

      <p className="text-sm text-gray-600">
        {pricing.pricing_type === 'package'
          ? 'You will set up pricing packages in the next step.'
          : 'These are starting rates. You can create detailed pricing packages in the next steps.'}
      </p>
    </div>
  );

  const renderPortfolioStep = () => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Step 3: Portfolio & Past Work</h2>

      {/* Videos */}
      <div>
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Portfolio Videos</h3>
          <button
            type="button"
            onClick={addVideo}
            className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
          >
            Add Video
          </button>
        </div>

        {portfolioVideos.map((video, index) => (
          <div key={index} className="border p-4 rounded mb-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                value={video.title}
                onChange={(e) => updateVideo(index, 'title', e.target.value)}
                placeholder="Video Title"
                className="p-2 border rounded"
              />
              <input
                type="url"
                value={video.url}
                onChange={(e) => updateVideo(index, 'url', e.target.value)}
                placeholder="YouTube/Vimeo URL"
                className="p-2 border rounded"
              />
              <input
                type="url"
                value={video.thumbnail_url}
                onChange={(e) => updateVideo(index, 'thumbnail_url', e.target.value)}
                placeholder="Thumbnail URL (optional)"
                className="p-2 border rounded"
              />
              <textarea
                value={video.description}
                onChange={(e) => updateVideo(index, 'description', e.target.value)}
                placeholder="Description"
                className="p-2 border rounded"
              />
            </div>
            <button
              type="button"
              onClick={() => removeVideo(index)}
              className="mt-2 text-red-600 hover:text-red-800"
            >
              Remove
            </button>
          </div>
        ))}
      </div>

      {/* Images */}
      <div>
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Portfolio Images</h3>
          <button
            type="button"
            onClick={addImage}
            className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
          >
            Add Image
          </button>
        </div>

        {portfolioImages.map((image, index) => (
          <div key={index} className="flex gap-2 mb-2">
            <input
              type="url"
              value={image}
              onChange={(e) => updateImage(index, e.target.value)}
              placeholder="Image URL"
              className="flex-1 p-2 border rounded"
            />
            <button
              type="button"
              onClick={() => removeImage(index)}
              className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
            >
              Remove
            </button>
          </div>
        ))}
      </div>

      {/* Past Events */}
      <div>
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Past Events</h3>
          <button
            type="button"
            onClick={addPastEvent}
            className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
          >
            Add Past Event
          </button>
        </div>

        {pastEvents.map((event, index) => (
          <div key={index} className="border p-4 rounded mb-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                value={event.title}
                onChange={(e) => updatePastEvent(index, 'title', e.target.value)}
                placeholder="Event Title"
                className="p-2 border rounded"
              />
              <input
                type="text"
                value={event.organization}
                onChange={(e) => updatePastEvent(index, 'organization', e.target.value)}
                placeholder="Organization"
                className="p-2 border rounded"
              />
              <input
                type="date"
                value={event.date}
                onChange={(e) => updatePastEvent(index, 'date', e.target.value)}
                className="p-2 border rounded"
              />
              <input
                type="number"
                value={event.audience_size}
                onChange={(e) => updatePastEvent(index, 'audience_size', e.target.value)}
                placeholder="Audience Size"
                className="p-2 border rounded"
              />
              <textarea
                value={event.description}
                onChange={(e) => updatePastEvent(index, 'description', e.target.value)}
                placeholder="Description"
                className="col-span-2 p-2 border rounded"
              />
            </div>
            <button
              type="button"
              onClick={() => removePastEvent(index)}
              className="mt-2 text-red-600 hover:text-red-800"
            >
              Remove
            </button>
          </div>
        ))}
      </div>
    </div>
  );

  const renderPricingPackagesStep = () => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Step 4: Pricing Packages (Optional)</h2>
      <p className="text-gray-600">Create tiered pricing packages for different types of engagements.</p>

      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold">Your Packages</h3>
        <button
          type="button"
          onClick={addPricingPackage}
          className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
        >
          Add Package
        </button>
      </div>

      {pricingPackages.map((pkg, index) => (
        <div key={index} className="border p-4 rounded">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text"
              value={pkg.package_name}
              onChange={(e) => updatePricingPackage(index, 'package_name', e.target.value)}
              placeholder="Package Name (e.g., 'Basic Talk')"
              className="p-2 border rounded"
            />
            <select
              value={pkg.package_type}
              onChange={(e) => updatePricingPackage(index, 'package_type', e.target.value)}
              className="p-2 border rounded"
            >
              <option value="talk">Talk/Presentation</option>
              <option value="workshop">Workshop</option>
              <option value="training">Training Session</option>
              <option value="keynote">Keynote Speech</option>
              <option value="panel">Panel Discussion</option>
              <option value="consultation">Consultation</option>
              <option value="custom">Custom Package</option>
            </select>
            <input
              type="number"
              value={pkg.price}
              onChange={(e) => updatePricingPackage(index, 'price', e.target.value)}
              placeholder="Price (₹)"
              className="p-2 border rounded"
            />
            <input
              type="number"
              value={pkg.duration_hours}
              onChange={(e) => updatePricingPackage(index, 'duration_hours', e.target.value)}
              placeholder="Duration (hours)"
              step="0.5"
              className="p-2 border rounded"
            />
            <textarea
              value={pkg.description}
              onChange={(e) => updatePricingPackage(index, 'description', e.target.value)}
              placeholder="What's included in this package?"
              className="col-span-2 p-2 border rounded"
              rows={3}
            />
            <div className="col-span-2 space-y-2">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={pkg.includes_qa}
                  onChange={(e) => updatePricingPackage(index, 'includes_qa', e.target.checked)}
                  className="mr-2"
                />
                Includes Q&A Session
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={pkg.includes_materials}
                  onChange={(e) => updatePricingPackage(index, 'includes_materials', e.target.checked)}
                  className="mr-2"
                />
                Includes Materials/Handouts
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={pkg.includes_recording}
                  onChange={(e) => updatePricingPackage(index, 'includes_recording', e.target.checked)}
                  className="mr-2"
                />
                Allows Recording
              </label>
            </div>
          </div>
          <button
            type="button"
            onClick={() => removePricingPackage(index)}
            className="mt-2 text-red-600 hover:text-red-800"
          >
            Remove Package
          </button>
        </div>
      ))}
    </div>
  );

  const renderPreviewStep = () => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Step 5: Review & Publish</h2>

      <div className="bg-blue-50 p-4 rounded">
        <h3 className="font-semibold mb-2">Profile Completion</h3>
        <p>Your profile is {profileData?.profile_completion_percentage || 0}% complete.</p>
        <p className="text-sm text-gray-600 mt-2">
          You need at least 70% completion to publish your profile.
        </p>
      </div>

      <div className="border-t pt-4">
        <h3 className="font-semibold mb-2">Review Your Information</h3>
        <div className="space-y-2 text-sm">
          <p><strong>Expertise:</strong> {basicInfo.expertise}</p>
          <p><strong>Experience:</strong> {basicInfo.experience_years} years</p>
          <p><strong>Location:</strong> {basicInfo.location}</p>
          <p><strong>Pricing Type:</strong> {pricing.pricing_type}</p>
          <p><strong>Portfolio Videos:</strong> {portfolioVideos.length}</p>
          <p><strong>Past Events:</strong> {pastEvents.length}</p>
          <p><strong>Pricing Packages:</strong> {pricingPackages.length}</p>
        </div>
      </div>

      <div className="bg-yellow-50 p-4 rounded">
        <h3 className="font-semibold mb-2">Before Publishing</h3>
        <ul className="list-disc list-inside text-sm space-y-1">
          <li>Make sure all information is accurate</li>
          <li>Your profile must be approved by admin</li>
          <li>Once published, hosts can find and book you</li>
        </ul>
      </div>

      <button
        onClick={handlePublish}
        disabled={loading}
        className="w-full py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400"
      >
        {loading ? 'Publishing...' : 'Publish My Profile'}
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#27465C]">
      {/* Navigation */}
      <nav className="w-full py-6 px-4 md:px-8 border-b border-white/10 bg-white/5 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <Link to="/speaker/dashboard" className="cursor-pointer">
            <div className="text-white text-3xl font-black">C&I</div>
            <div className="text-white/80 text-sm">Connect and Inspire</div>
          </Link>
          <button
            onClick={() => navigate('/speaker/dashboard')}
            className="flex items-center space-x-2 text-white hover:text-white/80 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="font-medium">Back to Dashboard</span>
          </button>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-black text-white mb-2">Profile Setup</h1>
          <p className="text-white/80">Complete your speaker profile to start receiving bookings</p>

          {/* User Verification Info */}
          {profileData?.user_info && (
            <div className="mt-4 bg-white/10 backdrop-blur-sm rounded-lg p-4 border border-white/20">
              <div className="flex items-center space-x-2 text-white">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                <span className="text-sm font-medium">Logged in as:</span>
              </div>
              <div className="mt-2 text-white/90">
                <p className="font-semibold">{profileData.user_info.email}</p>
                {profileData.user_info.full_name && (
                  <p className="text-sm">{profileData.user_info.full_name}</p>
                )}
                <p className="text-xs text-white/60 mt-1">Speaker ID: #{profileData.id}</p>
              </div>
            </div>
          )}
        </div>

        {/* Progress Bar */}
        <div className="mb-8 bg-white rounded-xl p-4 shadow-xl">
          <div className="flex justify-between mb-2">
            {[1, 2, 3, 4, 5].map((step) => (
              <div
                key={step}
                className={`w-1/5 h-2 ${
                  step <= currentStep ? 'bg-[#27465C]' : 'bg-gray-300'
                } ${step === 1 ? 'rounded-l' : ''} ${step === 5 ? 'rounded-r' : ''}`}
              />
            ))}
          </div>
          <p className="text-sm text-gray-600 text-center font-medium">
            Step {currentStep} of {totalSteps}
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 flex items-start">
            <span className="mr-2">❌</span>
            <span>{error}</span>
          </div>
        )}

        {/* Success Message */}
        {successMessage && (
          <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg text-green-700 flex items-start">
            <span className="mr-2">✅</span>
            <span>{successMessage}</span>
          </div>
        )}

        {/* Step Content */}
        <div className="bg-white p-8 rounded-2xl shadow-xl">
          {renderStepContent()}

          {/* Navigation Buttons */}
          <div className="flex justify-between mt-8 pt-6 border-t">
            <button
              onClick={handleBack}
              disabled={currentStep === 1}
              className="px-6 py-2 border-2 border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 font-medium transition-colors"
            >
              Back
            </button>

            {currentStep < totalSteps && (
              <button
                onClick={handleNext}
                disabled={loading}
                className="px-6 py-2 bg-[#27465C] text-white rounded-lg hover:bg-[#1e3a4a] disabled:bg-gray-400 font-medium transition-colors"
              >
                {loading ? 'Saving...' : 'Save & Continue'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SpeakerProfileSetup;
