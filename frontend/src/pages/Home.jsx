import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { 
  Search, ChevronRight, ShieldCheck, Heart, Star, 
  Smartphone, Sofa, BookOpen, Car, Zap, Target, 
  ShieldAlert, ExternalLink, Globe, LayoutGrid, PlusCircle
} from 'lucide-react';

const CATEGORIES = [
  { name: 'All',         icon: <LayoutGrid className="w-5 h-5"/>,  color: 'bg-gray-100 text-gray-600' },
  { name: 'Electronics', icon: <Smartphone className="w-5 h-5"/>, color: 'bg-blue-50 text-blue-600 border-blue-100 hover:bg-blue-100' },
  { name: 'Furniture',   icon: <Sofa className="w-5 h-5"/>,       color: 'bg-amber-50 text-amber-600 border-amber-100 hover:bg-amber-100' },
  { name: 'Books',       icon: <BookOpen className="w-5 h-5"/>,   color: 'bg-green-50 text-green-600 border-green-100 hover:bg-green-100' },
  { name: 'Vehicles',    icon: <Car className="w-5 h-5"/>,        color: 'bg-purple-50 text-purple-600 border-purple-100 hover:bg-purple-100' },
];

const FALLBACK_IMAGES = {
  Electronics: 'https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=800',
  Furniture:   'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?q=80&w=800',
  Books:       'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?q=80&w=800',
  Vehicles:    'https://images.unsplash.com/photo-1511919884226-fd3cad34687c?q=80&w=800',
  Other:       'https://images.unsplash.com/photo-1523275335684-37898b6baf30?q=80&w=800',
};

