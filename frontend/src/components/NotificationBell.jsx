import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Bell, ShieldCheck, X, CheckCheck, Package, ThumbsUp, XCircle } from 'lucide-react';
import { useSelector } from 'react-redux';

const TYPE_ICON = {
  booking_request:   <Package className="w-5 h-5 text-blue-500" />,
  booking_approved:  <ThumbsUp className="w-5 h-5 text-green-500" />,
  booking_cancelled: <XCircle className="w-5 h-5 text-red-500" />,
  general:           <Bell className="w-5 h-5 text-gray-400" />,
};

const NotificationBell = () => {
  const { user } = useSelector((s) => s.auth);
  const navigate = useNavigate();

  const [open,          setOpen]          = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unread,        setUnread]        = useState(0);
  const [loading,       setLoading]       = useState(false);
  const dropRef = useRef(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (dropRef.current && !dropRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Poll unread count every 30s
  useEffect(() => {
    if (!user) return;
    const fetchCount = async () => {
      try {
        const { data } = await axios.get('http://localhost:5000/api/notifications/unread-count', {
          headers: { Authorization: `Bearer ${user.token}` },
        });
        setUnread(data.count);
      } catch (_) {}
    };
    fetchCount();
    const interval = setInterval(fetchCount, 30000);
    return () => clearInterval(interval);
  }, [user]);

  const openDropdown = async () => {
    if (!user) return navigate('/login');
    setOpen(o => !o);
    if (!open) {
      setLoading(true);
      try {
        const config = { headers: { Authorization: `Bearer ${user.token}` } };
        const { data } = await axios.get('http://localhost:5000/api/notifications', config);
        setNotifications(data);
        // Mark all as read
        await axios.patch('http://localhost:5000/api/notifications/mark-all-read', {}, config);
        setUnread(0);
      } catch (_) {}
      setLoading(false);
    }
  };

  const handleApprove = async (bookingId, notifId, e) => {
    e.stopPropagation();
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      await axios.patch(`http://localhost:5000/api/bookings/${bookingId}/status`, { status: 'Approved' }, config);
      setNotifications(prev => prev.map(n => n._id === notifId ? { ...n, _acted: 'approved' } : n));
    } catch (err) { alert('Failed to approve'); }
  };

  const handleReject = async (bookingId, notifId, e) => {
    e.stopPropagation();
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      await axios.patch(`http://localhost:5000/api/bookings/${bookingId}/status`, { status: 'Cancelled' }, config);
      setNotifications(prev => prev.map(n => n._id === notifId ? { ...n, _acted: 'rejected' } : n));
    } catch (err) { alert('Failed to reject'); }
  };

  if (!user) return null;

  return (
    <div className="relative" ref={dropRef}>
      {/* Bell button */}
      <button
        onClick={openDropdown}
        className="relative p-2 rounded-full hover:bg-gray-100 transition"
        aria-label="Notifications"
      >
        <Bell className="w-6 h-6 text-gray-600" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center shadow">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute right-0 mt-2 w-96 bg-white rounded-2xl shadow-2xl border border-gray-100 z-50 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <h3 className="font-bold text-gray-900 text-base">Notifications</h3>
            <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="max-h-[420px] overflow-y-auto divide-y divide-gray-50">
            {loading ? (
              <div className="flex items-center justify-center py-10">
                <div className="w-7 h-7 border-4 border-gray-100 border-t-brand rounded-full animate-spin" />
              </div>
            ) : notifications.length === 0 ? (
              <div className="flex flex-col items-center py-10 text-center px-6">
                <CheckCheck className="w-10 h-10 text-gray-200 mb-3" />
                <p className="text-gray-400 font-medium">You're all caught up!</p>
              </div>
            ) : (
              notifications.map(n => (
                <div key={n._id} className={`px-5 py-4 hover:bg-gray-50 transition ${!n.isRead ? 'bg-blue-50/40' : ''}`}>
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 shrink-0">{TYPE_ICON[n.type] || TYPE_ICON.general}</div>
                    <div className="flex-grow min-w-0">
                      <p className="font-bold text-gray-900 text-sm">{n.title}</p>
                      <p className="text-gray-500 text-xs mt-0.5 leading-relaxed">{n.message}</p>
                      {n.itemId && (
                        <Link
                          to={`/items/${n.itemId._id}`}
                          onClick={() => setOpen(false)}
                          className="text-xs text-brand font-semibold hover:underline mt-1 block"
                        >
                          View Item →
                        </Link>
                      )}
                      <p className="text-gray-300 text-[10px] mt-1">{new Date(n.createdAt).toLocaleString()}</p>

                      {/* Approve/Reject for booking requests */}
                      {n.type === 'booking_request' && n.bookingId && !n._acted && (
                        <div className="flex gap-2 mt-3">
                          <button
                            onClick={(e) => handleApprove(n.bookingId._id || n.bookingId, n._id, e)}
                            className="flex items-center gap-1.5 text-xs bg-green-100 text-green-700 font-bold px-3 py-1.5 rounded-full hover:bg-green-200 transition"
                          >
                            <ThumbsUp className="w-3 h-3" /> Approve
                          </button>
                          <button
                            onClick={(e) => handleReject(n.bookingId._id || n.bookingId, n._id, e)}
                            className="flex items-center gap-1.5 text-xs bg-red-100 text-red-700 font-bold px-3 py-1.5 rounded-full hover:bg-red-200 transition"
                          >
                            <XCircle className="w-3 h-3" /> Decline
                          </button>
                        </div>
                      )}
                      {n._acted === 'approved' && <p className="text-green-600 text-xs font-bold mt-2">✓ Approved</p>}
                      {n._acted === 'rejected' && <p className="text-red-500 text-xs font-bold mt-2">✗ Declined</p>}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
