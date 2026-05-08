import React, { useState, useEffect, useCallback, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import axios from 'axios';
import { RefreshCw, MapPin, Navigation, Users, Loader2 } from 'lucide-react';
import L from 'leaflet';

// Fix for default marker icon in react-leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom ISS Icon
const issIcon = new L.Icon({
  iconUrl: 'https://upload.wikimedia.org/wikipedia/commons/d/d0/International_Space_Station.svg',
  iconSize: [50, 50],
  iconAnchor: [25, 25],
  popupAnchor: [0, -25],
});

// Component to recenter map when ISS moves
function MapUpdater({ position }) {
  const map = useMap();
  useEffect(() => {
    if (position) {
      map.setView(position, map.getZoom(), {
        animate: true,
        duration: 1
      });
    }
  }, [position, map]);
  return null;
}

// Haversine formula for speed
function calculateSpeed(pos1, pos2, timeDiffSeconds) {
  if (!pos1 || !pos2 || timeDiffSeconds <= 0) return 0;
  const R = 6371; // Earth's radius in km 
  const toRad = (deg) => deg * (Math.PI / 180);
  const dLat = toRad(pos2.lat - pos1.lat);
  const dLon = toRad(pos2.lng - pos1.lng); 
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(toRad(pos1.lat)) * Math.cos(toRad(pos2.lat)) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2); 
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c; 
  return (distance / timeDiffSeconds) * 3600;
}

