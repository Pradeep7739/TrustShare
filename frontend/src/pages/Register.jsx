import { useState, useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { register, reset } from '../store/slices/authSlice';
import {
  User, Mail, Lock, Phone, GraduationCap,
  Home, MapPin, IdCard, Camera, Upload, CheckCircle2,
  ChevronRight, ChevronLeft, Eye, EyeOff, AlertCircle,
} from 'lucide-react';

/* ─── Upload one file to Cloudinary via public route ─── */
const uploadFile = async (file) => {
  const form = new FormData();
  form.append('image', file);
  const { data } = await axios.post('http://localhost:5000/api/upload/public', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.url;
};

/* ─── Step progress bar (defined OUTSIDE Register) ─── */
const StepBar = ({ current, total }) => (
  <div className="flex items-center justify-center gap-2 mb-8">
    {Array.from({ length: total }, (_, i) => i + 1).map(step => (
      <div key={step} className="flex items-center gap-2">
        <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm transition-all
          ${step < current  ? 'bg-green-500 text-white'
          : step === current ? 'bg-brand text-white ring-4 ring-brand/20'
          : 'bg-gray-100 text-gray-400'}`}>
          {step < current ? <CheckCircle2 className="w-4 h-4" /> : step}
        </div>
        {step < total && (
          <div className={`w-10 h-1 rounded-full transition-all ${step < current ? 'bg-green-400' : 'bg-gray-200'}`} />
        )}
      </div>
    ))}
  </div>
);

/* ─── File upload card (defined OUTSIDE Register) ─── */
const FileUploadCard = ({ label, hint, icon: Icon, file, onFileChange }) => {
  const inputRef = useRef();
  return (
    <div
      onClick={() => inputRef.current.click()}
      className={`relative border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all
        ${file ? 'border-green-400 bg-green-50' : 'border-gray-200 bg-gray-50 hover:border-brand hover:bg-blue-50/40'}`}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={onFileChange}
      />
      {file ? (
        <div className="flex flex-col items-center gap-2">
          <CheckCircle2 className="w-9 h-9 text-green-500" />
          <p className="text-green-700 font-bold text-sm">Uploaded ✓</p>
          <p className="text-green-500 text-xs truncate max-w-[220px]">{file.name}</p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2 text-gray-400">
          <Icon className="w-9 h-9" />
          <p className="font-bold text-sm text-gray-600">{label}</p>
          <p className="text-xs text-gray-400">{hint}</p>
          <span className="mt-1 inline-flex items-center gap-1.5 text-xs bg-white border border-gray-200 px-3 py-1.5 rounded-full text-gray-600 font-medium">
            <Upload className="w-3 h-3" /> Choose file
          </span>
        </div>
      )}
    </div>
  );
};

/* ─── Input Field helper (defined OUTSIDE Register) ─── */
const Field = ({ label, error, icon: Icon, children }) => (
  <div>
    <label className="block text-sm font-semibold text-gray-700 mb-1.5">
      {Icon && <Icon className="w-3.5 h-3.5 text-gray-400 inline mr-1" />}
      {label}
    </label>
    {children}
    {error && (
      <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
        <AlertCircle className="w-3 h-3" /> {error}
      </p>
    )}
  </div>
);

const inputCls = (hasError) =>
  `w-full px-4 py-3 rounded-xl border outline-none transition text-gray-900 bg-white focus:ring-2 focus:ring-brand/20 ${
    hasError ? 'border-red-400 focus:border-red-400' : 'border-gray-200 focus:border-brand'
  }`;

/* ══════════════════════════════════════════
   MAIN COMPONENT
════════════════════════════════════════════ */
const Register = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, isLoading, isError, isSuccess, message } = useSelector(s => s.auth);

  const [step,      setStep]      = useState(1);
  const [showPass,  setShowPass]  = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errors,    setErrors]    = useState({});

  /* ── Text fields ── */
  const [name,     setName]     = useState('');
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [college,  setCollege]  = useState('');
  const [phone,    setPhone]    = useState('');

  const [resStreet,  setResStreet]  = useState('');
  const [resCity,    setResCity]    = useState('');
  const [resState,   setResState]   = useState('');
  const [resPin,     setResPin]     = useState('');
  const [permStreet, setPermStreet] = useState('');
  const [permCity,   setPermCity]   = useState('');
  const [permState,  setPermState]  = useState('');
  const [permPin,    setPermPin]    = useState('');

  /* ── File fields ── */
  const [profilePhoto, setProfilePhoto] = useState(null);
  const [universityId, setUniversityId] = useState(null);
  const [govtId,       setGovtId]       = useState(null);

  useEffect(() => {
    if (isError) alert(message);
    if (isSuccess || user) navigate('/dashboard');
    dispatch(reset());
  }, [user, isError, isSuccess, message, navigate, dispatch]);

  /* ── Validation per step ── */
  const validate = () => {
    const e = {};
    if (step === 1) {
      if (!name.trim())                              e.name     = 'Full name is required';
      if (!email.trim())                             e.email    = 'Email is required';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))e.email    = 'Enter a valid email';
      if (password.length < 6)                       e.password = 'Minimum 6 characters';
      if (!college.trim())                           e.college  = 'University name is required';
      if (!phone.trim())                             e.phone    = 'Phone number is required';
      if (!/^\d{10}$/.test(phone.replace(/\s/g,'')))e.phone    = 'Enter a valid 10-digit number';
    }
    if (step === 2) {
      if (!resStreet.trim())  e.resStreet  = 'Street is required';
      if (!resCity.trim())    e.resCity    = 'City is required';
      if (!resState.trim())   e.resState   = 'State is required';
      if (!resPin.trim())     e.resPin     = 'PIN code is required';
      if (!permStreet.trim()) e.permStreet = 'Street is required';
      if (!permCity.trim())   e.permCity   = 'City is required';
      if (!permState.trim())  e.permState  = 'State is required';
      if (!permPin.trim())    e.permPin    = 'PIN code is required';
    }
    if (step === 3) {
      if (!profilePhoto) e.profilePhoto = 'Profile photo is required';
      if (!universityId) e.universityId = 'University ID is required';
      if (!govtId)       e.govtId       = 'Government ID is required';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const next = () => { if (validate()) setStep(s => s + 1); };
  const prev = () => setStep(s => s - 1);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setUploading(true);
    try {
      const [avatarUrl, uniUrl, govUrl] = await Promise.all([
        uploadFile(profilePhoto),
        uploadFile(universityId),
        uploadFile(govtId),
      ]);
      dispatch(register({
        name, email, password, college, phone,
        avatar:          avatarUrl,
        universityIdUrl: uniUrl,
        govtIdUrl:       govUrl,
        residentialAddress: { street: resStreet, city: resCity, state: resState, pinCode: resPin },
        permanentAddress:   { street: permStreet, city: permCity, state: permState, pinCode: permPin },
      }));
    } catch {
      alert('File upload failed. Check your connection and try again.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-start justify-center px-4 py-12">
      <div className="w-full max-w-2xl">

        {/* Header */}
        <div className="text-center mb-6">
          <span className="inline-flex items-center gap-2 bg-brand/10 text-brand px-4 py-1.5 rounded-full font-bold text-sm mb-3">
            <IdCard className="w-4 h-4" /> Student Verification Required
          </span>
          <h1 className="text-4xl font-extrabold text-gray-900">Create your account</h1>
          <p className="text-gray-500 mt-1">
            Step {step} of 3 — {['Personal Info', 'Addresses', 'Documents'][step - 1]}
          </p>
        </div>

        <StepBar current={step} total={3} />

        <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-8">

          {/* ══ STEP 1 ══ */}
          {step === 1 && (
            <div className="flex flex-col gap-5">
              <h2 className="text-xl font-bold text-gray-900">Personal Information</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <Field label="Full Name" error={errors.name} icon={User}>
                  <input
                    className={inputCls(errors.name)}
                    placeholder="Pradeep Kumar"
                    value={name}
                    onChange={e => setName(e.target.value)}
                  />
                </Field>
                <Field label="Phone Number" error={errors.phone} icon={Phone}>
                  <input
                    className={inputCls(errors.phone)}
                    placeholder="9876543210"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                  />
                </Field>
              </div>

              <Field label="Email Address" error={errors.email} icon={Mail}>
                <input
                  type="email"
                  className={inputCls(errors.email)}
                  placeholder="you@university.edu"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                />
              </Field>

              <Field label="University / College" error={errors.college} icon={GraduationCap}>
                <input
                  className={inputCls(errors.college)}
                  placeholder="Delhi Technological University"
                  value={college}
                  onChange={e => setCollege(e.target.value)}
                />
              </Field>

              <Field label="Password" error={errors.password} icon={Lock}>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    className={`${inputCls(errors.password)} pr-12`}
                    placeholder="Minimum 6 characters"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(p => !p)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                  >
                    {showPass ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </Field>

              <button onClick={next}
                className="w-full mt-2 bg-brand text-white font-bold py-4 rounded-xl hover:bg-brand-hover transition shadow flex items-center justify-center gap-2">
                Continue <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}

          {/* ══ STEP 2 ══ */}
          {step === 2 && (
            <div className="flex flex-col gap-6">
              <h2 className="text-xl font-bold text-gray-900">Address Details</h2>

              {/* Residential */}
              <div className="p-5 bg-blue-50/60 border border-blue-100 rounded-2xl">
                <p className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                  <Home className="w-5 h-5 text-brand" /> Current / Residential Address
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Street / Area" error={errors.resStreet}>
                    <input className={inputCls(errors.resStreet)} placeholder="123 MG Road" value={resStreet} onChange={e => setResStreet(e.target.value)} />
                  </Field>
                  <Field label="City" error={errors.resCity}>
                    <input className={inputCls(errors.resCity)} placeholder="New Delhi" value={resCity} onChange={e => setResCity(e.target.value)} />
                  </Field>
                  <Field label="State" error={errors.resState}>
                    <input className={inputCls(errors.resState)} placeholder="Delhi" value={resState} onChange={e => setResState(e.target.value)} />
                  </Field>
                  <Field label="PIN Code" error={errors.resPin}>
                    <input className={inputCls(errors.resPin)} placeholder="110001" value={resPin} onChange={e => setResPin(e.target.value)} />
                  </Field>
                </div>
              </div>

              {/* Permanent */}
              <div className="p-5 bg-purple-50/60 border border-purple-100 rounded-2xl">
                <p className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-purple-600" /> Permanent / Home Address
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Street / Area" error={errors.permStreet}>
                    <input className={inputCls(errors.permStreet)} placeholder="56 Gandhi Nagar" value={permStreet} onChange={e => setPermStreet(e.target.value)} />
                  </Field>
                  <Field label="City" error={errors.permCity}>
                    <input className={inputCls(errors.permCity)} placeholder="Jaipur" value={permCity} onChange={e => setPermCity(e.target.value)} />
                  </Field>
                  <Field label="State" error={errors.permState}>
                    <input className={inputCls(errors.permState)} placeholder="Rajasthan" value={permState} onChange={e => setPermState(e.target.value)} />
                  </Field>
                  <Field label="PIN Code" error={errors.permPin}>
                    <input className={inputCls(errors.permPin)} placeholder="302001" value={permPin} onChange={e => setPermPin(e.target.value)} />
                  </Field>
                </div>
              </div>

              <div className="flex gap-3 mt-1">
                <button onClick={prev}
                  className="flex-1 flex items-center justify-center gap-2 py-4 rounded-xl border border-gray-200 font-bold text-gray-600 hover:bg-gray-50 transition">
                  <ChevronLeft className="w-5 h-5" /> Back
                </button>
                <button onClick={next}
                  className="flex-[2] bg-brand text-white font-bold py-4 rounded-xl hover:bg-brand-hover transition shadow flex items-center justify-center gap-2">
                  Continue <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}

          {/* ══ STEP 3 ══ */}
          {step === 3 && (
            <form onSubmit={onSubmit} className="flex flex-col gap-6">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Identity Documents</h2>
                <p className="text-sm text-gray-500 mt-1">Kept private — used only for verification.</p>
              </div>

              <div className="flex flex-col gap-5">
                <div>
                  <p className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-1.5">
                    <Camera className="w-4 h-4 text-brand" /> Profile Photo <span className="text-red-500 ml-0.5">*</span>
                  </p>
                  <FileUploadCard
                    label="Upload Profile Photo"
                    hint="Clear face photo — JPG, PNG, WEBP"
                    icon={Camera}
                    file={profilePhoto}
                    onFileChange={e => { setProfilePhoto(e.target.files[0]); setErrors(p => ({...p, profilePhoto: ''})); }}
                  />
                  {errors.profilePhoto && <p className="text-red-500 text-xs mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3"/>{errors.profilePhoto}</p>}
                </div>

                <div>
                  <p className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-1.5">
                    <GraduationCap className="w-4 h-4 text-brand" /> University ID Card <span className="text-red-500 ml-0.5">*</span>
                  </p>
                  <FileUploadCard
                    label="Upload University ID"
                    hint="Student ID issued by your institution"
                    icon={GraduationCap}
                    file={universityId}
                    onFileChange={e => { setUniversityId(e.target.files[0]); setErrors(p => ({...p, universityId: ''})); }}
                  />
                  {errors.universityId && <p className="text-red-500 text-xs mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3"/>{errors.universityId}</p>}
                </div>

                <div>
                  <p className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-1.5">
                    <IdCard className="w-4 h-4 text-brand" /> Government ID Proof <span className="text-red-500 ml-0.5">*</span>
                  </p>
                  <FileUploadCard
                    label="Upload Govt. ID"
                    hint="Aadhaar, PAN, Passport, or Voter ID"
                    icon={IdCard}
                    file={govtId}
                    onFileChange={e => { setGovtId(e.target.files[0]); setErrors(p => ({...p, govtId: ''})); }}
                  />
                  {errors.govtId && <p className="text-red-500 text-xs mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3"/>{errors.govtId}</p>}
                </div>
              </div>

              <div className="bg-green-50 border border-green-100 rounded-2xl p-4 text-sm text-green-700 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                <span>Your documents are encrypted and used solely for identity verification. They are never shared with other users.</span>
              </div>

              <div className="flex gap-3">
                <button type="button" onClick={prev}
                  className="flex-1 flex items-center justify-center gap-2 py-4 rounded-xl border border-gray-200 font-bold text-gray-600 hover:bg-gray-50 transition">
                  <ChevronLeft className="w-5 h-5" /> Back
                </button>
                <button type="submit" disabled={isLoading || uploading}
                  className="flex-[2] bg-brand text-white font-bold py-4 rounded-xl hover:bg-brand-hover transition shadow flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed">
                  {(isLoading || uploading) ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      {uploading ? 'Uploading files…' : 'Creating account…'}
                    </>
                  ) : (
                    <><CheckCircle2 className="w-5 h-5" /> Create Account</>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>

        <p className="text-center mt-6 text-gray-500 text-sm">
          Already have an account?{' '}
          <Link to="/login" className="text-brand font-bold hover:underline">Log in</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
