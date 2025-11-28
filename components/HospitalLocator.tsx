
import React, { useState, useEffect } from 'react';
import type { MedicalFacility } from '../types';
import { getManualLocation, saveManualLocation, clearManualLocation as clearStoredManualLocation, subscribeToLocationChanges, StoredManualLocation } from '../lib/locationSync';
import { getActiveCitizenAccount } from '../lib/citizenAccounts';

// Use OpenStreetMap Overpass API to find nearby hospitals (FREE, no API key needed)
const findNearbyHospitalsOSM = async (
    latitude: number, 
    longitude: number, 
    searchTerm: string = 'hospital'
): Promise<MedicalFacility[]> => {
    // Search radius in meters (5km)
    const radius = 5000;
    
    // Build Overpass query to find hospitals, clinics, doctors nearby
    const query = `
        [out:json][timeout:25];
        (
            node["amenity"="hospital"](around:${radius},${latitude},${longitude});
            node["amenity"="clinic"](around:${radius},${latitude},${longitude});
            node["amenity"="doctors"](around:${radius},${latitude},${longitude});
            node["healthcare"="hospital"](around:${radius},${latitude},${longitude});
            node["healthcare"="clinic"](around:${radius},${latitude},${longitude});
            way["amenity"="hospital"](around:${radius},${latitude},${longitude});
            way["amenity"="clinic"](around:${radius},${latitude},${longitude});
        );
        out center;
    `;
    
    try {
        const response = await fetch('https://overpass-api.de/api/interpreter', {
            method: 'POST',
            body: `data=${encodeURIComponent(query)}`,
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
        });
        
        if (!response.ok) throw new Error('Overpass API failed');
        
        const data = await response.json();
        
        // Transform results to our format
        const facilities: MedicalFacility[] = data.elements
            .filter((el: any) => el.tags?.name)
            .map((el: any) => {
                const lat = el.lat || el.center?.lat;
                const lon = el.lon || el.center?.lon;
                return {
                    title: el.tags.name,
                    uri: `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`,
                    type: el.tags.amenity || el.tags.healthcare || 'hospital',
                    distance: calculateDistance(latitude, longitude, lat, lon)
                };
            })
            .sort((a: any, b: any) => a.distance - b.distance)
            .slice(0, 10); // Return top 10 nearest
        
        // If search term is specific (not just hospital), filter results
        if (searchTerm && searchTerm !== 'hospital' && searchTerm !== 'nearest hospital') {
            const searchLower = searchTerm.toLowerCase();
            const filtered = facilities.filter(f => 
                f.title.toLowerCase().includes(searchLower) ||
                f.type?.toLowerCase().includes(searchLower)
            );
            // Return filtered if any matches, otherwise return all
            return filtered.length > 0 ? filtered : facilities;
        }
        
        return facilities;
    } catch (error) {
        console.error('Overpass API error:', error);
        throw error;
    }
};

// Calculate distance between two points in km
const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
};

interface ExtendedMedicalFacility extends MedicalFacility {
    type?: string;
    distance?: number;
}

