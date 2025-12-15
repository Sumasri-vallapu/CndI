import { useNavigate } from 'react-router-dom';
import { useEffect, useState, useRef } from 'react';
import { User, Settings, LogOut, ChevronDown } from 'lucide-react';

// Using local images from public folder - expanded pool
const allSpeakerImages = [
  "/img1.png",
  "/img2.png",
  "/img3.png",
  "/img4.png",
  "/img5.png",
  "/img6.png",
  "/img7.png",
  "/Img8.jpeg",
  "/img10.jpg",
  "/img11.jpg",
  "/img12.jpg",
];

export default function Home() {
  const navigate = useNavigate();
  const [isVisible, setIsVisible] = useState(false);
  const imagesPerView = 7;
  const [startIndex, setStartIndex] = useState(0);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [userName, setUserName] = useState('');
  const [userRole, setUserRole] = useState('');
  const profileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIsVisible(true);
  }, []);

  // Get user info and handle click outside for profile menu
  useEffect(() => {
    const role = localStorage.getItem('userType') || localStorage.getItem('userRole');
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    setUserRole(role || '');
    setUserName(user.name || user.first_name || user.email?.split('@')[0] || 'User');

    const handleClickOutside = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setShowProfileMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Slide window every 4.5 seconds - moves from left to right with infinite loop (10% faster)
  useEffect(() => {
    const interval = setInterval(() => {
      setStartIndex((prev) => {
        // Move left to right (decrement to show images moving from left)
        const nextIndex = prev - 1;
        // Smooth infinite loop: wrap to end maintaining smooth transition
        if (nextIndex < 0) {
          return allSpeakerImages.length - 1;
        }
        return nextIndex;
      });
    }, 4500);

    return () => clearInterval(interval);
  }, []);

  // Get size and position styling for each position (3D convex/arc style)
  const getPositionStyle = (position: number) => {
    // Center position (3) is largest, edges are smallest
    const sizeScale = [0.55, 0.7, 0.85, 1, 0.85, 0.7, 0.55];
    const scale = sizeScale[position];

    // 3D rotation for depth effect (rotate Y-axis)
    const rotateY = [40, 25, 10, 0, -10, -25, -40];

    // Translate Z for depth (move center forward)
    const translateZ = [-60, -30, -10, 0, -10, -30, -60];

    // Translate X for horizontal spacing
    const translateX = [-15, -8, -3, 0, 3, 8, 15];

    // Calculate margin top for arc effect
    const marginTopValues = [70, 45, 20, 0, 20, 45, 70];

    return {
      width: `clamp(${60 * scale}px, ${13 * scale}vw, ${150 * scale}px)`,
      height: `clamp(${80 * scale}px, ${17 * scale}vw, ${190 * scale}px)`,
      marginTop: `clamp(${marginTopValues[position] * 0.5}px, ${marginTopValues[position] * 0.15}vw, ${marginTopValues[position]}px)`,
      transform: `
        perspective(1200px)
        rotateY(${rotateY[position]}deg)
        translateZ(${translateZ[position]}px)
        translateX(${translateX[position]}%)
        scale(${position === 3 ? 1.05 : 1})
      `,
      zIndex: Math.round((1 - Math.abs(position - 3) / 3) * 10),
    };
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate('/');
  };

  const handleViewProfile = () => {
    setShowProfileMenu(false);
    if (userRole === 'speaker') {
      navigate('/speaker/profile/setup');
    } else if (userRole === 'host') {
      navigate('/host/profile/edit');
    }
  };

  const handleDashboard = () => {
    setShowProfileMenu(false);
    if (userRole === 'speaker') {
      navigate('/speaker/dashboard');
    } else if (userRole === 'host') {
      navigate('/host/dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-[#27465C] flex flex-col font-['Roboto']">
      {/* Navigation */}
      <nav className={`relative z-50 w-full py-3 px-4 md:px-8 transition-all duration-700 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4'}`}>
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="cursor-pointer" onClick={() => navigate('/')}>
            <div className="text-white text-2xl font-bold">C&I</div>
            <div className="text-white text-xs">Connect and Inspire</div>
          </div>
          <div className="hidden md:flex items-center gap-6">
            <button onClick={() => navigate('/home')} className="text-white hover:opacity-80 text-sm">Home</button>
            <button onClick={() => navigate('/about')} className="text-white hover:opacity-80 text-sm">About Us</button>
            <button onClick={() => navigate('/contact')} className="text-white hover:opacity-80 text-sm">Contact us</button>
            {/* Show compact profile menu if logged in, otherwise show login buttons */}
            {localStorage.getItem('access_token') ? (
              <div className="relative" ref={profileMenuRef}>
                <button
                  onClick={() => setShowProfileMenu(!showProfileMenu)}
                  className="flex items-center space-x-1.5 hover:bg-white/10 rounded-lg px-2 py-1.5 transition-colors"
                >
                  <div className="w-6 h-6 bg-white rounded-full flex items-center justify-center">
                    <User className="w-3.5 h-3.5 text-[#27465C]" />
                  </div>
                  <span className="text-white font-medium text-sm">{userName}</span>
                  <ChevronDown className={`w-3.5 h-3.5 text-white transition-transform ${showProfileMenu ? 'rotate-180' : ''}`} />
                </button>

                {showProfileMenu && (
                  <div className="absolute right-0 mt-2 w-44 bg-white rounded-lg shadow-xl border border-gray-200 py-1 z-50">
                    <div className="px-3 py-2 border-b border-gray-100">
                      <p className="text-xs font-medium text-black capitalize truncate">{userName}</p>
                      <p className="text-[10px] text-gray-500 mt-0.5 capitalize">
                        {userRole} Account
                      </p>
                    </div>

                    <button
                      onClick={handleDashboard}
                      className="w-full px-3 py-1.5 text-left text-xs text-gray-700 hover:bg-gray-50 flex items-center space-x-1.5"
                    >
                      <User className="w-3 h-3" />
                      <span>Dashboard</span>
                    </button>

                    <button
                      onClick={handleViewProfile}
                      className="w-full px-3 py-1.5 text-left text-xs text-gray-700 hover:bg-gray-50 flex items-center space-x-1.5"
                    >
                      <Settings className="w-3 h-3" />
                      <span>Profile Settings</span>
                    </button>

                    <div className="border-t border-gray-100 my-0.5"></div>

                    <button
                      onClick={handleLogout}
                      className="w-full px-3 py-1.5 text-left text-xs text-red-600 hover:bg-red-50 flex items-center space-x-1.5"
                    >
                      <LogOut className="w-3 h-3" />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <button
                  onClick={() => navigate('/host-login')}
                  className="bg-white text-black px-4 py-1.5 rounded hover:bg-gray-100 transition-all font-medium text-sm"
                >
                  Host Sign in
                </button>
                <button
                  onClick={() => navigate('/speaker-login')}
                  className="bg-white text-black px-4 py-1.5 rounded hover:bg-gray-100 transition-all font-medium text-sm"
                >
                  Speaker Sign in
                </button>
              </div>
            )}
          </div>
          {/* Mobile Menu Button */}
          <div className="md:hidden">
            <button
              onClick={() => navigate('/host-login')}
              className="bg-white text-black px-4 py-1.5 rounded hover:bg-gray-100 transition-all font-medium text-sm"
            >
              Sign in
            </button>
          </div>
        </div>
      </nav>

      {/* Speaker Images Row - 3D Convex Carousel */}
      <div
        className="w-full flex justify-center items-center mt-8 mb-8 px-4 overflow-hidden"
        style={{
          minHeight: '200px'
        }}
      >
        <div
          className="flex justify-center items-end gap-1 sm:gap-2 relative"
          style={{
            perspective: '1500px',
            perspectiveOrigin: 'center center',
            transformStyle: 'preserve-3d',
            maxWidth: '100%'
          }}
        >
        {/* Render all images and animate their positions */}
        {allSpeakerImages.map((src, imageIdx) => {
          // Calculate the visual position with wrapping for infinite loop
          let relativePosition = imageIdx - startIndex;

          // Handle wrapping: if image is behind startIndex, wrap it to the front
          if (relativePosition < 0) {
            relativePosition = allSpeakerImages.length + relativePosition;
          }

          // Handle forward wrapping: if position goes beyond array length
          if (relativePosition >= allSpeakerImages.length) {
            relativePosition = relativePosition - allSpeakerImages.length;
          }

          // Determine if this image should be visible (only show 7 images)
          const shouldShow = relativePosition >= 0 && relativePosition < imagesPerView;

          if (!shouldShow) return null;

          const positionStyle = getPositionStyle(relativePosition);

          // Calculate distance from center for shadow intensity
          const distanceFromCenter = Math.abs(relativePosition - 3);

          return (
            <div
              key={imageIdx}
              className={`rounded-xl overflow-hidden hover:scale-105 cursor-pointer relative ${isVisible ? 'opacity-100' : 'opacity-0'}`}
              style={{
                ...positionStyle,
                order: relativePosition,
                transition: 'all 2.25s cubic-bezier(0.4, 0, 0.2, 1)',
                transformStyle: 'preserve-3d',
                boxShadow: relativePosition === 3
                  ? '0 25px 50px rgba(0,0,0,0.6), 0 10px 20px rgba(0,0,0,0.4)'
                  : `0 ${15 - distanceFromCenter * 3}px ${30 - distanceFromCenter * 5}px rgba(0,0,0,0.7)`,
                border: relativePosition === 3 ? '3px solid rgba(255,255,255,0.3)' : '2px solid rgba(255,255,255,0.1)',
              }}
              onClick={() => navigate('/find-speaker')}
            >
              <img
                src={src}
                alt={`Speaker ${imageIdx + 1}`}
                className="object-cover w-full h-full"
                style={{
                  filter: relativePosition === 3 ? 'brightness(1.15) contrast(1.1)' : 'brightness(0.95) contrast(1)',
                }}
              />
              {/* Gradient overlay for depth and shadow */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: relativePosition === 3
                    ? 'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0.1) 100%)'
                    : `linear-gradient(to bottom, rgba(0,0,0,${0.15 + distanceFromCenter * 0.08}) 0%, rgba(0,0,0,${0.25 + distanceFromCenter * 0.1}) 100%)`,
                }}
              />
              {/* Highlight on center image */}
              {relativePosition === 3 && (
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: 'radial-gradient(circle at center, rgba(255,255,255,0.15) 0%, transparent 70%)',
                  }}
                />
              )}
            </div>
          );
        })}
        </div>
      </div>

      {/* Main Content */}
      <div className={`flex flex-col items-center text-center px-4 mb-8 transition-all duration-700 delay-300 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
        <div className="text-white font-normal text-base md:text-lg mb-6 max-w-2xl">
          Access 10,000+ expert speakers across every industry.
        </div>
        <div className="flex flex-col sm:flex-row gap-3 mb-8 w-full max-w-md">
          <button
            onClick={() => navigate('/find-speaker')}
            className="w-full sm:flex-1 rounded-lg px-4 py-2 bg-white text-black font-medium text-sm shadow-md hover:bg-gray-100 transition-all hover:shadow-lg"
          >
            Find your next guest
          </button>
          <button
            onClick={() => navigate('/speaker-signup')}
            className="w-full sm:flex-1 rounded-lg px-4 py-2 bg-white text-black font-medium text-sm shadow-md hover:bg-gray-100 transition-all hover:shadow-lg"
          >
            Get discovered as a speaker
          </button>
        </div>
      </div>

      {/* Testimonials */}
      <div className={`flex flex-col md:flex-row justify-center gap-8 px-4 md:-mt-6 mb-8 transition-all duration-700 delay-700 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
        <div className="text-white text-base max-w-md text-center md:text-left transform transition-all duration-300 hover:scale-105">
          <span className="italic">"Easiest way to find inspiring speakers for our annual summit!"</span>
          <br />
          <span className="font-medium">— Event Host, 2025</span>
        </div>
        <div className="text-white text-base max-w-md text-center md:text-left transform transition-all duration-300 hover:scale-105">
          <span className="italic">"I connected with amazing events and grew my network."</span>
          <br />
          <span className="font-medium">— Guest Speaker</span>
        </div>
      </div>

    </div>
  );
}