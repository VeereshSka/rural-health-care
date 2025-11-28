import React, { useState, useMemo, useEffect, useCallback } from 'react';
import type { Medicine } from '../types';
import { pharmacyApi, locationApi } from '../services/api';

type Coordinates = { latitude: number; longitude: number };

interface NearbyPharmacy {
    id: string;
    name: string;
    phone: string;
    address: string;
    city: string;
    latitude: number;
    longitude: number;
    services: string[];
    openHours: string;
}

const pharmacyDirectory: NearbyPharmacy[] = [
    {
        id: 'PHR-BLR-001',
        name: 'Janatha Medicals & Surgicals',
        phone: '+91 98450 88990',
        address: '4th Main Rd, Jayanagar 9th Block',
        city: 'Bengaluru',
        latitude: 12.909, // approx.
        longitude: 77.596,
        services: ['24x7 desk', 'Diabetes supplies', 'Vaccines'],
        openHours: 'Open 24h',
    },
    {
        id: 'PHR-SMG-002',
        name: 'Shivamogga Lifeline Pharmacy',
        phone: '+91 81479 22011',
        address: 'Savalanga Rd, Durgigudi',
        city: 'Shivamogga',
        latitude: 13.932,
        longitude: 75.568,
        services: ['Home delivery', 'IV fluids', 'Basic lab'],
        openHours: '07:00 - 22:00',
    },
    {
        id: 'PHR-UDP-003',
        name: 'Coastal Care Meds',
        phone: '+91 99644 11660',
        address: 'NH66 Service Rd, Udupi',
        city: 'Udupi',
        latitude: 13.338,
        longitude: 74.742,
        services: ['24x7 desk', 'Paediatric doses', 'Cold chain'],
        openHours: 'Open 24h',
    },
    {
        id: 'PHR-THI-004',
        name: 'Thirthahalli Generic Medicals',
        phone: '+91 94808 88110',
        address: 'Agumbe Rd, Thirthahalli',
        city: 'Thirthahalli',
        latitude: 13.688,
        longitude: 75.244,
        services: ['Jan Aushadhi generics', 'On-call pharmacist'],
        openHours: '08:00 - 21:30',
    },
    {
        id: 'PHR-MNG-005',
        name: 'Mangaluru City Pharma',
        phone: '+91 93412 77223',
        address: 'Bejai Church Rd, Mangaluru',
        city: 'Mangaluru',
        latitude: 12.885,
        longitude: 74.842,
        services: ['Critical care meds', 'Oxygen rental'],
        openHours: '06:00 - 23:00',
    },
];

const toRadians = (deg: number) => (deg * Math.PI) / 180;

const calculateDistanceKm = (from: Coordinates, to: Coordinates) => {
    const earthRadius = 6371; // km
    const dLat = toRadians(to.latitude - from.latitude);
    const dLon = toRadians(to.longitude - from.longitude);
    const fromLat = toRadians(from.latitude);
    const toLat = toRadians(to.latitude);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.sin(dLon / 2) * Math.sin(dLon / 2) * Math.cos(fromLat) * Math.cos(toLat);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(earthRadius * c * 10) / 10; // one decimal place
};

const buildDirectionsUrl = (coords: Coordinates) => {
    return `https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=${coords.latitude},${coords.longitude}`;
};

type StockStatus = 'All' | 'In Stock' | 'Low Stock' | 'Out of Stock';

const getStockStatus = (stock: number): Exclude<StockStatus, 'All'> => {
  if (stock === 0) return 'Out of Stock';
  if (stock < 20) return 'Low Stock';
  return 'In Stock';
};

const statusColors: { [key in Exclude<StockStatus, 'All'>]: { bg: string; text: string; dot: string } } = {
  'In Stock': { bg: 'bg-green-100 dark:bg-green-900/50', text: 'text-green-700 dark:text-green-300', dot: 'bg-green-500' },
  'Low Stock': { bg: 'bg-yellow-100 dark:bg-yellow-900/50', text: 'text-yellow-700 dark:text-yellow-300', dot: 'bg-yellow-500' },
  'Out of Stock': { bg: 'bg-red-100 dark:bg-red-900/50', text: 'text-red-700 dark:text-red-300', dot: 'bg-red-500' },
};

