import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useSelector } from 'react-redux';
import Map, { Marker } from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';
import { ShieldCheck, Heart, Star, Pencil, Trash2, Send, AlertTriangle, MapPin, Navigation } from 'lucide-react';

/* ─── Star rating picker ─── */
const StarPicker = ({ value, onChange }) => (
  <div className="flex gap-1">
    {[1,2,3,4,5].map(n => (
      <button key={n} type="button" onClick={() => onChange(n)}>
        <Star className={`w-6 h-6 transition ${n <= value ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300 hover:text-yellow-300'}`} />
      </button>
    ))}
  </div>
);

/* ─── Star display ─── */
const StarDisplay = ({ rating }) => (
  <div className="flex gap-0.5">
    {[1,2,3,4,5].map(n => (
      <Star key={n} className={`w-4 h-4 ${n <= rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-200'}`} />
    ))}
  </div>
);

const FALLBACK = 'https://images.unsplash.com/photo-1541560052-5e137f229371?q=80&w=1200';

const ItemDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector((s) => s.auth);

  const [item,           setItem]           = useState(null);
  const [startDate,      setStartDate]      = useState('');
  const [endDate,        setEndDate]        = useState('');
  const [isBooking,      setIsBooking]      = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [relatedItems,   setRelatedItems]   = useState([]);
  const [inWishlist,     setInWishlist]     = useState(false);
  const [deleting,       setDeleting]       = useState(false);

  // reviews
  const [reviews,       setReviews]       = useState([]);
  const [myRating,      setMyRating]      = useState(0);
  const [myComment,     setMyComment]     = useState('');
  const [submitting,    setSubmitting]    = useState(false);
  const [imgError,      setImgError]      = useState(false);

  /* ── Fetch item + related + wishlist ── */
  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await axios.get(`http://localhost:5000/api/items/${id}`);
        setItem(data);

        if (data.category) {
          const rel = await axios.get(`http://localhost:5000/api/items?category=${encodeURIComponent(data.category)}`);
          setRelatedItems(rel.data.filter(i => i._id !== data._id).slice(0, 3));
        }

        if (user) {
          const profile = await axios.get('http://localhost:5000/api/users/profile', {
            headers: { Authorization: `Bearer ${user.token}` },
          });
          const wl = profile.data.wishlist || [];
          setInWishlist(!!wl.find(w => (w._id || w) === data._id));
        }
      } catch (err) { console.error(err); }
    };
    if (id) load();
  }, [id, user]);

  /* ── Fetch reviews ── */
  useEffect(() => {
    if (!id) return;
    axios.get(`http://localhost:5000/api/reviews/${id}`)
      .then(r => setReviews(r.data))
      .catch(console.error);
  }, [id]);

  /* ── Helpers ── */
  const calculateDays = () => {
    if (!startDate || !endDate) return 0;
    const diff = Math.abs(new Date(endDate) - new Date(startDate));
    return Math.ceil(diff / 86400000) + 1;
  };

  const isOwner = user && item && (
    item.ownerId?._id === user._id || item.ownerId === user._id
  );

  /* ── Booking ── */
  const handleBooking = async () => {
    if (!user) { alert('Please login first'); return navigate('/login'); }
    const days = calculateDays();
    if (days <= 0) return alert('Invalid dates');
    setIsBooking(true);
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      await axios.post('http://localhost:5000/api/bookings', {
        itemId: item._id,
        ownerId: item.ownerId?._id || item.ownerId,
        startDate, endDate,
        totalPrice: days * item.pricePerDay,
      }, config);
      setBookingSuccess(true);
      setTimeout(() => navigate('/dashboard'), 3000);
    } catch (err) {
      alert(err.response?.data?.message || 'Error booking item');
    } finally { setIsBooking(false); }
  };

  /* ── Wishlist toggle ── */
  const toggleWishlist = async () => {
    if (!user) return alert('Please login first');
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      await axios.post('http://localhost:5000/api/users/wishlist', { itemId: item._id }, config);
      setInWishlist(!inWishlist);
    } catch (err) { console.error(err); }
  };

  /* ── Delete item ── */
  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this listing? This cannot be undone.')) return;
    setDeleting(true);
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      await axios.delete(`http://localhost:5000/api/items/${id}`, config);
      navigate('/dashboard');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete');
      setDeleting(false);
    }
  };

  /* ── Submit review ── */
  const submitReview = async (e) => {
    e.preventDefault();
    if (!user) return alert('Please login to leave a review');
    if (!myRating) return alert('Please select a star rating');
    if (!myComment.trim()) return alert('Please write a comment');
    setSubmitting(true);
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      const { data: newReview } = await axios.post(`http://localhost:5000/api/reviews/${id}`, {
        rating: myRating, comment: myComment,
      }, config);
      // Replace or prepend
      setReviews(prev => {
        const others = prev.filter(r => r.userId?._id !== user._id);
        return [newReview, ...others];
      });
      setMyRating(0);
      setMyComment('');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to submit review');
    } finally { setSubmitting(false); }
  };

  /* ── Delete own review ── */
  const deleteReview = async (reviewId) => {
    if (!window.confirm('Delete your review?')) return;
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      await axios.delete(`http://localhost:5000/api/reviews/${reviewId}`, config);
      setReviews(prev => prev.filter(r => r._id !== reviewId));
    } catch (err) { alert('Failed to delete review'); }
  };

  if (!item) return (
    <div className="flex items-center justify-center py-32">
      <div className="w-10 h-10 border-4 border-gray-100 border-t-brand rounded-full animate-spin" />
    </div>
  );

  const days  = calculateDays();
  const total = days > 0 ? days * item.pricePerDay : 0;
  const avgRating = reviews.length ? (reviews.reduce((s,r)=>s+r.rating,0)/reviews.length).toFixed(1) : null;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row gap-10">

        {/* ── Left: Details ── */}
        <div className="w-full md:w-2/3">

          {/* Hero image */}
          <div className="rounded-3xl overflow-hidden shadow-sm border border-gray-100 mb-8 aspect-video bg-gray-100">
            <img
              src={(!imgError && item.images?.[0]) ? item.images[0] : FALLBACK}
              alt={item.title}
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
          </div>

          {/* Title + controls */}
          <div className="flex flex-wrap justify-between items-start gap-4 mb-4">
            <div className="flex-grow">
              <h1 className="text-4xl font-black text-gray-900 leading-tight">{item.title}</h1>
              {avgRating && (
                <div className="flex items-center gap-2 mt-1">
                  <StarDisplay rating={Math.round(avgRating)} />
                  <span className="text-sm text-gray-500 font-medium">{avgRating} ({reviews.length} review{reviews.length!==1?'s':''})</span>
                </div>
              )}
            </div>

            {/* Wishlist + owner buttons */}
            <div className="flex items-center gap-2 shrink-0">
              <button onClick={toggleWishlist}
                className={`p-3 rounded-full border transition ${inWishlist ? 'bg-red-50 border-red-200 text-red-500' : 'bg-white border-gray-200 text-gray-400 hover:text-red-500'}`}>
                <Heart className={`w-5 h-5 ${inWishlist ? 'fill-current' : ''}`} />
              </button>

              {isOwner && (
                <>
                  <Link to={`/items/${id}/edit`}
                    className="flex items-center gap-2 px-4 py-2 rounded-full border border-blue-200 bg-blue-50 text-blue-700 font-bold text-sm hover:bg-blue-100 transition">
                    <Pencil className="w-4 h-4" /> Edit
                  </Link>
                  <button onClick={handleDelete} disabled={deleting}
                    className="flex items-center gap-2 px-4 py-2 rounded-full border border-red-200 bg-red-50 text-red-600 font-bold text-sm hover:bg-red-100 transition disabled:opacity-50">
                    <Trash2 className="w-4 h-4" /> {deleting ? 'Deleting…' : 'Delete'}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Host info */}
          <div className="flex items-center gap-4 mb-6 pb-6 border-b border-gray-100">
            <div className="w-12 h-12 rounded-full overflow-hidden bg-gray-100 shrink-0">
              <img src={item.ownerId?.avatar || 'https://via.placeholder.com/150'} alt="owner" className="w-full h-full object-cover"/>
            </div>
            <div>
              <p className="font-bold text-gray-900">Hosted by {item.ownerId?.name || 'Trusted Host'}</p>
              <div className="flex items-center gap-1 text-sm text-green-600 font-medium">
                <ShieldCheck className="w-4 h-4" />
                Trust Score: {item.ownerId?.trustScore || 100} • Verified
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="mb-10">
            <h3 className="text-xl font-bold text-gray-900 mb-2">About this Item</h3>
            <p className="text-gray-600 leading-relaxed">{item.description || 'This item is in amazing condition and ready to rent!'}</p>
          </div>

          {/* Location Map */}
          {item.location?.coordinates && (
            <div className="mb-12">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-gray-900">Pickup Location</h3>
                <a 
                  href={`https://www.google.com/maps/dir/?api=1&destination=${item.location.coordinates[1]},${item.location.coordinates[0]}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-sm font-bold text-brand bg-brand/5 px-4 py-2 rounded-xl border border-brand/10 hover:bg-brand/10 transition"
                >
                  <Navigation className="w-4 h-4" /> Get Directions
                </a>
              </div>
              
              {item.pickupAddress && (
                <div className="flex items-start gap-3 p-6 mb-6 bg-gray-50 border border-gray-100 rounded-3xl group hover:border-brand/30 transition duration-500">
                  <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center border border-gray-100 shadow-sm text-brand flex-shrink-0">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Collection Point</p>
                    <p className="text-gray-900 font-bold leading-relaxed">{item.pickupAddress}</p>
                  </div>
                </div>
              )}
              <div className="rounded-[2.5rem] overflow-hidden border-2 border-gray-100 shadow-sm h-[300px] relative group">
                <Map
                  initialViewState={{
                    longitude: item.location.coordinates[0],
                    latitude: item.location.coordinates[1],
                    zoom: 14
                  }}
                  mapStyle="https://basemaps.cartocdn.com/gl/positron-gl-style/style.json"
                  scrollZoom={false}
                >
                  <Marker longitude={item.location.coordinates[0]} latitude={item.location.coordinates[1]} anchor="bottom">
                    <div className="relative">
                      <MapPin className="w-8 h-8 text-brand fill-white filter drop-shadow-lg" />
                      <div className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-white" />
                    </div>
                  </Marker>
                </Map>
                <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm px-4 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-500 shadow-lg pointer-events-none transition group-hover:translate-x-1">
                   Precise coordinate-locked location
                </div>
              </div>
            </div>
          )}

          {/* ── Reviews Section ── */}
          <div className="border-t border-gray-100 pt-10">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              Reviews {avgRating && <span className="text-lg font-normal text-gray-400 ml-2">({avgRating} avg)</span>}
            </h2>

            {/* Submit form */}
            {user ? (
              <form onSubmit={submitReview} className="bg-gray-50 rounded-2xl p-6 mb-8 border border-gray-100">
                <p className="font-bold text-gray-800 mb-3">Leave a Review</p>
                <div className="mb-4">
                  <StarPicker value={myRating} onChange={setMyRating} />
                </div>
                <textarea
                  value={myComment}
                  onChange={e => setMyComment(e.target.value)}
                  placeholder="Share your experience with this item…"
                  rows={3}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-brand outline-none resize-none text-sm mb-4"
                />
                <button type="submit" disabled={submitting}
                  className="flex items-center gap-2 bg-brand text-white px-6 py-2.5 rounded-full font-bold text-sm hover:bg-brand-hover transition disabled:opacity-50">
                  <Send className="w-4 h-4" />
                  {submitting ? 'Submitting…' : 'Submit Review'}
                </button>
              </form>
            ) : (
              <div className="bg-orange-50 border border-orange-100 rounded-2xl p-5 mb-8 flex items-center gap-3 text-orange-700">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <span className="font-medium"><Link to="/login" className="font-bold underline">Log in</Link> to leave a review.</span>
              </div>
            )}

            {/* Review list */}
            {reviews.length === 0 ? (
              <p className="text-gray-400 italic text-center py-8">No reviews yet. Be the first!</p>
            ) : (
              <div className="flex flex-col gap-5">
                {reviews.map(r => (
                  <div key={r._id} className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-center gap-3">
                        <img src={r.userId?.avatar || 'https://via.placeholder.com/150'} alt="" className="w-9 h-9 rounded-full object-cover bg-gray-100"/>
                        <div>
                          <p className="font-bold text-gray-900 text-sm">{r.userId?.name || 'Anonymous'}</p>
                          <p className="text-xs text-gray-400">{new Date(r.createdAt).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <StarDisplay rating={r.rating} />
                        {user && r.userId?._id === user._id && (
                          <button onClick={() => deleteReview(r._id)} className="text-red-400 hover:text-red-600 transition ml-2">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-gray-600 text-sm leading-relaxed">{r.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── Right: Booking Widget ── */}
        <div className="w-full md:w-1/3">
          <div className="bg-white p-6 rounded-3xl shadow-lg border border-gray-100 sticky top-24">
            <div className="mb-6">
              <span className="text-3xl font-black text-gray-900">₹{item.pricePerDay}</span>
              <span className="text-gray-500 font-medium"> / day</span>
              {item.depositAmount > 0 && (
                <p className="text-xs text-gray-400 mt-1">+ ₹{item.depositAmount} refundable deposit</p>
              )}
            </div>

            {isOwner ? (
              <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 text-center text-blue-700 font-semibold text-sm">
                This is your listing. You cannot book your own item.
              </div>
            ) : !bookingSuccess ? (
              <div className="flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-0 border border-gray-200 rounded-2xl bg-gray-50 overflow-hidden">
                  <div className="flex flex-col px-3 py-3 border-r border-gray-200">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Check-In</label>
                    <input type="date" value={startDate} min={new Date().toISOString().split('T')[0]}
                      onChange={e => setStartDate(e.target.value)}
                      className="bg-transparent outline-none text-sm font-semibold text-gray-800" />
                  </div>
                  <div className="flex flex-col px-3 py-3">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Check-Out</label>
                    <input type="date" value={endDate} min={startDate || new Date().toISOString().split('T')[0]}
                      onChange={e => setEndDate(e.target.value)}
                      className="bg-transparent outline-none text-sm font-semibold text-gray-800" />
                  </div>
                </div>

                {days > 0 && (
                  <div className="bg-gray-50 rounded-xl p-4 text-sm space-y-1">
                    <div className="flex justify-between text-gray-600"><span>₹{item.pricePerDay} × {days} day{days>1?'s':''}</span><span>₹{item.pricePerDay * days}</span></div>
                    {item.depositAmount > 0 && <div className="flex justify-between text-gray-400"><span>Deposit (refundable)</span><span>₹{item.depositAmount}</span></div>}
                    <div className="flex justify-between font-black text-gray-900 text-base pt-2 border-t border-gray-200 mt-2"><span>Total</span><span>₹{total}</span></div>
                  </div>
                )}

                <button onClick={handleBooking}
                  disabled={isBooking || !startDate || !endDate}
                  className="w-full bg-brand text-white font-bold text-lg py-4 rounded-xl hover:bg-brand-hover transition shadow hover:shadow-lg disabled:bg-gray-200 disabled:text-gray-400 disabled:shadow-none">
                  {isBooking ? 'Processing…' : 'Reserve'}
                </button>
                <p className="text-center text-xs text-gray-400">You won't be charged yet</p>
              </div>
            ) : (
              <div className="flex flex-col items-center text-center py-8">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                  <ShieldCheck className="w-8 h-8 text-green-500" />
                </div>
                <h3 className="text-xl font-bold mb-2">Booking Requested!</h3>
                <p className="text-gray-500 text-sm mb-2">Redirecting to your Dashboard…</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Related Items ── */}
      {relatedItems.length > 0 && (
        <div className="mt-14 pt-10 border-t border-gray-100">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">More in {item.category}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {relatedItems.map(r => (
              <Link key={r._id} to={`/items/${r._id}`}
                className="border border-gray-100 rounded-2xl overflow-hidden hover:shadow-md transition bg-white group block">
                <div className="h-40 overflow-hidden bg-gray-100">
                  <img src={r.images?.[0] || FALLBACK} alt={r.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
                </div>
                <div className="p-4">
                  <h4 className="font-bold text-gray-900 truncate group-hover:text-brand transition">{r.title}</h4>
                  <div className="flex items-center gap-1 text-xs text-green-600 font-medium mt-1 mb-2">
                    <ShieldCheck className="w-3 h-3" /> {r.ownerId?.name || 'Host'}
                  </div>
                  <span className="text-sm font-black text-brand">₹{r.pricePerDay}<span className="text-xs text-gray-400 font-normal">/day</span></span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ItemDetail;
