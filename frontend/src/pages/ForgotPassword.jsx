import { useState } from 'react';
import axios from 'axios';
import { Mail, ArrowLeft, Send, CheckCircle2 } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';

const ForgotPassword = () => {
  const [email, setEmail]     = useState('');
  const [loading, setLoading]   = useState(false);
  const [message, setMessage]   = useState('');
  const [error, setError]       = useState('');
  const [isSent, setIsSent]     = useState(false);
  const navigate = useNavigate();

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    setError('');

    try {
      const { data } = await axios.post('http://localhost:5000/api/users/forgotpassword', { email });
      setMessage(data.message);
      setIsSent(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <button
          onClick={() => navigate('/login')}
          className="flex items-center gap-2 text-gray-500 hover:text-gray-800 transition mb-6 font-medium"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Login
        </button>

        <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-8">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-brand/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Mail className="w-8 h-8 text-brand" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900">Forgot Password</h1>
            <p className="text-gray-500 mt-2">Enter your email and we'll send you a link to reset your password.</p>
          </div>

          {isSent ? (
            <div className="text-center py-4">
              <div className="bg-green-50 text-green-700 p-6 rounded-2xl border border-green-100 flex flex-col items-center gap-4">
                <CheckCircle2 className="w-12 h-12 text-green-500" />
                <div>
                  <p className="font-bold text-lg">Reset email sent!</p>
                  <p className="text-sm mt-1">Please check your inbox (and spam folder) for further instructions.</p>
                </div>
              </div>
              <Link to="/login" className="inline-block mt-8 bg-brand text-white font-bold py-3 px-8 rounded-xl hover:bg-brand-hover transition shadow-lg">
                Return to Login
              </Link>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="flex flex-col gap-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="email"
                    required
                    placeholder="name@university.edu"
                    className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:border-brand outline-none transition"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                {error && <p className="text-red-500 text-xs mt-2 font-medium">{error}</p>}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-brand text-white font-bold py-4 rounded-xl hover:bg-brand-hover transition shadow-lg flex items-center justify-center gap-2 disabled:opacity-70"
              >
                {loading ? (
                  <><div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Processing...</>
                ) : (
                  <><Send className="w-4 h-4" /> Send Reset Link</>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
