import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { ShieldAlert, ShieldCheck, XCircle, Navigation, Settings2, MapPin, Phone, Home } from 'lucide-react';

const Dashboard = () => {
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const [myListings, setMyListings] = useState([]);
  const [myRentals,  setMyRentals]  = useState([]);
  const [myIncomes,  setMyIncomes]  = useState([]); // Bookings on my items
  const [myWishlist, setMyWishlist] = useState([]);
  const [profile,    setProfile]    = useState(null);

  useEffect(() => {
    if (!user) {
      navigate('/login');
    } else {
      const fetchListings = async () => {
        try {
          const { data } = await axios.get(`http://localhost:5000/api/items?ownerId=${user._id}`);
          setMyListings(data);
        } catch (err) { console.error(err); }
      };

      const fetchRentals = async () => {
        try {
          const config = { headers: { Authorization: `Bearer ${user.token}` } };
          const { data } = await axios.get(`http://localhost:5000/api/bookings/my`, config);
          setMyRentals(data);
        } catch (err) { console.error(err); }
      };

      const fetchIncomes = async () => {
        try {
          const config = { headers: { Authorization: `Bearer ${user.token}` } };
          const { data } = await axios.get(`http://localhost:5000/api/bookings/my?as=owner`, config);
          setMyIncomes(data);
        } catch (err) { console.error(err); }
      };

      const fetchProfile = async () => {
        try {
          const config = { headers: { Authorization: `Bearer ${user.token}` } };
          const { data } = await axios.get(`http://localhost:5000/api/users/profile`, config);
          setMyWishlist(data.wishlist || []);
          setProfile(data);
        } catch (err) { console.error(err); }
      };

      fetchListings();
      fetchRentals();
      fetchIncomes();
      fetchProfile();
    }
  }, [user, navigate]);

  const handleCancelBooking = async (bookingId) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      await axios.patch(`http://localhost:5000/api/bookings/${bookingId}/cancel`, {}, config);
      setMyRentals(prev => prev.map(b => b._id === bookingId ? { ...b, status: 'Cancelled' } : b));
    } catch (err) { alert('Failed to cancel'); }
  };

  const handleExtend = async (bookingId, currentEnd) => {
    const days = prompt("How many additional days would you like to extend? (Enter a number)");
    if (!days || isNaN(days)) return;
    
    const newDate = new Date(currentEnd);
    newDate.setDate(newDate.getDate() + parseInt(days));

    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      const { data } = await axios.patch(`http://localhost:5000/api/bookings/${bookingId}/extend`, { newEndDate: newDate }, config);
      setMyRentals(prev => prev.map(b => b._id === bookingId ? data : b));
      alert("Extension request successful!");
    } catch (err) {
      alert(err.response?.data?.message || "Failed to extend rental");
    }
  };

  const handleAdjustFee = async (bookingId, currentTotal) => {
    const newTotal = prompt("Enter the new Total Price for this booking (₹):", currentTotal);
    if (!newTotal || isNaN(newTotal)) return;

    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      const { data } = await axios.patch(`http://localhost:5000/api/bookings/${bookingId}/adjust-fee`, { newTotal: parseFloat(newTotal) }, config);
      setMyIncomes(prev => prev.map(b => b._id === bookingId ? data : b));
      alert("Fees adjusted successfully!");
    } catch (err) {
      alert(err.response?.data?.message || "Failed to adjust fees");
    }
  };

  const getDaysRemaining = (endDate) => {
    const remaining = new Date(endDate) - new Date();
    return Math.ceil(remaining / (1000 * 60 * 60 * 24));
  };

  const statusStyle = (status) => {
    if (status === 'Approved')  return 'bg-green-100 text-green-700';
    if (status === 'Cancelled') return 'bg-red-100 text-red-600';
    if (status === 'Completed') return 'bg-gray-100 text-gray-600';
    if (status === 'Active')    return 'bg-brand/10 text-brand';
    return 'bg-blue-100 text-blue-700'; // Pending
  };

  if (!user) return null;

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      {/* Profile card */}
      <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100 flex flex-col md:flex-row gap-8 items-start">
        <div className="flex-shrink-0">
          <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-gray-50 shadow-md">
            <img src={user.avatar || 'https://via.placeholder.com/150'} alt="Profile" className="w-full h-full object-cover" />
          </div>
        </div>
        <div className="flex-grow">
          <h1 className="text-4xl font-extrabold text-gray-900 mb-1">{user.name}</h1>
          <p className="text-gray-500 mb-1">{user.college}</p>
          <div className="flex flex-col gap-1 mb-6 mt-2">
            {profile?.phone && <div className="text-sm text-gray-400"><span className="font-bold text-gray-500">Phone:</span> {profile.phone}</div>}
            {profile?.residentialAddress && <div className="text-sm text-gray-400"><span className="font-bold text-gray-500">Res:</span> {profile.residentialAddress.street}, {profile.residentialAddress.city}</div>}
          </div>
          <div className="flex flex-wrap gap-4">
             <div className="bg-gray-50 px-6 py-4 rounded-2xl border border-gray-100 flex flex-col justify-center min-w-[150px]">
               <span className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">Trust Score</span>
               <span className="text-2xl font-black text-brand">{profile?.trustScore ?? user.trustScore}</span>
             </div>
             <div className="bg-gray-50 px-6 py-4 rounded-2xl border border-gray-100 flex flex-col justify-center min-w-[150px]">
               <span className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">Verification Status</span>
               <div className="flex items-center gap-1">
                 { (profile?.verificationLevel ?? user.verificationLevel) >= 2 ? <ShieldCheck className="w-4 h-4 text-green-500" /> : <ShieldAlert className="w-4 h-4 text-orange-500" /> }
                 <span className={`text-sm font-bold ${(profile?.verificationLevel ?? user.verificationLevel) >= 2 ? 'text-green-600' : 'text-orange-600'}`}>
                   Level {profile?.verificationLevel ?? user.verificationLevel}
                 </span>
               </div>
             </div>
          </div>
        </div>
      </div>

      {/* Activity */}
      <div className="mt-12 w-full flex flex-col gap-8">
        <h2 className="text-3xl font-black text-gray-900 leading-tight">Platform Activity</h2>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">

          {/* Column 1: My Rentals (As Renter) */}
          <div className="flex flex-col gap-6">
            <h3 className="text-xl font-bold flex items-center gap-2">
               <div className="w-2 h-8 bg-brand rounded-full"></div>
               My Rentals
            </h3>

            {myRentals.length === 0 ? (
               <p className="text-gray-400 italic text-sm p-6 bg-gray-50 rounded-2xl">No active rentals yet.</p>
            ) : (
              <div className="flex flex-col gap-4">
                {myRentals.map(booking => {
                  const daysLeft = getDaysRemaining(booking.endDate);
                  return (
                    <div key={booking._id} className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm relative overflow-hidden group hover:shadow-md transition">
                      <div className="flex gap-4 mb-4">
                        <div className="w-20 h-20 rounded-2xl overflow-hidden bg-gray-100 shrink-0">
                          <img src={booking.itemId?.images?.[0] || 'https://via.placeholder.com/150'} alt="" className="w-full h-full object-cover"/>
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-gray-900 truncate">{booking.itemId?.title || 'Camera Rental'}</h4>
                          <span className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-widest ${statusStyle(booking.status)}`}>
                            {booking.status}
                          </span>
                          {booking.itemId?.pickupAddress && (
                            <div className="flex items-start gap-1 mt-2 text-[10px] text-gray-500 font-bold leading-tight">
                               <MapPin className="w-3 h-3 text-brand shrink-0" />
                               <span className="line-clamp-2">{booking.itemId.pickupAddress}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Smart Return AI Logic */}
                      {booking.status === 'Active' && (
                         <div className={`mb-4 p-3 rounded-xl flex items-center justify-between ${daysLeft <= 2 ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
                            <div className="flex items-center gap-2">
                              <div className={`w-2 h-2 rounded-full animate-pulse ${daysLeft <= 2 ? 'bg-red-500' : 'bg-green-500'}`}></div>
                              <span className="text-xs font-black uppercase tracking-tighter">
                                 {daysLeft <= 0 ? 'Due Today' : `${daysLeft} Days Remaining`}
                              </span>
                            </div>
                            <button onClick={() => handleExtend(booking._id, booking.endDate)} className="text-[10px] font-black bg-white px-2 py-1 rounded-lg shadow-sm hover:scale-105 transition">Extend Days</button>
                         </div>
                      )}

                      {/* Host Contact Info (Renter View) */}
                      {!['Cancelled', 'Completed'].includes(booking.status) && booking.ownerId && (
                        <div className="mb-4 p-4 bg-brand/5 border border-brand/10 rounded-2xl flex flex-col gap-3">
                           <p className="text-[10px] font-black text-brand uppercase tracking-widest">Host Contact Information</p>
                           <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full overflow-hidden bg-white border border-brand/20">
                                 <img src={booking.ownerId.avatar || 'https://via.placeholder.com/150'} alt="Host" className="w-full h-full object-cover" />
                              </div>
                              <div className="flex flex-col">
                                 <span className="text-xs font-black text-gray-900">{booking.ownerId.name}</span>
                                 <div className="flex items-center gap-1 text-[10px] text-gray-500 font-bold">
                                    <Phone className="w-2.5 h-2.5 text-brand" /> {booking.ownerId.phone || 'No phone provided'}
                                 </div>
                              </div>
                           </div>
                           {booking.ownerId.residentialAddress && (
                             <div className="flex items-start gap-1.5 text-[10px] text-gray-500 font-bold leading-tight">
                                <Home className="w-2.5 h-2.5 text-brand shrink-0" />
                                <span>{booking.ownerId.residentialAddress.street}, {booking.ownerId.residentialAddress.city}</span>
                             </div>
                           )}
                        </div>
                      )}

                      <div className="flex items-center justify-between mt-auto pt-4 border-t border-gray-50">
                        <span className="font-black text-brand">₹{booking.totalPrice}</span>
                        {!['Cancelled', 'Completed'].includes(booking.status) && (
                           <button onClick={() => handleCancelBooking(booking._id)} className="text-xs font-bold text-red-500 hover:underline">Cancel</button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Column 2: Managed Rentals (As Owner) */}
          <div className="flex flex-col gap-6">
             <h3 className="text-xl font-bold flex items-center gap-2">
               <div className="w-2 h-8 bg-purple-500 rounded-full"></div>
               Managed Rentals
            </h3>
            {myIncomes.length === 0 ? (
               <p className="text-gray-400 italic text-sm p-6 bg-gray-50 rounded-2xl">No items currently rented out.</p>
            ) : (
              <div className="flex flex-col gap-4">
                {myIncomes.map(booking => (
                   <div key={booking._id} className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm">
                      <div className="flex gap-4 mb-4">
                        <div className="w-12 h-12 rounded-full overflow-hidden bg-gray-100">
                           <img src={booking.renterId?.avatar || 'https://via.placeholder.com/150'} alt=""/>
                        </div>
                        <div>
                          <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Renter</p>
                          <p className="font-bold text-gray-900">{booking.renterId?.name || 'Trusted Renter'}</p>
                        </div>
                      </div>

                      {/* Renter Contact Info (Owner View) */}
                      {!['Cancelled', 'Completed'].includes(booking.status) && booking.renterId && (
                        <div className="mb-4 p-4 bg-purple-50 border border-purple-100 rounded-2xl flex flex-col gap-3">
                           <p className="text-[10px] font-black text-purple-600 uppercase tracking-widest">Renter Contact Details</p>
                           <div className="flex items-center gap-3">
                              <div className="flex flex-col">
                                 <div className="flex items-center gap-1 text-[10px] text-gray-600 font-bold mb-1">
                                    <Phone className="w-2.5 h-2.5 text-purple-500" /> {booking.renterId.phone || 'No phone provided'}
                                 </div>
                                 {booking.renterId.residentialAddress && (
                                   <div className="flex items-start gap-1.5 text-[10px] text-gray-500 font-bold leading-tight">
                                      <Home className="w-2.5 h-2.5 text-purple-500 shrink-0" />
                                      <span>{booking.renterId.residentialAddress.street}, {booking.renterId.residentialAddress.city}</span>
                                   </div>
                                 )}
                              </div>
                           </div>
                        </div>
                      )}
                      <div className="flex justify-between items-center bg-gray-50 p-3 rounded-2xl mb-4">
                         <div>
                            <p className="text-[10px] font-black text-gray-400 uppercase">Total Fee</p>
                            <p className="font-black text-lg text-gray-900">₹{booking.totalPrice}</p>
                         </div>
                         <button onClick={() => handleAdjustFee(booking._id, booking.totalPrice)} className="text-xs font-black bg-white border border-gray-100 px-3 py-1.5 rounded-xl hover:bg-gray-100 transition">Adjust Fee</button>
                      </div>
                      <span className={`text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest ${statusStyle(booking.status)}`}>
                        {booking.status}
                      </span>
                   </div>
                ))}
              </div>
            )}
          </div>

          {/* Column 3: My Listings */}
          <div className="flex flex-col gap-6">
            <h3 className="text-xl font-bold flex items-center gap-2">
               <div className="w-2 h-8 bg-green-500 rounded-full"></div>
               Your Listings
            </h3>
            <div className="grid grid-cols-1 gap-4">
               {myListings.map(item => (
                 <Link to={`/items/${item._id}`} key={item._id} className="bg-white p-4 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4 group">
                    <div className="w-16 h-16 rounded-2xl overflow-hidden shrink-0 border border-gray-100">
                       <img src={item.images?.[0] || 'https://via.placeholder.com/150'} alt="" className="w-full h-full object-cover group-hover:scale-110 transition duration-500"/>
                    </div>
                    <div className="min-w-0 flex-grow">
                       <h4 className="font-bold text-gray-900 truncate">{item.title}</h4>
                       <span className="text-sm font-black text-brand">₹{item.pricePerDay}</span>
                    </div>
                 </Link>
               ))}
               <button onClick={() => navigate('/create-listing')} className="p-4 border-2 border-dashed border-gray-200 rounded-3xl text-gray-400 font-bold hover:border-brand hover:text-brand transition flex flex-col items-center justify-center gap-1">
                  <span className="text-2xl">+</span>
                  <span className="text-xs uppercase tracking-widest">New Listing</span>
               </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default Dashboard;
