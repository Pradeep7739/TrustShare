import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Map, { Marker, Popup } from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';
import { MapPin, Navigation, Settings2 } from 'lucide-react';
import axios from 'axios';

const Discover = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [items, setItems] = useState([]);
  const [selectedItem, setSelectedItem] = useState(null);
  
  // Geolocation & Search state
  const [radius, setRadius]     = useState(10);
  const [useNearby, setUseNearby] = useState(true);
  const [userLoc, setUserLoc]   = useState(null);
  const [viewState, setViewState] = useState({
    longitude: 77.5946, // Default Bangalore
    latitude: 12.9716,
    zoom: 12
  });

  // Initial location fetch
  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition((pos) => {
        const { longitude, latitude } = pos.coords;
        setUserLoc({ longitude, latitude });
        setViewState({ longitude, latitude, zoom: 11 });
      }, (err) => {
        console.warn("Location access denied. Showing all items.");
        setUseNearby(false); // Fallback to all items
      });
    } else {
      setUseNearby(false);
    }
  }, []);

  // Fetch items whenever filters or location change
  useEffect(() => {
    const fetchItems = async () => {
      try {
        const params        = new URLSearchParams(location.search);
        const categoryQuery = params.get('category');
        const textQuery     = params.get('q');
        
        const queries = [];
        if (categoryQuery && categoryQuery !== 'All') queries.push(`category=${encodeURIComponent(categoryQuery)}`);
        if (textQuery) queries.push(`q=${encodeURIComponent(textQuery)}`);
        
        // Add geospatial params if enabled
        if (useNearby && userLoc) {
          queries.push(`lat=${userLoc.latitude}`);
          queries.push(`lng=${userLoc.longitude}`);
          queries.push(`radius=${radius}`);
        }

        let url = 'http://localhost:5000/api/items';
        if (queries.length > 0) url += `?${queries.join('&')}`;

        const res = await axios.get(url);
        setItems(res.data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchItems();
  }, [location.search, useNearby, userLoc, radius]);

  return (
    <div className="flex flex-col md:flex-row h-[calc(100vh-70px)] bg-gray-50 overflow-hidden">
      
      {/* Sidebar with Filters */}
      <div className="w-full md:w-[400px] bg-white h-full overflow-y-auto border-r border-gray-100 shadow-xl z-20 flex flex-col">
        <div className="p-8 border-b border-gray-100 bg-white sticky top-0 bg-white/80 backdrop-blur-md z-10">
          <h2 className="text-3xl font-black mb-6 text-gray-900 tracking-tight">Discover Rentals</h2>
          
          <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-gray-700">
                <Navigation className="w-4 h-4 text-brand" />
                <span>Show Nearby Only</span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" className="sr-only peer" checked={useNearby} onChange={() => setUseNearby(!useNearby)} />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand"></div>
              </label>
            </div>

            {useNearby && (
              <div className="flex flex-col gap-3 p-4 bg-brand/5 border border-brand/10 rounded-2xl animate-in slide-in-from-top-2 duration-300">
                <div className="flex justify-between items-center text-xs font-black text-brand uppercase tracking-widest">
                  <span>Search Radius</span>
                  <span>{radius} km</span>
                </div>
                <input 
                  type="range" min="1" max="50" value={radius} 
                  onChange={(e) => setRadius(e.target.value)}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-brand" 
                />
              </div>
            )}
          </div>
        </div>

        <div className="p-8 flex flex-col gap-4">
          <p className="text-sm font-bold text-gray-400 mb-2 uppercase tracking-widest">
            {items.length} {useNearby ? 'local items found' : 'items total'}
          </p>
          {items.map(item => (
            <div 
              key={item._id} 
              className={`p-6 rounded-[2rem] border-2 transition cursor-pointer relative overflow-hidden group
                ${selectedItem?._id === item._id ? 'border-brand shadow-lg bg-brand/5' : 'border-gray-50 bg-white hover:border-brand/20 hover:shadow-md'}`}
              onClick={() => {
                setSelectedItem(item);
                if (item.location?.coordinates) {
                  setViewState({ longitude: item.location.coordinates[0], latitude: item.location.coordinates[1], zoom: 12 });
                }
              }}
            >
              <h3 className="font-black text-xl text-gray-900 group-hover:text-brand transition truncate">{item.title}</h3>
              <p className="text-brand font-black text-lg mb-4">₹{item.pricePerDay} <span className="text-gray-400 text-sm font-normal tracking-normal">/ day</span></p>
              
              <div className="flex items-center gap-3">
                <img src={item.ownerId?.avatar || 'https://via.placeholder.com/150'} alt="" className="w-8 h-8 rounded-full border border-gray-100" />
                <div className="flex items-center gap-1 text-xs font-bold text-green-600">
                  <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                  Trust Score: {item.ownerId?.trustScore || 100}
                </div>
              </div>
              <button 
                onClick={(e) => { e.stopPropagation(); navigate(`/items/${item._id}`); }}
                className="absolute top-4 right-4 text-gray-300 hover:text-brand transition group-hover:scale-110"
              >
                <Settings2 className="w-5 h-5" />
              </button>
            </div>
          ))}
          {items.length === 0 && (
            <div className="text-center py-10 opacity-50">
               <MapPin className="w-12 h-12 mx-auto mb-4 text-gray-300" />
               <p className="font-bold">No results found in this area.</p>
               <p className="text-sm">Try increasing the radius or expanding your filters.</p>
            </div>
          )}
        </div>
      </div>

      {/* Map View */}
      <div className="flex-grow h-full relative z-10 border-l border-gray-100">
         <Map
          {...viewState}
          onMove={evt => setViewState(evt.viewState)}
          mapStyle="https://basemaps.cartocdn.com/gl/positron-gl-style/style.json"
        >
          {/* User Location Marker */}
          {userLoc && (
            <Marker longitude={userLoc.longitude} latitude={userLoc.latitude}>
               <div className="p-3 bg-blue-500/20 rounded-full border-2 border-blue-500 animate-pulse relative">
                  <div className="w-3 h-3 bg-blue-600 rounded-full shadow-lg border border-white"></div>
                  <div className="absolute top-0 left-0 w-full h-full bg-blue-500/10 rounded-full animate-ping"></div>
               </div>
            </Marker>
          )}

          {items.map(item => (
            <Marker 
              key={item._id} 
              longitude={item.location.coordinates[0]} 
              latitude={item.location.coordinates[1]}
              onClick={e => {
                e.originalEvent.stopPropagation();
                setSelectedItem(item);
              }}
            >
              <div className={`p-4 rounded-[1.5rem] shadow-2xl border-4 cursor-pointer transform hover:scale-110 transition duration-500 relative
                ${selectedItem?._id === item._id ? 'bg-brand border-white text-white z-20' : 'bg-white border-brand text-brand z-10'}`}>
                <MapPin className={`w-6 h-6`} />
                <div className={`absolute -top-1 -right-1 w-3 h-3 rounded-full border-2 border-white ${item.ownerId?.trustScore > 80 ? 'bg-green-500' : 'bg-yellow-500'}`}></div>
              </div>
            </Marker>
          ))}

          {selectedItem && (
            <Popup
              longitude={selectedItem.location.coordinates[0]}
              latitude={selectedItem.location.coordinates[1]}
              onClose={() => setSelectedItem(null)}
              closeButton={false}
              className="rounded-[2.5rem] mt-4"
              anchor="top"
            >
              <div className="p-4 flex flex-col gap-3 min-w-[200px] border-none">
                <div className="flex items-center gap-3 mb-1">
                   <img src={selectedItem.images?.[0] || 'https://via.placeholder.com/150'} alt="" className="w-12 h-12 rounded-xl object-cover shadow-sm" />
                   <div className="min-w-0">
                      <h4 className="font-extrabold text-gray-900 text-lg truncate leading-tight">{selectedItem.title}</h4>
                      <p className="text-brand font-black text-base italic leading-tight">₹{selectedItem.pricePerDay}</p>
                   </div>
                </div>
                <button 
                  onClick={() => navigate(`/items/${selectedItem._id}`)}
                  className="w-full bg-gray-900 text-white py-3 rounded-xl font-black text-sm hover:shadow-xl hover:-translate-y-0.5 transition shadow-lg"
                >
                  Confirm Details & Book
                </button>
              </div>
            </Popup>
          )}
        </Map>
        
        {/* Navigation Indicator Overlay */}
        <div className="absolute bottom-10 right-10 flex flex-col gap-4 pointer-events-none">
           <div className="bg-white/90 backdrop-blur-md p-4 rounded-3xl border border-gray-100 shadow-2xl flex items-center gap-4 transition items-end">
              <div className="text-right">
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Active Search Area</p>
                <p className="text-sm font-bold text-gray-700">{useNearby ? `${radius} km Radius` : 'Global Mode'}</p>
              </div>
              <div className="p-2 bg-brand rounded-xl text-white">
                <Navigation className="w-5 h-5" />
              </div>
           </div>
        </div>
      </div>
    </div>
  );
};

export default Discover;
