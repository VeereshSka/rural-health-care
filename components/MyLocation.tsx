
import React, { useState, useEffect } from 'react';
import { getAddressFromCoordinates, getMapImageFromCoordinates } from '../services/geminiService';

interface Location {
  latitude: number;
  longitude: number;
}

const MyLocation: React.FC = () => {
  const [location, setLocation] = useState<Location | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [addressLoading, setAddressLoading] = useState(false);
  const [mapImageUrl, setMapImageUrl] = useState<string | null>(null);
  const [mapLoading, setMapLoading] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);

  useEffect(() => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      setLoading(false);
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        setError(null);
        setLoading(false);
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      (err) => {
        setLoading(false);
        switch (err.code) {
          case err.PERMISSION_DENIED:
            setError("Location access was denied. Please enable it in your browser settings.");
            break;
          case err.POSITION_UNAVAILABLE:
            setError("Location information is unavailable.");
            break;
          case err.TIMEOUT:
            setError("The request to get user location timed out.");
            break;
          default:
            setError("An unknown error occurred while fetching location.");
            break;
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, []);

  useEffect(() => {
    if (location) {
      const fetchAddressAndMap = async () => {
        // Fetch address
        setAddressLoading(true);
        try {
          const fetchedAddress = await getAddressFromCoordinates(location);
          setAddress(fetchedAddress);
        } catch (e) {
          setAddress("Could not fetch address.");
        } finally {
          setAddressLoading(false);
        }
        
        // Fetch map image
        setMapLoading(true);
        setMapError(null);
        try {
            const imageUrl = await getMapImageFromCoordinates(location);
            setMapImageUrl(imageUrl);
        } catch (e) {
            setMapError("Could not generate map image.");
            console.error(e);
        } finally {
            setMapLoading(false);
        }
      };
      fetchAddressAndMap();
    }
  }, [location]);

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold text-gray-800 dark:text-white">My Live Location</h2>
      <div className="bg-white dark:bg-gray-800 p-6 sm:p-8 rounded-xl shadow-md">
        {loading ? (
          <div className="text-center py-10">
            <p className="text-gray-500 dark:text-gray-400">Initializing location services...</p>
          </div>
        ) : error ? (
          <div className="text-center py-10 bg-red-50 dark:bg-red-900/30 rounded-lg">
            <h3 className="text-xl font-semibold text-red-700 dark:text-red-300">Location Error</h3>
            <p className="text-red-600 dark:text-red-400 mt-2">{error}</p>
          </div>
        ) : location ? (
          <div className="space-y-8">
            <div className="flex items-center text-green-600 dark:text-green-400">
              <span className="relative flex h-3 w-3 mr-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
              </span>
              <span className="font-semibold">Live location tracking active</span>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-300">Visual Location</h3>
              <div className="mt-2 p-2 bg-gray-100 dark:bg-gray-700 rounded-lg min-h-[16rem] flex items-center justify-center aspect-video overflow-hidden">
                {mapLoading && (
                    <div className="flex flex-col items-center">
                        <svg className="animate-spin h-8 w-8 text-sky-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <p className="mt-3 text-gray-500 dark:text-gray-400">Generating map visualization...</p>
                    </div>
                )}
                {mapError && <p className="text-red-500 text-center">{mapError}</p>}
                {mapImageUrl && !mapLoading && (
                    <img src={mapImageUrl} alt="AI-generated map of current location" className="rounded-md w-full h-full object-cover" />
                )}
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-300">Current Coordinates</h3>
              <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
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

            <div>
                <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-300">Approximate Address</h3>
                <div className="mt-2 p-4 bg-gray-100 dark:bg-gray-700 rounded-lg min-h-[6rem] flex items-center justify-center">
                    {addressLoading ? (
                        <p className="text-gray-500 dark:text-gray-400">Fetching address...</p>
                    ) : (
                        <p className="text-center font-medium text-gray-800 dark:text-white">{address}</p>
                    )}
                </div>
            </div>

            <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
              <a
                href={`https://www.google.com/maps?q=${location.latitude},${location.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 bg-sky-500 hover:bg-sky-600 text-white font-bold rounded-lg transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                  <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.022 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
                </svg>
                View on Google Maps
              </a>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default MyLocation;
