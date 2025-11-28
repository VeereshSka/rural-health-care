
import React, { useState, useEffect } from 'react';
import { clearManualLocation, getManualLocation, saveManualLocation } from '../lib/locationSync';
import { getActiveCitizenAccount } from '../lib/citizenAccounts';

interface Location {
  latitude: number;
  longitude: number;
}

interface SavedLocation extends Location {
  name: string;
  isManual: boolean;
}

const MyLocation: React.FC = () => {
  const [location, setLocation] = useState<Location | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [addressLoading, setAddressLoading] = useState(false);
  const [isManualLocation, setIsManualLocation] = useState(false);
  const [ownerId] = useState<string | undefined>(() => {
    const active = getActiveCitizenAccount();
    return active?.email?.toLowerCase() || active?.id;
  });
  
  // Manual location states
  const [showManualInput, setShowManualInput] = useState(false);
  const [manualCity, setManualCity] = useState('');
  const [citySearching, setCitySearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Load saved location or get GPS location
  useEffect(() => {
    const savedLocation = getManualLocation(ownerId);
    if (savedLocation) {
      const parsed: SavedLocation = {
        latitude: savedLocation.latitude,
        longitude: savedLocation.longitude,
        name: savedLocation.name,
        isManual: true,
      };
      setLocation({ latitude: parsed.latitude, longitude: parsed.longitude });
      setAddress(parsed.name);
      setIsManualLocation(true);
      setLoading(false);
    } else {
      getGPSLocation();
    }
  }, [ownerId]);

  const getGPSLocation = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setIsManualLocation(false);
    clearManualLocation();

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        setError(null);
        setLoading(false);
        const newLocation = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
        setLocation(newLocation);
        
        // Fetch address using OpenStreetMap
        await fetchAddressFromCoords(newLocation.latitude, newLocation.longitude);
      },
      (err) => {
        setLoading(false);
        switch (err.code) {
          case err.PERMISSION_DENIED:
            setError("Location access was denied. Please enable it in your browser settings or set location manually.");
            break;
          case err.POSITION_UNAVAILABLE:
            setError("Location information is unavailable. Please set location manually.");
            break;
          case err.TIMEOUT:
            setError("The request to get user location timed out. Please set location manually.");
            break;
          default:
            setError("An unknown error occurred. Please set location manually.");
            break;
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  // Fetch address from coordinates using OpenStreetMap Nominatim
  const fetchAddressFromCoords = async (lat: number, lon: number) => {
    setAddressLoading(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`,
        { headers: { 'User-Agent': 'RuralHealthCare/1.0' } }
      );
      const data = await response.json();
      if (data.display_name) {
        setAddress(data.display_name);
      } else {
        setAddress("Address not found");
      }
    } catch (e) {
      setAddress("Could not fetch address.");
    } finally {
      setAddressLoading(false);
    }
  };

  // Search for city and set as manual location
  const searchAndSetCity = async (cityName: string) => {
    if (!cityName.trim()) return;
    
    setCitySearching(true);
    setSearchError(null);
    
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(cityName)}&limit=1`,
        { headers: { 'User-Agent': 'RuralHealthCare/1.0' } }
      );
      const data = await response.json();
      
      if (data.length > 0) {
        const { lat, lon, display_name } = data[0];
        const newLocation: SavedLocation = {
          latitude: parseFloat(lat),
          longitude: parseFloat(lon),
          name: display_name,
          isManual: true
        };
        
        setLocation({ latitude: newLocation.latitude, longitude: newLocation.longitude });
        setAddress(display_name);
        setIsManualLocation(true);
        setShowManualInput(false);
        setManualCity('');
        setError(null);
        
        saveManualLocation({ latitude: newLocation.latitude, longitude: newLocation.longitude, name: newLocation.name, isManual: true, ownerId });
      } else {
        setSearchError('City not found. Please try a different name (e.g., "Mangalore, Karnataka").');
      }
    } catch (err) {
      console.error('City search error:', err);
      setSearchError('Failed to search for city. Please try again.');
    } finally {
      setCitySearching(false);
    }
  };

  const handleClearManualLocation = () => {
    clearManualLocation();
    setIsManualLocation(false);
    setAddress(null);
    getGPSLocation();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h2 className="text-3xl font-bold text-gray-800 dark:text-white">My Location</h2>
        <div className="flex gap-2">
          {isManualLocation && (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300">
              <span className="w-2 h-2 bg-blue-500 rounded-full mr-2"></span>
              Manual Location
            </span>
          )}
          {!isManualLocation && location && (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 dark:bg-green-900/50 text-green-700 dark:text-green-300">
              <span className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></span>
              GPS Active
            </span>
          )}
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 p-6 sm:p-8 rounded-xl shadow-md">
        {/* Manual Location Setting Panel */}
        <div className="mb-6">
          <button
            onClick={() => setShowManualInput(!showManualInput)}
            className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 font-medium rounded-lg transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
            </svg>
            {showManualInput ? 'Hide Location Settings' : 'Set Location Manually'}
          </button>
        </div>

        {showManualInput && (
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-6 mb-6">
            <h3 className="text-lg font-semibold text-blue-800 dark:text-blue-300 mb-2">Set Your Location Manually</h3>
            <p className="text-sm text-blue-600 dark:text-blue-400 mb-4">
              Enter your city, town, or complete address. Your location will be saved for future visits.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-3 mb-4">
              <input
                type="text"
                value={manualCity}
                onChange={(e) => setManualCity(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !citySearching && searchAndSetCity(manualCity)}
                placeholder="e.g., Mangalore, Karnataka, India"
                className="flex-1 p-3 bg-white dark:bg-gray-700 border border-blue-300 dark:border-blue-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                onClick={() => searchAndSetCity(manualCity)}
                disabled={citySearching || !manualCity.trim()}
                className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-3 rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {citySearching ? (
                  <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                ) : 'Set Location'}
              </button>
            </div>

            {searchError && (
              <p className="text-red-600 dark:text-red-400 text-sm mb-4">{searchError}</p>
            )}

            {/* Quick City Buttons */}
            <div className="flex flex-wrap gap-2">
              <span className="text-sm text-blue-700 dark:text-blue-300 mr-2">Quick Select:</span>
              {['Mangalore', 'Bangalore', 'Udupi', 'Mysore', 'Hubli'].map((city) => (
                <button
                  key={city}
                  onClick={() => { setManualCity(city); searchAndSetCity(city); }}
                  className="text-sm bg-blue-100 dark:bg-blue-800/50 text-blue-700 dark:text-blue-300 px-3 py-1 rounded-full hover:bg-blue-200 dark:hover:bg-blue-700/50 transition-colors"
                >
                  {city}
                </button>
              ))}
            </div>

            {isManualLocation && (
              <div className="mt-4 pt-4 border-t border-blue-200 dark:border-blue-700">
                <button
                  onClick={handleClearManualLocation}
                  className="text-sm text-blue-700 dark:text-blue-300 hover:text-blue-900 dark:hover:text-blue-100 flex items-center"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                  </svg>
                  Switch back to GPS location
                </button>
              </div>
            )}
          </div>
        )}

        {loading ? (
          <div className="text-center py-10">
            <svg className="animate-spin h-10 w-10 text-sky-500 mx-auto mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <p className="text-gray-500 dark:text-gray-400">Getting your location...</p>
          </div>
        ) : error && !location ? (
          <div className="text-center py-10 bg-yellow-50 dark:bg-yellow-900/30 rounded-lg">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-yellow-500 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <h3 className="text-xl font-semibold text-yellow-700 dark:text-yellow-300">Location Not Available</h3>
            <p className="text-yellow-600 dark:text-yellow-400 mt-2 mb-4">{error}</p>
            <button
              onClick={() => setShowManualInput(true)}
              className="bg-yellow-500 hover:bg-yellow-600 text-white px-6 py-2 rounded-lg font-medium"
            >
              Set Location Manually
            </button>
          </div>
        ) : location ? (
          <div className="space-y-8">
            {/* Map Preview */}
            <div>
              <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-300 mb-2">Location Map</h3>
              <div className="bg-gray-100 dark:bg-gray-700 rounded-xl overflow-hidden" style={{ height: '300px' }}>
                <iframe
                  title="Location Map"
                  width="100%"
                  height="100%"
                  frameBorder="0"
                  src={`https://www.openstreetmap.org/export/embed.html?bbox=${location.longitude - 0.02}%2C${location.latitude - 0.02}%2C${location.longitude + 0.02}%2C${location.latitude + 0.02}&layer=mapnik&marker=${location.latitude}%2C${location.longitude}`}
                  style={{ border: 0 }}
                ></iframe>
              </div>
            </div>

            {/* Coordinates */}
            <div>
              <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-300 mb-2">Coordinates</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 bg-gray-100 dark:bg-gray-700 rounded-lg">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Latitude</p>
                  <p className="text-xl font-mono font-bold text-gray-800 dark:text-white">{location.latitude.toFixed(6)}</p>
                </div>
                <div className="p-4 bg-gray-100 dark:bg-gray-700 rounded-lg">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Longitude</p>
                  <p className="text-xl font-mono font-bold text-gray-800 dark:text-white">{location.longitude.toFixed(6)}</p>
                </div>
              </div>
            </div>

            {/* Address */}
            <div>
              <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-300 mb-2">Address</h3>
              <div className="p-4 bg-gray-100 dark:bg-gray-700 rounded-lg">
                {addressLoading ? (
                  <div className="flex items-center">
                    <svg className="animate-spin h-5 w-5 text-sky-500 mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span className="text-gray-500 dark:text-gray-400">Fetching address...</span>
                  </div>
                ) : (
                  <p className="text-gray-800 dark:text-white">{address}</p>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
              <a
                href={`https://www.google.com/maps?q=${location.latitude},${location.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center px-6 py-3 bg-sky-500 hover:bg-sky-600 text-white font-bold rounded-lg transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                  <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.022 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
                </svg>
                View on Google Maps
              </a>
              {!isManualLocation && (
                <button
                  onClick={getGPSLocation}
                  className="flex-1 inline-flex items-center justify-center px-6 py-3 bg-green-500 hover:bg-green-600 text-white font-bold rounded-lg transition-colors"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
                  </svg>
                  Refresh Location
                </button>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default MyLocation;