const ItemCard = ({ item, badge }) => {
  const [imgError, setImgError] = useState(false);
  if (!item) return null;

  const fallback = FALLBACK_IMAGES[item.category] || FALLBACK_IMAGES.Other;
  const imgSrc = (!imgError && item.images && item.images.length > 0) ? item.images[0] : fallback;

  return (
    <motion.div 
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      whileHover={{ y: -5 }} 
      transition={{ duration: 0.3 }} 
      className="h-full"
    >
      <Link to={`/items/${item._id}`} className="block h-full bg-white rounded-4xl overflow-hidden border border-gray-100 shadow-sm hover:shadow-2xl transition-all group relative">
        {badge && (
          <div className="absolute top-4 left-4 z-10">
            <span className={`text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest shadow-sm ${
              badge === 'New' ? 'bg-brand text-white' : 
              badge === 'Rented' ? 'bg-orange-500 text-white' : 'bg-green-500 text-white'
            }`}>
              {badge}
            </span>
          </div>
        )}
        <div className="relative h-56 overflow-hidden bg-gray-100">
          <img
            src={imgSrc}
            alt={item.title}
            onError={() => setImgError(true)}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
          />
        </div>
        <div className="p-6">
          <div className="flex justify-between items-start mb-2">
            <h3 className="font-black text-gray-900 text-lg truncate group-hover:text-brand transition-colors">
              {item.title}
            </h3>
            <Heart className="w-5 h-5 text-gray-300 hover:text-red-500 transition cursor-pointer" />
          </div>
          <p className="text-gray-400 text-xs mb-4 line-clamp-1">{item.description}</p>
          
          <div className="flex items-center justify-between mt-auto">
            <div>
              <span className="text-2xl font-black text-gray-900">₹{item.pricePerDay}</span>
              <span className="text-gray-400 text-xs font-bold uppercase tracking-tighter"> /day</span>
            </div>
            <div className="flex items-center gap-1 text-xs font-black text-green-600 bg-green-50 px-2 py-1 rounded-lg uppercase">
               T: {item.ownerId?.trustScore || 100}
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
};


const Home = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [allItems, setAllItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('All');

  useEffect(() => {
    const fetchItems = async () => {
      try {
        setLoading(true);
        const { data } = await axios.get('http://localhost:5000/api/items');
        setAllItems(data || []);
      } catch (err) { console.error('Error fetching items:', err); }
      finally { setLoading(false); }
    };
    fetchItems();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = encodeURIComponent(searchQuery);
    navigate(`/discover?q=${q}&category=${selectedCategory}`);
  };

  const newItems     = Array.isArray(allItems) ? [...allItems].sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 4) : [];
  const rentedItems  = Array.isArray(allItems) ? allItems.filter(i => !i.isAvailable).slice(0, 4) : [];
  const filteredItems = activeCategory === 'All' 
    ? allItems 
    : allItems.filter(item => item.category === activeCategory);

  return (
    <div className="flex flex-col min-h-screen bg-gray-50 overflow-x-hidden">
      {/* Hero */}
      <section className="relative bg-[#0A0A0A] text-white py-32 px-4 overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=2000" className="w-full h-full object-cover opacity-10 grayscale" alt=""/>
          <div className="absolute inset-0 bg-linear-to-b from-brand/5 via-transparent to-black" />
        </div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative z-10 max-w-6xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-6 py-2 mb-8 rounded-full bg-white/5 border border-white/10 backdrop-blur-xl">
             <div className="w-2 h-2 bg-brand rounded-full animate-ping"></div>
             <span className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-400">Next Gen Peer-to-Peer</span>
          </div>
          <h1 className="text-6xl md:text-8xl font-black  leading-[0.9] mb-8  montserrat">
            Rent Smarter <span className="text-brand">Together</span>
          </h1>
          <p className="text-lg text-gray-400 mb-12 max-w-2xl mx-auto font-medium leading-relaxed">
            Verified student peer-to-peer item rental ecosystem.
          </p>

          <form onSubmit={handleSearch} className="max-w-4xl mx-auto bg-[#1A1A1A] p-3 rounded-[2.5rem] border border-gray-800 shadow-2xl flex flex-col md:flex-row items-center gap-2 group focus-within:border-brand/50 transition">
             <div className="grow flex items-center w-full px-6 py-3">
                <Search className="w-6 h-6 text-gray-500 mr-4" />
                <input 
                  type="text" placeholder="What are you looking for?" 
                  className="bg-transparent outline-none text-xl w-full font-bold placeholder:text-gray-700"
                  value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                />
             </div>
             <button type="submit" className="w-full md:w-auto bg-brand text-white px-12 py-5 rounded-4xl font-black uppercase tracking-widest text-sm hover:scale-105 active:scale-95 transition">
                Search
             </button>
          </form>
        </motion.div>
      </section>

      {/* New Arrivals (Horizontal Strip) */}
      <section className="py-20 px-4 max-w-7xl mx-auto w-full">
         <div className="flex justify-between items-end mb-8">
            <div>
               <p className="text-xs font-black text-brand uppercase tracking-widest mb-2">Just Added</p>
               <h2 className="text-3xl font-black text-gray-900  montserrat">New Arrivals</h2>
            </div>
            <Link to="/discover" className="text-xs font-black uppercase hover:text-brand transition">Browse All →</Link>
         </div>
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {newItems.map(item => <ItemCard key={item._id} item={item} badge="New" />)}
         </div>
      </section>

      {/* Browse by Category Section */}
      <section className="py-24 px-4 bg-white border-y border-gray-100">
         <div className="max-w-7xl mx-auto">
            <div className="text-center mb-16">
               <h2 className="text-5xl font-black text-gray-900 montserrat tracking-tighter mb-4">Browse by Category</h2>
               <p className="text-gray-400 font-bold uppercase tracking-widest text-xs">Explore refined collections by students for students</p>
            </div>

            {/* Category Tabs */}
            <div className="flex flex-wrap justify-center gap-4 mb-16">
               {CATEGORIES.map(cat => (
                 <button
                    key={cat.name}
                    onClick={() => setActiveCategory(cat.name)}
                    className={`flex items-center gap-3 px-8 py-4 rounded-full font-black text-sm uppercase tracking-widest transition-all ${
                      activeCategory === cat.name 
                        ? 'bg-brand text-white shadow-xl scale-105' 
                        : 'bg-gray-50 text-gray-400 hover:bg-gray-100'
                    }`}
                 >
                    {cat.icon}
                    {cat.name}
                 </button>
               ))}
            </div>

            {/* Dynamic Grid */}
            <div className="min-h-60 md:min-h-80 lg:min-h-100">
               {filteredItems.length === 0 ? (
                 <motion.div 
                   initial={{ opacity: 0, y: 20 }}
                   animate={{ opacity: 1, y: 0 }}
                   className="flex flex-col items-center justify-center py-20 text-center"
                 >
                    <div className="w-24 h-24 bg-gray-50 rounded-full flex items-center justify-center mb-6 text-gray-200">
                       <PlusCircle className="w-12 h-12" />
                    </div>
                    <h3 className="text-2xl font-black text-gray-900 uppercase italic mb-2">No items in {activeCategory}</h3>
                    <p className="text-gray-400 max-w-sm mb-8 font-medium">Be the first player to list an item in this category and start earning!</p>
                    <button 
                      onClick={() => navigate('/create-listing')}
                      className="bg-brand text-white px-10 py-4 rounded-full font-black uppercase tracking-widest text-sm hover:scale-105 transition"
                    >
                       Add a Listing
                    </button>
                 </motion.div>
               ) : (
                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                    <AnimatePresence mode="popLayout">
                       {filteredItems.map(item => (
                          <ItemCard key={item._id} item={item} />
                       ))}
                    </AnimatePresence>
                 </div>
               )}
            </div>
         </div>
      </section>

      {/* Privacy Summary */}
      <section className="py-32 px-4 bg-[#0A0A0A] text-white">
         <div className="max-w-6xl mx-auto text-center">
            <ShieldAlert className="w-16 h-16 text-brand mx-auto mb-8" />
            <h2 className="text-5xl md:text-7xl font-black montserrat mb-12">Safety First.</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
               <div className="p-8 bg-white/5 border border-white/10 rounded-[2.5rem]">
                  <p className="font-black text-brand uppercase tracking-widest text-xs mb-4">Verification</p>
                  <p className="text-sm font-bold text-gray-400 leading-relaxed">Mandatory AI & Manual checks performed on all student IDs.</p>
               </div>
               <div className="p-8 bg-white/5 border border-white/10 rounded-[2.5rem]">
                  <p className="font-black text-brand uppercase tracking-widest text-xs mb-4">No Middleman</p>
                  <p className="text-sm font-bold text-gray-400 leading-relaxed">Direct peer-to-peer deals with strictly held deposit safeguards.</p>
               </div>
               <div className="p-8 bg-white/5 border border-white/10 rounded-[2.5rem]">
                  <p className="font-black text-brand uppercase tracking-widest text-xs mb-4">Encrypted</p>
                  <p className="text-sm font-bold text-gray-400 leading-relaxed">End-to-end data safety for student privacy at every transaction.</p>
               </div>
            </div>
         </div>
      </section>

      {/* Rented Strips */}
      <section className="py-24 px-4 w-full max-w-7xl mx-auto">
         <h2 className="text-3xl font-black text-gray-900 montserrat mb-12">Active Rentals</h2>
         <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {rentedItems.map(item => <ItemCard key={item._id} item={item} badge="Rented" />)}
         </div>
      </section>

      <Footer />
    </div>
  );
};

const Footer = () => (
  <footer className="bg-gray-900 text-gray-400 py-20 px-4 border-t border-gray-800">
    <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
      <div className="space-y-6">
        <div className="flex items-center gap-2 text-white">
          <div className="w-10 h-10 bg-brand rounded-xl flex items-center justify-center font-black text-xl text-white">T</div>
          <span className="text-2xl font-black tracking-tighter">Trust<span className="text-2xl text-brand">Share</span></span>
        </div>
        <p className="text-sm leading-relaxed">
          The world's most trusted peer-to-peer rental ecosystem for college communities.
        </p>
        <div className="flex gap-4">
          <Link to="#" className="hover:text-brand transition"><Globe className="w-5 h-5 text-gray-500"/></Link>
          <Link to="#" className="hover:text-brand transition"><ExternalLink className="w-5 h-5 text-gray-500"/></Link>
        </div>
      </div>

      <div className="space-y-6">
        <h4 className="text-white font-black uppercase tracking-widest text-xs">Platform</h4>
        <ul className="space-y-4 text-sm font-bold">
          <li><Link to="/discover" className="hover:text-white transition">Discover Items</Link></li>
          <li><Link to="/create-listing" className="hover:text-white transition">Become a Host</Link></li>
          <li><Link to="/dashboard" className="hover:text-white transition">My Dashboard</Link></li>
        </ul>
      </div>

      <div className="space-y-6">
        <h4 className="text-white font-black uppercase tracking-widest text-xs">Resources</h4>
        <ul className="space-y-4 text-sm font-bold">
          <li><Link to="#" className="hover:text-white transition">Trust & Safety</Link></li>
          <li><Link to="#" className="hover:text-white transition">Community Rules</Link></li>
        </ul>
      </div>

      <div className="space-y-6">
        <h4 className="text-white font-black uppercase tracking-widest text-xs">Contact</h4>
        <ul className="space-y-4 text-sm font-bold">
          <li>support@trustshare.com</li>
          <li>+91 912317876</li>
        </ul>
      </div>
    </div>
  </footer>
);
export default Home;
