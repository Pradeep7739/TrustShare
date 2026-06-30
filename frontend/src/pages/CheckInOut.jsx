import { useState, useRef, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { Camera, CheckCircle, AlertTriangle, Upload, Loader2, ArrowLeft, Image as ImageIcon, MapPin } from 'lucide-react';

/* ─── Upload one file to Cloudinary via public route ─── */
const uploadFile = async (file) => {
  const form = new FormData();
  form.append('image', file);
  const { data } = await axios.post('http://localhost:5000/api/upload/public', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.url;
};

const CheckInOut = () => {
  const { id } = useParams(); // Booking ID
  const navigate = useNavigate();
  
  const [stage, setStage] = useState('upload'); // upload, analyzing, result
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [booking, setBooking] = useState(null);
  
  useEffect(() => {
    const fetchBooking = async () => {
      try {
        const token = JSON.parse(localStorage.getItem('user'))?.token;
        const { data } = await axios.get(`http://localhost:5000/api/bookings/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setBooking(data);
      } catch (err) {
        console.error(err);
        setError('Could not load booking details.');
      }
    };
    fetchBooking();
  }, [id]);
  
  const fileInputRef = useRef();

  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files);
    setFiles(selectedFiles);
  };

  const handleStartAnalysis = async () => {
    if (files.length === 0) {
      setError('Please upload at least one image of the item.');
      return;
    }

    setStage('analyzing');
    setUploading(true);
    setError(null);

    try {
      // 1. Upload all images to Cloudinary
      const imageUrls = await Promise.all(files.map(file => uploadFile(file)));

      // 2. Call backend checkout endpoint
      const token = JSON.parse(localStorage.getItem('user'))?.token;
      const { data } = await axios.post(
        `http://localhost:5000/api/bookings/${id}/checkout`,
        { images: imageUrls },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setResult(data);
      setStage('result');
    } catch (err) {
      setError(err.response?.data?.message || 'Check-out analysis failed. Please try again.');
      setStage('upload');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <div className="mb-8">
        <Link to="/dashboard" className="inline-flex items-center gap-2 text-gray-500 hover:text-brand font-medium transition">
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </Link>
      </div>

      <div className="bg-white p-10 rounded-[2.5rem] shadow-xl border border-gray-100 text-center relative overflow-hidden">
        {/* Background glow for style */}
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-brand/5 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-purple-500/5 rounded-full blur-3xl pointer-events-none"></div>

        <h2 className="text-4xl font-black mb-3 text-gray-900 tracking-tight">Smart AI Check-Out</h2>
        {booking && (
          <div className="mb-8 flex flex-col items-center">
            <h3 className="text-xl font-bold text-brand italic mb-2 uppercase tracking-tight">{booking.itemId?.title}</h3>
            {booking.itemId?.pickupAddress && (
              <div className="flex items-center gap-2 text-sm font-bold text-gray-500 bg-gray-50 px-4 py-2 rounded-xl border border-gray-100">
                <MapPin className="w-4 h-4 text-brand" />
                <span>Return to: {booking.itemId.pickupAddress}</span>
              </div>
            )}
          </div>
        )}
        <p className="text-gray-500 mb-10 max-w-lg mx-auto text-lg leading-relaxed">
          Our specialized Computer Vision model will compare your return photos with the initial check-in state to ensure zero disputes.
        </p>

        {stage === 'upload' && (
          <div className="flex flex-col items-center animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div 
              onClick={() => fileInputRef.current.click()}
              className={`w-full max-w-xl h-72 border-2 border-dashed rounded-[2rem] flex flex-col items-center justify-center transition-all cursor-pointer mb-8 relative
                ${files.length > 0 ? 'border-brand bg-brand/5' : 'border-gray-200 bg-gray-50 hover:border-brand hover:bg-brand/5 group'}`}
            >
              <input 
                ref={fileInputRef} 
                type="file" 
                multiple 
                accept="image/*" 
                className="hidden" 
                onChange={handleFileChange} 
              />
              
              {files.length > 0 ? (
                <div className="flex flex-col items-center gap-4">
                  <div className="relative">
                    <div className="w-20 h-20 bg-brand text-white rounded-2xl flex items-center justify-center shadow-lg transform rotate-3">
                      <ImageIcon className="w-8 h-8" />
                    </div>
                    <div className="absolute -top-2 -right-2 w-8 h-8 bg-black text-white rounded-full flex items-center justify-center text-xs font-bold border-2 border-white">
                      {files.length}
                    </div>
                  </div>
                  <p className="text-brand font-black text-xl">Files Selected ✓</p>
                  <p className="text-brand/60 text-sm font-medium">Click again to change images</p>
                </div>
              ) : (
                <>
                  <div className="w-20 h-20 bg-white rounded-2xl shadow-sm flex items-center justify-center mb-4 group-hover:scale-110 transition duration-500">
                    <Camera className="w-10 h-10 text-brand" />
                  </div>
                  <p className="text-gray-900 font-bold text-xl">Upload Item Photos</p>
                  <p className="text-sm text-gray-400 mt-2">Drag & drop or click to browse</p>
                </>
              )}
            </div>

            {error && (
              <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-xl border border-red-100 flex items-center gap-3 font-medium">
                <AlertTriangle className="w-5 h-5" /> {error}
              </div>
            )}

            <button 
              onClick={handleStartAnalysis}
              disabled={files.length === 0}
              className="w-full max-w-xs bg-brand text-white px-10 py-5 rounded-2xl font-black text-xl hover:bg-brand-hover shadow-2xl shadow-brand/20 transition-all transform hover:-translate-y-1 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-3"
            >
              <Upload className="w-6 h-6" /> Run AI Physical Scan
            </button>
          </div>
        )}

        {stage === 'analyzing' && (
          <div className="flex flex-col items-center py-16 animate-in fade-in duration-500">
             <div className="relative mb-10">
                <div className="w-32 h-32 border-8 border-gray-100 border-t-brand rounded-full animate-spin"></div>
                <div className="absolute inset-4 bg-brand/10 rounded-full animate-pulse flex items-center justify-center">
                   <Loader2 className="w-12 h-12 text-brand animate-spin" />
                </div>
             </div>
             <h3 className="text-3xl font-black text-gray-900 mb-3 italic">AI SCANNING IN PROGRESS</h3>
             <p className="text-gray-500 text-lg max-w-sm">Comparing current physical structure with original NFT-backed check-in data...</p>
             
             <div className="mt-12 w-full max-w-sm h-2 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full bg-brand animate-scanning-bar"></div>
             </div>
          </div>
        )}

        {stage === 'result' && (
          <div className="flex flex-col items-center py-10 animate-in zoom-in duration-500">
            {result.status === 'Completed' ? (
              <>
                <div className="w-32 h-32 bg-green-100 rounded-[2rem] flex items-center justify-center mb-8 shadow-inner">
                  <CheckCircle className="w-16 h-16 text-green-500" />
                </div>
                <h3 className="text-4xl font-black text-gray-900 mb-4 tracking-tight">System Status: PRISTINE</h3>
                <p className="text-gray-500 text-lg max-w-md mb-10 leading-relaxed font-medium">
                  The AI model found <span className="text-green-600 font-bold">0 discrepancies</span>. Your deposit has been scheduled for refund and your trust score has received a boost!
                </p>
                <div className="p-5 bg-green-50/50 border border-green-100 rounded-2xl mb-10 w-full max-w-sm flex items-center gap-4">
                   <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-green-500 text-xl font-black shadow-sm">
                      +10
                   </div>
                   <div className="text-left">
                      <p className="text-green-800 font-bold">Trust Score Bonus</p>
                      <p className="text-green-600 text-sm">Perfect condition reward applied</p>
                   </div>
                </div>
              </>
            ) : (
              <>
                <div className="w-32 h-32 bg-orange-100 rounded-[2rem] flex items-center justify-center mb-8 shadow-inner">
                  <AlertTriangle className="w-16 h-16 text-orange-500" />
                </div>
                <h3 className="text-4xl font-black text-gray-900 mb-4 tracking-tight">Anomaly Detected</h3>
                <p className="text-gray-500 text-lg max-w-md mb-10 leading-relaxed font-medium">
                   AI flagged <span className="text-orange-600 font-bold">geometric discrepancies</span> in the uploaded frames. The booking is now under <span className="text-orange-600 font-bold">Dispute Review</span>.
                </p>
                <div className="p-4 bg-orange-50 text-orange-700 rounded-2xl border border-orange-100 mb-10 text-sm text-left">
                   <strong>Next Steps:</strong> The owner has been notified. They have 24 hours to manually inspect the item and either accept the anomaly as "wear and tear" or finalize the dispute.
                </div>
              </>
            )}
            <button 
              onClick={() => navigate('/dashboard')}
              className="bg-gray-900 text-white px-10 py-5 rounded-2xl font-black text-xl hover:bg-black transition-all shadow-xl"
            >
              Back to Dashboard
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default CheckInOut;