const ISSTracker = ({ onDataUpdate }) => {
  const [positions, setPositions] = useState([]);
  const [speed, setSpeed] = useState(0);
  const [locationName, setLocationName] = useState('Loading...');
  const [astronauts, setAstronauts] = useState({ number: 0, names: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const lastFetchTime = useRef(null);

  const fetchLocationName = async (lat, lon) => {
    try {
      // Free openstreetmap API for reverse geocoding
      const res = await axios.get(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&zoom=10`);
      if (res.data && res.data.display_name) {
        // Just take the first two parts for a shorter name
        return res.data.display_name.split(',').slice(0, 2).join(',');
      }
      return 'Above Ocean / Unmapped Area';
    } catch (e) {
      return 'Unknown Location';
    }
  };

  const fetchAstronauts = async () => {
    try {
      const res = await axios.get('/api/iss/astros.json');
      const issCrew = res.data.people.filter(p => p.craft === 'ISS');
      setAstronauts({ number: issCrew.length, names: issCrew.map(p => p.name) });
    } catch (e) {
      console.error('Error fetching astronauts', e);
    }
  };

  const fetchISS = useCallback(async () => {
    try {
      setError(null);
      const res = await axios.get('/api/iss/iss-now.json');
      const { latitude, longitude } = res.data.iss_position;
      const timestamp = res.data.timestamp;
      const newPos = { lat: parseFloat(latitude), lng: parseFloat(longitude), timestamp };

      setPositions(prev => {
        const updated = [...prev, newPos].slice(-15);
        
        if (updated.length >= 2) {
          const p1 = updated[updated.length - 2];
          const p2 = updated[updated.length - 1];
          const timeDiff = p2.timestamp - p1.timestamp;
          const currentSpeed = calculateSpeed(p1, p2, timeDiff);
          setSpeed(Math.round(currentSpeed));
          
          if (onDataUpdate) {
            onDataUpdate({ timestamp: p2.timestamp, speed: Math.round(currentSpeed), lat: p2.lat, lng: p2.lng });
          }
        }
        return updated;
      });

      try {
        const name = await fetchLocationName(newPos.lat, newPos.lng);
        setLocationName(name);
      } catch (nameError) {
        console.error('Reverse geocoding error:', nameError);
      }

      setLoading(false);
    } catch (e) {
      console.error('Error fetching ISS location:', e);
      setError('Failed to fetch ISS location.');
      setLoading(false);
    }
  }, [onDataUpdate]);

  useEffect(() => {
    fetchAstronauts();
    fetchISS();
    const interval = setInterval(fetchISS, 15000);
    return () => clearInterval(interval);
  }, [fetchISS]);

  const currentPos = positions[positions.length - 1];
  const path = positions.map(p => [p.lat, p.lng]);

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-700 overflow-hidden transition-colors duration-200">
      <div className="p-6 border-b border-gray-100 dark:border-slate-700 flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Navigation className="text-blue-500" />
            Live ISS Tracker
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Updates every 15 seconds</p>
        </div>
        <button 
          onClick={() => { setLoading(true); fetchISS(); }}
          className="p-2 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors flex items-center gap-2"
        >
          <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-0">
        <div className="md:col-span-2 relative h-[400px] bg-slate-100 dark:bg-slate-900">
          {error ? (
            <div className="absolute inset-0 flex items-center justify-center text-red-500">{error}</div>
          ) : currentPos ? (
            <MapContainer 
              center={[currentPos.lat, currentPos.lng]} 
              zoom={4} 
              style={{ height: '100%', width: '100%' }}
              zoomControl={false}
            >
              <TileLayer
                attribution='&copy; <a href="https://osm.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <MapUpdater position={[currentPos.lat, currentPos.lng]} />
              <Marker position={[currentPos.lat, currentPos.lng]} icon={issIcon}>
                <Popup>
                  <div className="text-center font-semibold">
                    International Space Station<br/>
                    Lat: {currentPos.lat.toFixed(4)}, Lng: {currentPos.lng.toFixed(4)}
                  </div>
                </Popup>
              </Marker>
              {path.length > 1 && (
                <Polyline positions={path} color="#ef4444" weight={3} dashArray="10, 10" />
              )}
            </MapContainer>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-gray-500 dark:text-gray-400">
              <Loader2 className="w-8 h-8 animate-spin" />
            </div>
          )}
        </div>

        <div className="p-6 bg-gray-50 dark:bg-slate-800/50 space-y-6">
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Current Status</h3>
            
            <div className="bg-white dark:bg-slate-700 p-4 rounded-xl shadow-sm">
              <div className="flex items-center gap-3 text-blue-500 mb-1">
                <Navigation className="w-5 h-5" />
                <span className="font-medium text-gray-700 dark:text-gray-200">Speed</span>
              </div>
              <div className="text-2xl font-bold text-gray-900 dark:text-white">
                {speed > 0 ? speed.toLocaleString() : '--'} <span className="text-sm text-gray-500">km/h</span>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-700 p-4 rounded-xl shadow-sm">
              <div className="flex items-center gap-3 text-red-500 mb-1">
                <MapPin className="w-5 h-5" />
                <span className="font-medium text-gray-700 dark:text-gray-200">Location</span>
              </div>
              <div className="text-md font-bold text-gray-900 dark:text-white truncate" title={locationName}>
                {locationName}
              </div>
              {currentPos && (
                <div className="text-xs text-gray-500 mt-1">
                  {currentPos.lat.toFixed(4)}°, {currentPos.lng.toFixed(4)}°
                </div>
              )}
            </div>

            <div className="bg-white dark:bg-slate-700 p-4 rounded-xl shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3 text-green-500">
                  <Users className="w-5 h-5" />
                  <span className="font-medium text-gray-700 dark:text-gray-200">Crew</span>
                </div>
                <span className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-2 py-0.5 rounded-full text-xs font-bold">
                  {astronauts.number} Active
                </span>
              </div>
              <div className="flex flex-wrap gap-2 mt-2">
                {astronauts.names.map((name, i) => (
                  <span key={i} className="text-xs bg-gray-100 dark:bg-slate-600 px-2 py-1 rounded-md text-gray-700 dark:text-gray-300">
                    {name}
                  </span>
                ))}
              </div>
            </div>

            <div className="text-xs text-gray-400 dark:text-gray-500 text-center pt-2">
              Positions tracked: {positions.length}/15
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ISSTracker;