const HospitalLocator: React.FC = () => {
    const [symptoms, setSymptoms] = useState('');
    const [facilities, setFacilities] = useState<ExtendedMedicalFacility[] | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [userLocation, setUserLocation] = useState<{latitude: number; longitude: number} | null>(null);
    const [locationStatus, setLocationStatus] = useState<'idle' | 'fetching' | 'granted' | 'denied' | 'manual'>('idle');
    const [showManualLocation, setShowManualLocation] = useState(false);
    const [manualCity, setManualCity] = useState('');
    const [citySearching, setCitySearching] = useState(false);
    const [locationName, setLocationName] = useState('');
    const [ownerId] = useState<string | undefined>(() => {
        const active = getActiveCitizenAccount();
        return active?.email?.toLowerCase() || active?.id;
    });

    // Get user location on component mount
    useEffect(() => {
        // Check if there's a saved manual location from shared storage
        const savedLocation = getManualLocation(ownerId);
        if (savedLocation) {
            setUserLocation({ latitude: savedLocation.latitude, longitude: savedLocation.longitude });
            setLocationName(savedLocation.name || 'Saved Location');
            setLocationStatus('manual');
        } else {
            getUserLocation();
        }
        
        // Subscribe to location changes from other components
        const unsubscribe = subscribeToLocationChanges(() => {
            const newLocation = getManualLocation(ownerId);
            if (newLocation) {
                setUserLocation({ latitude: newLocation.latitude, longitude: newLocation.longitude });
                setLocationName(newLocation.name || 'Saved Location');
                setLocationStatus('manual');
            }
        });
        
        return () => unsubscribe();
    }, [ownerId]);

    // Search for city using OpenStreetMap Nominatim
    const searchCity = async (cityName: string) => {
        if (!cityName.trim()) return;
        
        setCitySearching(true);
        try {
            const response = await fetch(
                `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(cityName)}&limit=1`,
                { headers: { 'User-Agent': 'RuralHealthCare/1.0' } }
            );
            const data = await response.json();
            
            if (data.length > 0) {
                const { lat, lon, display_name } = data[0];
                const newLocation: StoredManualLocation = {
                    latitude: parseFloat(lat),
                    longitude: parseFloat(lon),
                    name: display_name.split(',')[0], // Get first part of address
                    isManual: true,
                    ownerId
                };
                
                setUserLocation({ latitude: newLocation.latitude, longitude: newLocation.longitude });
                setLocationName(newLocation.name);
                setLocationStatus('manual');
                setShowManualLocation(false);
                setManualCity('');
                setError('');
                
                // Save to shared location storage
                saveManualLocation(newLocation);
            } else {
                setError('City not found. Please try a different name.');
            }
        } catch (err) {
            console.error('City search error:', err);
            setError('Failed to search for city. Please try again.');
        } finally {
            setCitySearching(false);
        }
    };

    const clearManualLocation = () => {
        clearStoredManualLocation();
        setLocationName('');
        setLocationStatus('idle');
        getUserLocation();
    };

    const getUserLocation = () => {
        if (!navigator.geolocation) {
            setError('Geolocation is not supported by your browser. Please set your location manually.');
            setLocationStatus('denied');
            setShowManualLocation(true);
            return;
        }

        setLocationStatus('fetching');
        
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;
                setUserLocation({ latitude, longitude });
                setLocationStatus('granted');
                setError('');
                
                // Get location name using reverse geocoding
                try {
                    const response = await fetch(
                        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
                        { headers: { 'User-Agent': 'RuralHealthCare/1.0' } }
                    );
                    const data = await response.json();
                    if (data.address) {
                        setLocationName(data.address.city || data.address.town || data.address.village || data.address.suburb || 'Current Location');
                    }
                } catch (err) {
                    setLocationName('Current Location');
                }
            },
            (err) => {
                console.error('Location error:', err);
                setLocationStatus('denied');
                setShowManualLocation(true);
                setError('Location access denied. Please set your location manually to find nearby hospitals.');
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
        );
    };

    const executeSearch = async (searchTerm: string) => {
        setLoading(true);
        setError('');
        setFacilities(null);

        // If no location yet, try to get it first
        if (!userLocation) {
            if (!navigator.geolocation) {
                setError('Geolocation is not supported. Please set your location manually.');
                setLoading(false);
                setShowManualLocation(true);
                return;
            }

            try {
                const position = await new Promise<GeolocationPosition>((resolve, reject) => {
                    navigator.geolocation.getCurrentPosition(resolve, reject, {
                        enableHighAccuracy: true,
                        timeout: 10000,
                        maximumAge: 60000
                    });
                });
                
                const { latitude, longitude } = position.coords;
                setUserLocation({ latitude, longitude });
                setLocationStatus('granted');
                
                // Get location name
                try {
                    const response = await fetch(
                        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
                        { headers: { 'User-Agent': 'RuralHealthCare/1.0' } }
                    );
                    const data = await response.json();
                    if (data.address) {
                        setLocationName(data.address.city || data.address.town || data.address.village || data.address.suburb || 'Current Location');
                    }
                } catch {
                    setLocationName('Current Location');
                }
                
                // Now search with this location
                await searchWithLocation(latitude, longitude, searchTerm);
            } catch (err: any) {
                console.error('Location error:', err);
                setLocationStatus('denied');
                setShowManualLocation(true);
                setError('Please set your location manually to search for nearby hospitals.');
                setLoading(false);
            }
        } else {
            await searchWithLocation(userLocation.latitude, userLocation.longitude, searchTerm);
        }
    };

    const searchWithLocation = async (latitude: number, longitude: number, searchTerm: string) => {
        try {
            const results = await findNearbyHospitalsOSM(latitude, longitude, searchTerm);
            
            if (results.length === 0) {
                setError('No hospitals found nearby. Try expanding your search or check your location.');
            }
            
            setFacilities(results);
        } catch (e) {
            console.error('Search error:', e);
            setError('Could not find facilities. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleSymptomSearch = () => {
        const term = symptoms.trim();
        if (!term) {
            executeSearch('hospital');
        } else {
            executeSearch(term);
        }
    };

    const handleFindNearest = () => {
        executeSearch('hospital');
    };
        
    return (
        <div className="relative bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl p-6 rounded-2xl shadow-xl border border-gray-200/50 dark:border-gray-700/50 h-full flex flex-col overflow-hidden">
            {/* Gradient Top Border */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-sky-500 via-cyan-500 to-emerald-500"></div>
            
            <div className="flex justify-between items-start mb-3">
                <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-gradient-to-br from-sky-500 to-cyan-500 shadow-lg shadow-sky-500/20">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                        </svg>
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-gray-800 dark:text-white">Hospital & Clinic Locator</h3>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Find medical facilities near you</p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    {locationStatus === 'granted' && (
                        <span className="text-xs bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 px-3 py-1.5 rounded-xl font-bold flex items-center">
                            <span className="w-2 h-2 bg-emerald-500 rounded-full mr-1.5 animate-pulse"></span>
                            GPS Active
                        </span>
                    )}
                    {locationStatus === 'manual' && (
                        <span className="text-xs bg-sky-500/10 border border-sky-500/30 text-sky-600 dark:text-sky-400 px-3 py-1.5 rounded-xl font-bold flex items-center">
                            <span className="w-2 h-2 bg-sky-500 rounded-full mr-1.5"></span>
                            Manual
                        </span>
                    )}
                    <button 
                        onClick={() => setShowManualLocation(!showManualLocation)}
                        className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-3 py-1.5 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-600 transition-all flex items-center font-bold"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 mr-1.5" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
                        </svg>
                        Set Location
                    </button>
                </div>
            </div>
            
            {/* Current Location Display */}
            {locationName && (
                <div className="flex items-center justify-between bg-gradient-to-r from-sky-500/5 to-cyan-500/5 border border-sky-500/20 rounded-xl px-4 py-2.5 mb-3">
                    <div className="flex items-center">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-500 to-cyan-500 flex items-center justify-center mr-3">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-white" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                            </svg>
                        </div>
                        <span className="text-sm text-gray-800 dark:text-gray-200 font-bold">{locationName}</span>
                    </div>
                    {locationStatus === 'manual' && (
                        <button 
                            onClick={clearManualLocation}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-500/10 transition-all"
                            title="Use GPS instead"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                            </svg>
                        </button>
                    )}
                </div>
            )}

            {/* Manual Location Input */}
            {showManualLocation && (
                <div className="bg-gradient-to-br from-sky-500/5 to-purple-500/5 border border-sky-500/20 rounded-xl p-4 mb-4">
                    <h4 className="text-sm font-bold text-gray-800 dark:text-gray-200 mb-2">Set Your Location Manually</h4>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">Enter your city, town, or area name.</p>
                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={manualCity}
                            onChange={(e) => setManualCity(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && !citySearching && searchCity(manualCity)}
                            placeholder="e.g., Mangalore, Bangalore, Mumbai"
                            className="flex-1 p-3 text-sm bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm border border-gray-200 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500 transition-all"
                        />
                        <button
                            onClick={() => searchCity(manualCity)}
                            disabled={citySearching || !manualCity.trim()}
                            className="bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-600 hover:to-cyan-600 text-white px-5 py-3 rounded-xl text-sm font-bold disabled:opacity-50 disabled:cursor-not-allowed flex items-center shadow-lg shadow-sky-500/20"
                        >
                            {citySearching ? (
                                <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                            ) : 'Set'}
                        </button>
                    </div>
                    <div className="flex flex-wrap gap-2 mt-3">
                        <button
                            onClick={() => { setManualCity('Mangalore'); searchCity('Mangalore'); }}
                            className="text-xs bg-white/50 dark:bg-gray-700/50 text-gray-700 dark:text-gray-300 px-3 py-1.5 rounded-lg hover:bg-sky-500/10 hover:text-sky-600 dark:hover:text-sky-400 transition-all font-medium"
                        >
                            Mangalore
                        </button>
                        <button
                            onClick={() => { setManualCity('Bangalore'); searchCity('Bangalore'); }}
                            className="text-xs bg-white/50 dark:bg-gray-700/50 text-gray-700 dark:text-gray-300 px-3 py-1.5 rounded-lg hover:bg-sky-500/10 hover:text-sky-600 dark:hover:text-sky-400 transition-all font-medium"
                        >
                            Bangalore
                        </button>
                        <button
                            onClick={() => { setManualCity('Udupi'); searchCity('Udupi'); }}
                            className="text-xs bg-white/50 dark:bg-gray-700/50 text-gray-700 dark:text-gray-300 px-3 py-1.5 rounded-lg hover:bg-sky-500/10 hover:text-sky-600 dark:hover:text-sky-400 transition-all font-medium"
                        >
                            Udupi
                        </button>
                        <button
                            onClick={getUserLocation}
                            className="text-xs bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-3 py-1.5 rounded-lg hover:bg-emerald-500/20 transition-all font-bold flex items-center"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 mr-1" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                            </svg>
                            Use GPS
                        </button>
                    </div>
                </div>
            )}

            {/* Filter Section */}
            <div className="bg-gradient-to-br from-gray-50/50 to-white/50 dark:from-gray-700/30 dark:to-gray-800/30 border border-gray-200/50 dark:border-gray-600/50 rounded-xl p-4 mb-4">
                <h4 className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-3 flex items-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2 text-sky-500" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M3 3a1 1 0 011-1h12a1 1 0 011 1v3a1 1 0 01-.293.707L12 11.414V15a1 1 0 01-.293.707l-2 2A1 1 0 018 17v-5.586L3.293 6.707A1 1 0 013 6V3z" clipRule="evenodd" />
                    </svg>
                    Search Filters
                </h4>
                
                {/* Disease/Specialty Type Input */}
                <div className="mb-3">
                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">Disease Type / Specialty</label>
                    <div className="relative">
                        <svg className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        <input
                            type="text"
                            value={symptoms}
                            onChange={(e) => setSymptoms(e.target.value)}
                            placeholder="e.g., 'Cardiology', 'Fever', 'Eye', 'Dental'"
                            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white/80 dark:bg-gray-700/50 backdrop-blur-sm border border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500 transition-all"
                            aria-label="Disease type or specialty input"
                        />
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                        {['Cardiology', 'Dental', 'Eye', 'Orthopedic', 'Pediatric', 'General'].map((specialty) => (
                            <button
                                key={specialty}
                                onClick={() => setSymptoms(specialty)}
                                className={`text-xs px-2.5 py-1 rounded-lg transition-all font-medium ${
                                    symptoms === specialty 
                                        ? 'bg-sky-500 text-white' 
                                        : 'bg-white/50 dark:bg-gray-700/50 text-gray-600 dark:text-gray-400 hover:bg-sky-500/10 hover:text-sky-600 dark:hover:text-sky-400'
                                }`}
                            >
                                {specialty}
                            </button>
                        ))}
                    </div>
                </div>
                
                {/* Location Display */}
                <div className="mb-3">
                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">Location</label>
                    <div className="flex items-center gap-2">
                        <div className="flex-1 px-3 py-2.5 text-sm bg-white/80 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300">
                            {locationName ? (
                                <span className="flex items-center">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2 text-sky-500" viewBox="0 0 20 20" fill="currentColor">
                                        <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                                    </svg>
                                    {locationName}
                                </span>
                            ) : locationStatus === 'fetching' ? (
                                <span className="flex items-center text-gray-400">
                                    <svg className="animate-spin h-4 w-4 mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                                    </svg>
                                    Detecting location...
                                </span>
                            ) : (
                                <span className="text-gray-400">No location set</span>
                            )}
                        </div>
                        <button
                            onClick={() => setShowManualLocation(!showManualLocation)}
                            className="px-3 py-2.5 text-sm bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-all font-medium"
                        >
                            Change
                        </button>
                    </div>
                </div>
                
                {/* Apply Filters Button */}
                <button
                    onClick={handleSymptomSearch}
                    disabled={loading || !userLocation}
                    className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-bold py-3 px-4 rounded-xl shadow-lg shadow-emerald-500/20 hover:shadow-xl hover:shadow-emerald-500/30 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                    aria-label="Apply filters and search"
                >
                    {loading ? (
                        <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                    ) : (
                        <>
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                            Apply Filters & Search
                        </>
                    )}
                </button>
                {!userLocation && !loading && (
                    <p className="text-xs text-amber-600 dark:text-amber-400 mt-2 text-center">Please set your location first to search</p>
                )}
            </div>
            
            {/* Find Nearest Button */}
             <div className="mb-4">
                <button
                    onClick={handleFindNearest}
                    disabled={loading || !userLocation}
                    className="w-full bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-600 hover:to-cyan-600 text-white font-bold py-3.5 px-4 rounded-xl shadow-lg shadow-sky-500/20 hover:shadow-xl hover:shadow-sky-500/30 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                    aria-label="Find nearest general hospital"
                >
                    {loading ? (
                         <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                    ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                        </svg>
                    )}
                    <span className="font-bold">{loading ? 'Searching...' : 'Find Nearest Hospital'}</span>
                </button>
            </div>
            
            {error && (
                <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 mb-4">
                    <p className="text-amber-700 dark:text-amber-400 text-sm font-medium">{error}</p>
                </div>
            )}
            
            {/* Results */}
            <div className="flex-1 overflow-y-auto border-t border-gray-200/50 dark:border-gray-700/50 pt-4 custom-scrollbar">
                {loading && !facilities && (
                    <div className="p-8 text-center">
                        <div className="relative mx-auto w-12 h-12 mb-4">
                            <div className="animate-spin rounded-full h-12 w-12 border-4 border-sky-500/20"></div>
                            <div className="absolute top-0 left-0 animate-spin rounded-full h-12 w-12 border-t-4 border-sky-500"></div>
                        </div>
                        <p className="text-gray-500 dark:text-gray-400 font-medium">Searching for nearby hospitals...</p>
                    </div>
                )}
                {facilities && facilities.length > 0 && (
                    <ul className="space-y-3">
                        {facilities.map((facility, index) => (
                            <li key={index} className="animate-slide-up" style={{animationDelay: `${index * 50}ms`}}>
                                <a 
                                    href={facility.uri} 
                                    target="_blank" 
                                    rel="noopener noreferrer" 
                                    className="flex items-center p-4 bg-gradient-to-r from-gray-50 to-white dark:from-gray-700/50 dark:to-gray-800/50 rounded-xl border border-gray-100 dark:border-gray-700/50 hover:border-sky-500/50 hover:shadow-lg hover:shadow-sky-500/10 transition-all group"
                                >
                                    <div className="flex-shrink-0 mr-4">
                                        <div className="w-12 h-12 bg-gradient-to-br from-sky-500 to-cyan-500 rounded-xl flex items-center justify-center shadow-lg shadow-sky-500/20 group-hover:scale-110 transition-transform">
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" viewBox="0 0 20 20" fill="currentColor">
                                                <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                                            </svg>
                                        </div>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-base font-bold text-gray-800 dark:text-gray-200 truncate group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors">{facility.title}</p>
                                        {facility.distance !== undefined && (
                                            <p className="text-sm text-gray-500 dark:text-gray-400 flex items-center mt-0.5">
                                                <svg className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                                                </svg>
                                                {facility.distance < 1 
                                                    ? `${Math.round(facility.distance * 1000)}m away`
                                                    : `${facility.distance.toFixed(1)}km away`
                                                }
                                            </p>
                                        )}
                                    </div>
                                    <div className="p-2 rounded-lg bg-gray-100 dark:bg-gray-700 group-hover:bg-sky-500 group-hover:text-white transition-all">
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400 group-hover:text-white transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                        </svg>
                                    </div>
                                </a>
                            </li>
                        ))}
                    </ul>
                )}
                {facilities?.length === 0 && !loading && (
                    <div className="p-8 text-center">
                        <svg className="h-16 w-16 mx-auto text-gray-300 dark:text-gray-600 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                       <p className="font-bold text-gray-700 dark:text-gray-300">No Results Found</p>
                       <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Please try a different search term.</p>
                    </div>
                )}
                {!facilities && !loading && !error && (
                    <div className="p-8 text-center">
                        <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-sky-500/10 to-cyan-500/10 flex items-center justify-center">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-sky-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                        </div>
                        <p className="text-sm text-gray-500 dark:text-gray-400">Search for a disease or click "Find Nearest Hospital"</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default HospitalLocator;