interface PharmacyProps {
    userLocation: string | null;
    userCoords: Coordinates | null;
}

const Pharmacy: React.FC<PharmacyProps> = ({ userLocation, userCoords }) => {
    const [medicines, setMedicines] = useState<Medicine[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [locationFilter, setLocationFilter] = useState('All');
    const [stockFilter, setStockFilter] = useState<StockStatus>('All');
    const [isCustomLocation, setIsCustomLocation] = useState(false);
    const [derivedCoords, setDerivedCoords] = useState<Coordinates | null>(null);
    const [isResolvingLocation, setIsResolvingLocation] = useState(false);
    const [geoError, setGeoError] = useState<string | null>(null);
    const inputStyles = "w-full p-3 bg-gray-100 dark:bg-gray-700/50 border-b-2 border-gray-300 dark:border-gray-600 rounded-t-lg focus:outline-none focus:ring-0 focus:border-blue-500 transition-colors";

    // Derive available locations from medicines + defaults
    const locations = useMemo(() => {
        const uniqueLocs = new Set(['All', 'Mangalore', 'Shivamogga']);
        medicines.forEach(med => {
            if (med.location) uniqueLocs.add(med.location);
        });
        return Array.from(uniqueLocs).sort();
    }, [medicines]);

    // Fetch medicines from database
    const fetchMedicines = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const data = await pharmacyApi.getAll();
            setMedicines(data);
        } catch (err) {
            console.error('Failed to fetch medicines:', err);
            setError('Failed to load pharmacy inventory. Please check if the backend is running.');
            setMedicines([]);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchMedicines();
    }, [fetchMedicines]);

    useEffect(() => {
      if (userLocation) {
        // If user has a location set, try to match it or set it as custom
        const matchedLocation = locations.find(loc => loc !== 'All' && userLocation.toLowerCase().includes(loc.toLowerCase()));
        if (matchedLocation) {
          setLocationFilter(matchedLocation);
          setIsCustomLocation(false);
        } else {
            // If not in list, set as custom location
            setLocationFilter(userLocation.split(',')[0]); // Use city name
            setIsCustomLocation(true);
        }
      }
    }, [userLocation, locations]);

    const filteredMedicines = useMemo(() => {
        return medicines.filter(med => {
            const matchesSearch = med.name.toLowerCase().includes(searchTerm.toLowerCase()) || med.brand.toLowerCase().includes(searchTerm.toLowerCase());
            // Case-insensitive location matching
            const matchesLocation = locationFilter === 'All' || 
                                   (med.location && med.location.toLowerCase().includes(locationFilter.toLowerCase()));
            const matchesStock = stockFilter === 'All' || getStockStatus(med.stock) === stockFilter;
            return matchesSearch && matchesLocation && matchesStock;
        });
    }, [medicines, searchTerm, locationFilter, stockFilter]);

    useEffect(() => {
        let active = true;
        if (userCoords) {
            setDerivedCoords(userCoords);
            setGeoError(null);
            setIsResolvingLocation(false);
            return () => {
                active = false;
            };
        }
        if (!userLocation) {
            setDerivedCoords(null);
            setGeoError(null);
            setIsResolvingLocation(false);
            return () => {
                active = false;
            };
        }
        setIsResolvingLocation(true);
        setGeoError(null);
        locationApi.getCoordsFromName(userLocation)
            .then((coords) => {
                if (!active) return;
                if (coords) {
                    setDerivedCoords(coords);
                } else {
                    setDerivedCoords(null);
                    setGeoError('Could not resolve precise coordinates for this town.');
                }
            })
            .catch(() => {
                if (!active) return;
                setDerivedCoords(null);
                setGeoError('Could not resolve precise coordinates for this town.');
            })
            .finally(() => {
                if (!active) return;
                setIsResolvingLocation(false);
            });
        return () => {
            active = false;
        };
    }, [userCoords, userLocation]);

    const nearbyPharmacies = useMemo(() => {
        return pharmacyDirectory
            .map((pharmacy) => {
                const target = { latitude: pharmacy.latitude, longitude: pharmacy.longitude };
                const distance = derivedCoords ? calculateDistanceKm(derivedCoords, target) : null;
                return { ...pharmacy, distance };
            })
            .sort((a, b) => {
                if (a.distance === null && b.distance === null) return a.name.localeCompare(b.name);
                if (a.distance === null) return 1;
                if (b.distance === null) return -1;
                return a.distance - b.distance;
            })
            .slice(0, 4);
    }, [derivedCoords]);

    const locationHint = derivedCoords
        ? userCoords
            ? 'Using live GPS lock'
            : `Using detected town${userLocation ? `: ${userLocation}` : ''}`
        : geoError || 'Share GPS or type an exact town to sort by distance.';

    const handleLocationChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const value = e.target.value;
        if (value === 'Custom') {
            setIsCustomLocation(true);
            setLocationFilter('');
        } else {
            setIsCustomLocation(false);
            setLocationFilter(value);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-3xl font-bold text-gray-800 dark:text-white">Pharmacy Inventory</h2>
                <button 
                    onClick={fetchMedicines}
                    disabled={isLoading}
                    className="text-sky-500 hover:text-sky-600 disabled:text-gray-400 p-2"
                    title="Refresh inventory"
                >
                    <svg className={`h-5 w-5 ${isLoading ? 'animate-spin' : ''}`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                </button>
            </div>

            {error && (
                <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-400">
                    {error}
                </div>
            )}

            <div className="p-4 bg-white dark:bg-gray-800 rounded-2xl shadow-lg">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className={inputStyles}
                        placeholder="Search by name or brand..."
                    />
                    
                    {isCustomLocation ? (
                        <div className="relative">
                            <input 
                                type="text"
                                value={locationFilter}
                                onChange={(e) => setLocationFilter(e.target.value)}
                                placeholder="Enter city name..."
                                className={`${inputStyles} pr-8`}
                                autoFocus
                            />
                            <button 
                                onClick={() => { setIsCustomLocation(false); setLocationFilter('All'); }}
                                className="absolute right-2 top-3 text-gray-400 hover:text-red-500 transition-colors"
                                title="Clear manual location"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                                </svg>
                            </button>
                        </div>
                    ) : (
                        <select
                            value={locationFilter}
                            onChange={handleLocationChange}
                            className={inputStyles}
                        >
                            {locations.map(loc => <option key={loc} value={loc}>{loc === 'All' ? 'All Locations' : loc}</option>)}
                            <option value="Custom" className="font-semibold text-blue-600">+ Set Manual Location...</option>
                        </select>
                    )}

                    <select
                        value={stockFilter}
                        onChange={(e) => setStockFilter(e.target.value as StockStatus)}
                        className={inputStyles}
                    >
                        <option value="All">All Stock Statuses</option>
                        <option value="In Stock">In Stock</option>
                        <option value="Low Stock">Low Stock</option>
                        <option value="Out of Stock">Out of Stock</option>
                    </select>
                </div>
            </div>

            <section className="space-y-4">
                <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-gradient-to-br from-sky-500/10 to-purple-500/10 p-6">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                        <div>
                            <p className="text-xs uppercase tracking-[0.4em] text-gray-500 dark:text-gray-300">Nearby medical stores</p>
                            <h3 className="text-2xl font-bold text-gray-900 dark:text-white">Within reach of your location</h3>
                        </div>
                        <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">{locationHint}</span>
                    </div>
                    {isResolvingLocation && (
                        <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">Resolving coordinates for {userLocation}...</p>
                    )}
                    {!derivedCoords && !isResolvingLocation && (
                        <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">Share GPS or type a known town so we can sort by distance.</p>
                    )}
                    {geoError && !isResolvingLocation && (
                        <p className="mt-2 text-sm text-red-400">{geoError}</p>
                    )}
                    <div className="mt-5 grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {nearbyPharmacies.map((pharmacy) => (
                            <article key={pharmacy.id} className="rounded-2xl bg-white/80 dark:bg-gray-900/60 border border-white/40 dark:border-gray-700/60 backdrop-blur p-5 flex flex-col gap-4">
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <p className="text-lg font-semibold text-gray-900 dark:text-white">{pharmacy.name}</p>
                                        <p className="text-sm text-gray-500 dark:text-gray-300">{pharmacy.address}, {pharmacy.city}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-xs uppercase text-gray-500">Distance</p>
                                        <p className="text-xl font-bold text-sky-600 dark:text-sky-300">{pharmacy.distance ? `${pharmacy.distance} km` : 'N/A'}</p>
                                    </div>
                                </div>
                                <div className="flex flex-wrap gap-2 text-xs text-gray-700 dark:text-gray-200">
                                    {pharmacy.services.map((service) => (
                                        <span key={service} className="px-3 py-1 rounded-full bg-white/70 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                                            {service}
                                        </span>
                                    ))}
                                </div>
                                <div className="flex flex-wrap gap-3 text-sm">
                                    <a
                                        href={`tel:${pharmacy.phone}`}
                                        className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500/90 text-white font-semibold py-2 shadow-lg shadow-emerald-500/30"
                                    >
                                        Call pharmacy
                                    </a>
                                    <a
                                        href={buildDirectionsUrl({ latitude: pharmacy.latitude, longitude: pharmacy.longitude })}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 rounded-2xl border border-sky-400 text-sky-600 dark:text-sky-300 font-semibold py-2 hover:bg-sky-500/10"
                                    >
                                        Get directions
                                    </a>
                                </div>
                                <p className="text-xs text-gray-500 dark:text-gray-400">Hours: {pharmacy.openHours} • Phone: {pharmacy.phone}</p>
                            </article>
                        ))}
                    </div>
                </div>
            </section>

            {isLoading ? (
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-12 flex justify-center items-center">
                    <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-sky-500"></div>
                </div>
            ) : (
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg overflow-x-auto">
                <table className="w-full text-sm text-left text-gray-500 dark:text-gray-400">
                    <thead className="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-300">
                        <tr>
                            <th scope="col" className="px-6 py-3">Medicine</th>
                            <th scope="col" className="px-6 py-3">Location</th>
                            <th scope="col" className="px-6 py-3">Stock</th>
                            <th scope="col" className="px-6 py-3">Price (₹)</th>
                            <th scope="col" className="px-6 py-3">Expiry Date</th>
                            <th scope="col" className="px-6 py-3">Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredMedicines.map(med => {
                            const status = getStockStatus(med.stock);
                            const color = statusColors[status];
                            return (
                                <tr key={med.id} className="bg-white dark:bg-gray-800 border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600">
                                    <td className="px-6 py-4 font-medium text-gray-900 dark:text-white whitespace-nowrap">
                                        <div className="font-bold">{med.name}</div>
                                        <div className="text-xs text-gray-500 dark:text-gray-400">{med.brand}</div>
                                    </td>
                                    <td className="px-6 py-4">{med.location}</td>
                                    <td className="px-6 py-4 font-semibold">{med.stock} units</td>
                                    <td className="px-6 py-4">{med.price.toFixed(2)}</td>
                                    <td className="px-6 py-4">{med.expiryDate}</td>
                                    <td className="px-6 py-4">
                                        <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${color.bg} ${color.text}`}>
                                            <span className={`h-2 w-2 rounded-full mr-2 ${color.dot}`}></span>
                                            {status}
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
                 {filteredMedicines.length === 0 && (
                    <div className="text-center py-12">
                        <h3 className="text-xl font-semibold text-gray-700 dark:text-gray-300">No Medicines Found</h3>
                        <p className="text-gray-500 dark:text-gray-400 mt-2">Try adjusting your search or filter criteria.</p>
                    </div>
                )}
            </div>
            )}
        </div>
    );
};

export default Pharmacy;