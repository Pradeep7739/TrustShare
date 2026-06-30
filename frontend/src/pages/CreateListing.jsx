import { useState, useEffect } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import Map, { Marker } from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';
import { ImageIcon, Wand2, MapPin, Navigation } from 'lucide-react';

const CreateListing = () => {
  const { user } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '', description: '', category: 'Electronics', pricePerDay: '', depositAmount: '',
    pickupAddress: ''
  });
  const [imageFile, setImageFile] = useState(null);
  const [preview, setPreview] = useState(null);
  
  // Map state
  const [viewState, setViewState] = useState({
    longitude: 77.5946, // Default Bangalore
    latitude: 12.9716,
    zoom: 12
  });
  const [marker, setMarker] = useState({
    longitude: 77.5946,
    latitude: 12.9716
  });

  useEffect(() => {
    if (!user) navigate('/login');
    // Attempt to grab physical location for the map marker
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition((pos) => {
        const { longitude, latitude } = pos.coords;
        setViewState({ longitude, latitude, zoom: 14 });
        setMarker({ longitude, latitude });
      });
    }
  }, [user, navigate]);

  const onMapClick = (e) => {
    setMarker({
      longitude: e.lngLat.lng,
      latitude: e.lngLat.lat
    });
  };

  const onChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setPreview(URL.createObjectURL(file));
    }
  };

  const handleAISuggest = async () => {
    if (!formData.title || !formData.category) return alert("Enter a title and category first!");
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      const { data } = await axios.post('http://localhost:5000/api/items/suggest-price', {
         title: formData.title,
         category: formData.category,
         condition: "Good"
      }, config);
      setFormData(prev => ({ ...prev, pricePerDay: data.suggestedPrice }));
    } catch (err) {
      console.error(err);
      alert("AI failed to suggest price");
    }
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      
      let imageUrl = '';
      if (imageFile) {
        const uploadData = new FormData();
        uploadData.append('image', imageFile);
        const uploadRes = await axios.post('http://localhost:5000/api/upload', uploadData, config);
        imageUrl = uploadRes.data.url;
      }

      const uploadPayload = {
        ...formData,
        images: imageUrl ? [imageUrl] : [],
        location: {
          type: 'Point',
          coordinates: [marker.longitude, marker.latitude]
        },
        pickupAddress: formData.pickupAddress
      };

      await axios.post('http://localhost:5000/api/items', uploadPayload, config);
      navigate('/dashboard');
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Error creating listing');
    }
    setLoading(false);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <div className="bg-white p-10 rounded-[2.5rem] shadow-xl border border-gray-100">
        <h1 className="text-4xl font-black text-gray-900 mb-8 tracking-tight">List a new item</h1>
        
        <form onSubmit={onSubmit} className="flex flex-col gap-10">
          
          {/* Section 1: Basic Info */}
          <section>
            <h3 className="text-lg font-bold text-gray-400 uppercase tracking-widest mb-6">1. Basic Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="flex flex-col">
                <label className="font-bold text-gray-700 mb-2">Item Title</label>
                <input type="text" name="title" required placeholder="e.g. Sony A7 III Camera" 
                  value={formData.title} onChange={onChange} 
                  className="px-5 py-4 rounded-2xl border-2 border-gray-100 focus:border-brand bg-gray-50/50 outline-none transition" />
              </div>
              <div className="flex flex-col">
                <label className="font-bold text-gray-700 mb-2">Category</label>
                <select name="category" value={formData.category} onChange={onChange} 
                  className="px-5 py-4 rounded-2xl border-2 border-gray-100 focus:border-brand bg-gray-50/50 outline-none transition">
                  <option value="Electronics">Electronics</option>
                  <option value="Furniture">Furniture</option>
                  <option value="Books">Books</option>
                  <option value="Vehicles">Vehicles</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>
            <div className="flex flex-col mt-8">
              <label className="font-bold text-gray-700 mb-2">Detailed Description</label>
              <textarea name="description" required rows="4" placeholder="Tell us about the item condition, features, and what's included..."
                value={formData.description} onChange={onChange} 
                className="px-5 py-4 rounded-2xl border-2 border-gray-100 focus:border-brand bg-gray-50/50 outline-none transition resize-none" />
            </div>
          </section>

          {/* Section 2: Precise Location */}
          <section>
            <div className="flex justify-between items-center mb-6">
               <h3 className="text-lg font-bold text-gray-400 uppercase tracking-widest">2. Set Point Location</h3>
               <button 
                 type="button"
                 onClick={() => {
                   if ("geolocation" in navigator) {
                     navigator.geolocation.getCurrentPosition((pos) => {
                       const { longitude, latitude } = pos.coords;
                       setViewState({ longitude, latitude, zoom: 15 });
                       setMarker({ longitude, latitude });
                     });
                   }
                 }}
                 className="flex items-center gap-2 text-xs font-bold text-brand bg-brand/5 px-4 py-2 rounded-xl border border-brand/10 hover:bg-brand/10 transition"
               >
                  <Navigation className="w-3 h-3" /> Use Current Location
               </button>
            </div>

            <div className="mb-8">
              <label className="block text-xs font-black text-gray-700 uppercase tracking-widest mb-3">
                Pickup Address / Precise Landmark
              </label>
              <input 
                type="text" 
                name="pickupAddress" 
                required 
                placeholder="e.g. Near main gate of Central Library, or Hostel Room 302"
                value={formData.pickupAddress} 
                onChange={onChange} 
                className="w-full px-5 py-4 rounded-2xl border-2 border-gray-100 focus:border-brand bg-gray-50/50 outline-none transition font-medium" 
              />
              <p className="mt-2 text-[10px] text-gray-400 font-bold uppercase tracking-widest">Provide a clear description to help the renter find the collection point.</p>
            </div>
            
            <div className="rounded-[2rem] overflow-hidden border-2 border-gray-100 shadow-inner group relative">
              <div className="h-[400px] w-full">
                <Map
                  {...viewState}
                  onMove={evt => setViewState(evt.viewState)}
                  onClick={onMapClick}
                  mapStyle="https://basemaps.cartocdn.com/gl/positron-gl-style/style.json"
                >
                  <Marker longitude={marker.longitude} latitude={marker.latitude} anchor="bottom">
                    <div className="relative transform hover:scale-110 transition duration-300">
                       <MapPin className="w-10 h-10 text-brand fill-white filter drop-shadow-xl" />
                       <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-white animate-pulse" />
                    </div>
                  </Marker>
                </Map>
              </div>
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-white/90 backdrop-blur-md px-6 py-3 rounded-2xl border border-gray-200 shadow-2xl flex items-center gap-4 transition group-hover:scale-105">
                 <p className="text-sm font-bold text-gray-500">Selected Coordinates:</p>
                 <code className="bg-gray-100 px-3 py-1 rounded-lg text-brand font-black text-xs">
                   {marker.latitude.toFixed(4)}, {marker.longitude.toFixed(4)}
                 </code>
              </div>
              <div className="absolute top-6 left-6 right-6 pointer-events-none">
                 <div className="bg-brand/90 backdrop-blur-sm text-white px-5 py-3 rounded-xl text-sm font-bold shadow-lg inline-block">
                    Click anywhere on the map to set the precise pickup point
                 </div>
              </div>
            </div>
          </section>

          {/* Section 3: Pricing & Photos */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <div className="flex flex-col">
              <div className="flex justify-between items-center mb-4">
                 <h3 className="text-lg font-bold text-gray-400 uppercase tracking-widest">3. Pricing</h3>
                 <button type="button" onClick={handleAISuggest} 
                   className="flex items-center gap-2 text-xs text-purple-600 bg-purple-50 px-3 py-1.5 rounded-full font-bold hover:bg-purple-100 transition shadow-sm">
                   <Wand2 className="w-4 h-4" /> AI Suggest
                 </button>
              </div>
              <div className="p-8 border-2 border-purple-100 bg-purple-50/20 rounded-[2rem] gap-6 flex flex-col">
                 <div className="flex flex-col">
                  <label className="font-bold text-gray-700 mb-2">Price per Day (₹)</label>
                  <input type="number" name="pricePerDay" required placeholder="0" 
                    value={formData.pricePerDay} onChange={onChange} 
                    className="px-5 py-4 rounded-2xl border-2 border-white bg-white focus:border-purple-300 outline-none shadow-sm transition text-xl font-black text-purple-700" />
                </div>
                <div className="flex flex-col">
                  <label className="font-bold text-gray-700 mb-2">Security Deposit (₹)</label>
                  <input type="number" name="depositAmount" required placeholder="0"
                    value={formData.depositAmount} onChange={onChange} 
                    className="px-5 py-4 rounded-2xl border-2 border-white bg-white focus:border-purple-300 outline-none shadow-sm transition text-xl font-black text-purple-700" />
                </div>
              </div>
            </div>

            <div className="flex flex-col">
              <h3 className="text-lg font-bold text-gray-400 uppercase tracking-widest mb-4">4. Item Photo</h3>
              <div className="w-full flex-grow flex items-center justify-center p-2 border-2 border-dashed border-gray-200 rounded-[2rem] relative overflow-hidden bg-gray-50/50 hover:border-brand/40 group transition">
                 {preview ? (
                   <div className="w-full h-full relative p-2">
                     <img src={preview} alt="Preview" className="w-full h-full object-cover rounded-3xl" />
                     <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white font-black text-lg">Change Photo</div>
                   </div>
                 ) : (
                   <div className="flex flex-col items-center py-10 transition group-hover:scale-110">
                      <div className="w-20 h-20 bg-white rounded-3xl shadow-sm flex items-center justify-center mb-4">
                        <ImageIcon className="w-10 h-10 text-brand" />
                      </div>
                      <p className="text-gray-900 font-bold text-lg">Click to Upload</p>
                      <p className="text-gray-400 text-sm font-medium">Clear photos attract 3x more rentals</p>
                   </div>
                 )}
                 <input type="file" onChange={handleFileChange} accept="image/*" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
              </div>
            </div>
          </div>

          <button type="submit" disabled={loading} 
            className="w-full mt-4 bg-brand text-white text-2xl font-black py-6 rounded-[2rem] shadow-2xl shadow-brand/20 hover:bg-brand-hover transition-all transform hover:-translate-y-1 active:scale-95 disabled:opacity-50">
            {loading ? 'Publishing your listing...' : 'Publish Listing'}
          </button>
        </form>
      </div>
    </div>
  );
};
export default CreateListing;
