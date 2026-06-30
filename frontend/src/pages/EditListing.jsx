import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { Wand2, Save, ArrowLeft } from 'lucide-react';

const CATEGORIES = ['Electronics', 'Furniture', 'Books', 'Vehicles', 'Other'];

const EditListing = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector((s) => s.auth);
  const [loading, setLoading]   = useState(false);
  const [fetching, setFetching] = useState(true);
  const [formData, setFormData] = useState({
    title: '', description: '', category: 'Electronics',
    pricePerDay: '', depositAmount: '',
  });

  useEffect(() => {
    if (!user) return navigate('/login');
    const fetchItem = async () => {
      try {
        const { data } = await axios.get(`http://localhost:5000/api/items/${id}`);
        // Only owner may access this page
        if (data.ownerId?._id !== user._id && data.ownerId !== user._id) {
          alert('You are not the owner of this item.');
          return navigate('/dashboard');
        }
        setFormData({
          title:        data.title        || '',
          description:  data.description  || '',
          category:     data.category     || 'Electronics',
          pricePerDay:  data.pricePerDay  || '',
          depositAmount:data.depositAmount|| '',
        });
      } catch (err) {
        console.error(err);
        navigate('/dashboard');
      } finally { setFetching(false); }
    };
    fetchItem();
  }, [id, user, navigate]);

  const onChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleAISuggest = async () => {
    if (!formData.title || !formData.category) return alert('Enter a title and category first!');
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      const { data } = await axios.post('http://localhost:5000/api/items/suggest-price', {
        title: formData.title, category: formData.category, condition: 'Good',
      }, config);
      setFormData((prev) => ({ ...prev, pricePerDay: data.suggestedPrice }));
    } catch (err) { alert('AI failed to suggest price'); }
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      await axios.put(`http://localhost:5000/api/items/${id}`, formData, config);
      navigate(`/items/${id}`);
    } catch (err) {
      alert(err.response?.data?.message || 'Error updating listing');
    } finally { setLoading(false); }
  };

  if (fetching) return (
    <div className="flex items-center justify-center py-32">
      <div className="w-10 h-10 border-4 border-gray-100 border-t-brand rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-gray-500 hover:text-gray-900 font-medium mb-6 transition">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
        <h1 className="text-3xl font-extrabold text-gray-900 mb-6">Edit Listing</h1>

        <form onSubmit={onSubmit} className="flex flex-col gap-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex flex-col">
              <label className="font-semibold text-sm mb-1">Title</label>
              <input type="text" name="title" required value={formData.title} onChange={onChange}
                className="px-4 py-3 rounded-xl border border-gray-200 focus:border-brand outline-none" />
            </div>
            <div className="flex flex-col">
              <label className="font-semibold text-sm mb-1">Category</label>
              <select name="category" value={formData.category} onChange={onChange}
                className="px-4 py-3 rounded-xl border border-gray-200 focus:border-brand outline-none bg-white">
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div className="flex flex-col">
            <label className="font-semibold text-sm mb-1">Description</label>
            <textarea name="description" required rows="4" value={formData.description} onChange={onChange}
              className="px-4 py-3 rounded-xl border border-gray-200 focus:border-brand outline-none resize-none" />
          </div>

          {/* Pricing with AI */}
          <div className="flex flex-col">
            <div className="flex justify-between items-center mb-2">
              <label className="font-semibold text-sm">Pricing Details</label>
              <button type="button" onClick={handleAISuggest}
                className="flex items-center gap-2 text-sm text-purple-600 bg-purple-50 px-3 py-1.5 rounded-full font-bold hover:bg-purple-100 transition">
                <Wand2 className="w-4 h-4" /> AI Auto-Price
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6 border border-purple-100 bg-purple-50/30 rounded-2xl">
              <div className="flex flex-col">
                <label className="font-semibold text-sm mb-1">Price per Day (₹)</label>
                <input type="number" name="pricePerDay" required value={formData.pricePerDay} onChange={onChange}
                  className="px-4 py-3 rounded-xl border border-gray-200 focus:border-brand outline-none" />
              </div>
              <div className="flex flex-col">
                <label className="font-semibold text-sm mb-1">Security Deposit (₹)</label>
                <input type="number" name="depositAmount" value={formData.depositAmount} onChange={onChange}
                  className="px-4 py-3 rounded-xl border border-gray-200 focus:border-brand outline-none" />
              </div>
            </div>
          </div>

          <button type="submit" disabled={loading}
            className="w-full mt-2 bg-brand text-white text-lg font-bold py-4 rounded-xl shadow-md hover:shadow-lg hover:bg-brand-hover transition disabled:bg-gray-300 flex items-center justify-center gap-2">
            <Save className="w-5 h-5" />
            {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default EditListing;
