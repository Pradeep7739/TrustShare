import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Users, ShieldAlert, CheckCircle, XCircle, Eye, Phone, MapPin, Mail, User as UserIcon, X, Loader2, AlertTriangle } from 'lucide-react';

const AdminPanel = () => {
  const { user } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError(null);
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      const { data } = await axios.get('http://localhost:5000/api/users', config);
      setUsers(data);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Access Denied: You must be an authorized admin to view this data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && user.role === 'admin') {
      fetchUsers();
    } else {
      navigate('/');
    }
  }, [user, navigate]);

  const handleUpdateVerification = async (userId, level) => {
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      await axios.patch(`http://localhost:5000/api/users/${userId}/verify`, { verificationLevel: level }, config);
      fetchUsers();
      setSelectedUser(null);
    } catch (err) {
      console.error(err);
      alert('Failed to update verification');
    }
  };

  if (!user) return <div className="text-center py-20 font-bold text-gray-500">Please login to access Admin Panel</div>;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {loading && (
        <div className="fixed inset-0 bg-white/80 backdrop-blur-sm z-[100] flex flex-col items-center justify-center">
            <Loader2 className="w-12 h-12 text-brand animate-spin mb-4" />
            <p className="font-black text-gray-900 animate-pulse uppercase tracking-widest text-xs">Accessing Command Center...</p>
        </div>
      )}

      {error && (
        <div className="mb-8 p-6 bg-red-50 border-2 border-red-100 rounded-[2rem] flex items-center gap-4 text-brand max-w-2xl mx-auto">
            <AlertTriangle className="w-8 h-8 shrink-0" />
            <div>
               <p className="font-black uppercase tracking-widest text-[10px] mb-1">System Error</p>
               <p className="font-bold text-gray-900">{error}</p>
            </div>
        </div>
      )}
      <div className="flex items-center gap-3 mb-8">
        <ShieldAlert className="w-10 h-10 text-brand" />
        <h1 className="text-3xl font-extrabold text-gray-900">Admin Command Center</h1>
      </div>

      <div className="grid md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex flex-col hover:border-brand/30 transition">
          <span className="text-gray-500 font-bold text-sm mb-2 uppercase tracking-wide">Total Users</span>
          <span className="text-4xl font-black text-gray-900">3,492</span>
        </div>
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex flex-col hover:border-brand/30 transition">
          <span className="text-gray-500 font-bold text-sm mb-2 uppercase tracking-wide">Disputed Bookings</span>
          <span className="text-4xl font-black text-brand">14</span>
        </div>
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex flex-col hover:border-brand/30 transition">
          <span className="text-gray-500 font-bold text-sm mb-2 uppercase tracking-wide">Pending ID Uploads</span>
          <span className="text-4xl font-black text-blue-500">89</span>
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-100 bg-gray-50/50 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-gray-500"/> User Management Queue
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-gray-500 text-xs uppercase tracking-wider border-b border-gray-100 bg-gray-50/50">
                <th className="p-4 font-bold text-gray-900">User Details</th>
                <th className="p-4 font-bold text-gray-900">Email Address</th>
                <th className="p-4 font-bold text-gray-900">Phone</th>
                <th className="p-4 font-bold text-gray-900">Verification Status</th>
                <th className="p-4 font-bold text-gray-900">Management Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u._id} className="border-b border-gray-50 hover:bg-gray-50 transition">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full overflow-hidden bg-gray-100 border border-gray-200">
                        <img src={u.avatar || 'https://via.placeholder.com/150'} alt="" className="w-full h-full object-cover" />
                      </div>
                      <span className="font-bold text-gray-900">{u.name}</span>
                    </div>
                  </td>
                  <td className="p-4 text-gray-500 font-medium">{u.email}</td>
                  <td className="p-4 text-gray-500 font-medium">{u.phone || 'N/A'}</td>
                  <td className="p-4">
                    <span className={`px-4 py-1.5 rounded-full text-xs font-bold ${u.verificationLevel >= 2 ? 'bg-green-100 text-green-700' : u.verificationLevel === 1 ? 'bg-orange-100 text-orange-700' : 'bg-gray-100 text-gray-700'}`}>
                      {u.verificationLevel >= 2 ? 'Fully Verified' : u.verificationLevel === 1 ? 'ID Uploaded' : 'Unverified'}
                    </span>
                  </td>
                  <td className="p-4 flex gap-3">
                    <button 
                      onClick={() => setSelectedUser(u)}
                      className="p-2 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-xl transition" 
                      title="View Full Details"
                    >
                      <Eye className="w-5 h-5" />
                    </button>
                    <button 
                      onClick={() => handleUpdateVerification(u._id, 2)}
                      className="p-2 bg-green-50 text-green-600 hover:bg-green-100 rounded-xl transition" 
                      title="Quick Verify"
                    >
                      <CheckCircle className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* User Details Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
           <div className="bg-white w-full max-w-4xl max-h-[90vh] rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-300">
              <div className="p-8 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                  <div className="flex items-center gap-4">
                     <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-white shadow-md">
                        <img src={selectedUser.avatar || 'https://via.placeholder.com/150'} alt="" className="w-full h-full object-cover" />
                     </div>
                     <div>
                        <h2 className="text-2xl font-black text-gray-900">{selectedUser.name}</h2>
                        <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">User Profile Review</p>
                     </div>
                  </div>
                  <button onClick={() => setSelectedUser(null)} className="p-3 hover:bg-gray-200 rounded-full transition">
                     <X className="w-6 h-6 text-gray-500" />
                  </button>
              </div>

              <div className="flex-1 overflow-y-auto p-8">
                 <div className="grid md:grid-cols-2 gap-8 mb-10">
                    <div className="space-y-6">
                       <h4 className="text-xs font-black text-brand uppercase tracking-widest mb-4">Contact Details</h4>
                       <div className="flex items-center gap-3 text-gray-700 bg-gray-50 p-4 rounded-2xl border border-gray-100">
                          <Mail className="w-5 h-5 text-gray-400" />
                          <span className="font-bold">{selectedUser.email}</span>
                       </div>
                       <div className="flex items-center gap-3 text-gray-700 bg-gray-50 p-4 rounded-2xl border border-gray-100">
                          <Phone className="w-5 h-5 text-gray-400" />
                          <span className="font-bold">{selectedUser.phone || 'Not Provided'}</span>
                       </div>
                       <div className="flex items-start gap-3 text-gray-700 bg-gray-50 p-4 rounded-2xl border border-gray-100">
                          <MapPin className="w-5 h-5 text-gray-400 shrink-0 mt-1" />
                          <div>
                             <p className="text-[10px] font-black text-gray-400 uppercase mb-1">Residential Address</p>
                             <p className="font-bold">
                                {selectedUser.residentialAddress 
                                  ? `${selectedUser.residentialAddress.street}, ${selectedUser.residentialAddress.city}, ${selectedUser.residentialAddress.state} - ${selectedUser.residentialAddress.pinCode}`
                                  : 'Address not uploaded'}
                             </p>
                          </div>
                       </div>
                    </div>

                    <div>
                       <h4 className="text-xs font-black text-blue-500 uppercase tracking-widest mb-4">Verification Documents</h4>
                       <div className="space-y-4">
                          <div className="bg-gray-100 rounded-2xl overflow-hidden border-2 border-gray-100 group relative">
                             <img 
                               src={selectedUser.universityIdUrl || selectedUser.govtIdUrl || 'https://via.placeholder.com/600x400?text=No+ID+Document+Uploaded'} 
                               alt="User ID" 
                               className="w-full h-48 object-cover group-hover:scale-105 transition duration-500"
                             />
                             <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                                <a href={selectedUser.universityIdUrl || selectedUser.govtIdUrl} target="_blank" rel="noreferrer" className="bg-white text-gray-900 px-6 py-2 rounded-xl font-bold hover:scale-105 transition">View Full Size</a>
                             </div>
                             <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-lg text-[10px] font-black uppercase text-gray-900">Official ID Document</div>
                          </div>
                       </div>
                    </div>
                 </div>
              </div>

              <div className="p-8 bg-gray-50/80 border-t border-gray-100 flex justify-end gap-4">
                 <button 
                  onClick={() => handleUpdateVerification(selectedUser._id, 1)}
                  className="px-8 py-3 bg-white border-2 border-orange-200 text-orange-600 rounded-2xl font-black hover:bg-orange-50 transition"
                 >
                    Set as "ID Under Review"
                 </button>
                 <button 
                  onClick={() => handleUpdateVerification(selectedUser._id, 0)}
                  className="px-8 py-3 bg-red-50 text-brand rounded-2xl font-black hover:bg-red-100 transition"
                 >
                    Reject Verification
                 </button>
                 <button 
                  onClick={() => handleUpdateVerification(selectedUser._id, 2)}
                  className="px-10 py-3 bg-brand text-white rounded-2xl font-black shadow-lg shadow-brand/25 hover:scale-105 transition"
                 >
                    Verify User
                 </button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default AdminPanel;
