import React, { useState, useEffect } from 'react';
import { db, auth } from '../lib/firebase';
import { doc, getDoc, updateDoc, setDoc } from 'firebase/firestore';
import { User as FirebaseUser } from 'firebase/auth';
import { ShieldCheck, Linkedin, Phone, Mail, IdCard, AlertTriangle, CheckCircle2, Loader2, Award, Repeat, Smartphone, Key, LogOut } from 'lucide-react';
import { UserProfile, UserPrivate } from '../types';
import { handleFirestoreError, OperationType } from '../lib/error-handler';
import { linkWithPhoneNumber, RecaptchaVerifier, ConfirmationResult, signOut } from 'firebase/auth';

interface ProfileProps {
  user: FirebaseUser | null;
  setView: (view: any) => void;
}

export function Profile({ user, setView }: ProfileProps) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [privateInfo, setPrivateInfo] = useState<UserPrivate | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [showOtpInput, setShowOtpInput] = useState(false);
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setView('home');
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  useEffect(() => {
    if (user) {
      fetchProfileData();
    }
  }, [user]);

  const setupRecaptcha = () => {
    if ((window as any).recaptchaVerifier) return (window as any).recaptchaVerifier;
    
    const verifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
      size: 'invisible',
      callback: (response: any) => {
        // reCAPTCHA solved, allow signInWithPhoneNumber.
      }
    });
    (window as any).recaptchaVerifier = verifier;
    return verifier;
  };

  const getLevelFromScore = (score: number) => {
    if (score > 80) return 'Pro';
    if (score > 60) return 'Intermediate';
    return 'Novice';
  };

  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !phoneNumber) return;
    setSaving(true);
    try {
      const appVerifier = setupRecaptcha();
      const result = await linkWithPhoneNumber(user, phoneNumber, appVerifier);
      setConfirmationResult(result);
      setShowOtpInput(true);
      alert("OTP sent to your phone!");
    } catch (error: any) {
      console.error("Error sending OTP:", error);
      alert(error.message || "Failed to send OTP. Ensure number is in E.164 format (e.g., +1234567890)");
    } finally {
      setSaving(false);
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmationResult || !otp || !user) return;
    setSaving(true);
    try {
      await confirmationResult.confirm(otp);
      
      // Update trust score and private info
      const privateRef = doc(db, 'users', user.uid, 'private', 'info');
      await setDoc(privateRef, {
        phoneNumber,
        isBanned: false
      }, { merge: true });

      const newScore = (profile?.trustScore || 0) + 20; // 20 points for verified phone
      const newLevel = getLevelFromScore(newScore);
      await updateDoc(doc(db, 'users', user.uid), { 
        trustScore: newScore,
        userLevel: newLevel 
      });
      
      setProfile(prev => prev ? { ...prev, trustScore: newScore, userLevel: newLevel } : null);
      setShowOtpInput(false);
      setPrivateInfo(prev => prev ? { ...prev, phoneNumber } : { email: user.email || '', phoneNumber, deviceId: '', isBanned: false });
      alert("Phone number verified and linked!");
    } catch (error: any) {
      console.error("Error verifying OTP:", error);
      alert("Invalid OTP code. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const fetchProfileData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const publicSnap = await getDoc(doc(db, 'users', user.uid));
      if (publicSnap.exists()) {
        setProfile({ uid: user.uid, ...publicSnap.data() } as UserProfile);
      }

      const privateRef = doc(db, 'users', user.uid, 'private', 'info');
      const privateSnap = await getDoc(privateRef);
      if (privateSnap.exists()) {
        setPrivateInfo(privateSnap.data() as UserPrivate);
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyLinkedIn = async () => {
    if (!user || !profile) return;
    setSaving(true);
    try {
      // Mock LinkedIn verification for demo
      const newScore = profile.trustScore + 30;
      const newLevel = getLevelFromScore(newScore);
      await updateDoc(doc(db, 'users', user.uid), {
        verifiedLinkedIn: true,
        trustScore: newScore,
        userLevel: newLevel
      });
      setProfile(prev => prev ? { ...prev, verifiedLinkedIn: true, trustScore: newScore, userLevel: newLevel } : null);
    } finally {
      setSaving(false);
    }
  };

  const handleUpdatePrivateInfo = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      const form = e.currentTarget;
      const phoneNumber = (form.elements.namedItem('phone') as HTMLInputElement).value;
      const email = user.email || '';
      
      const privateRef = doc(db, 'users', user.uid, 'private', 'info');
      await setDoc(privateRef, {
        email,
        phoneNumber,
        deviceId: 'browser-' + Math.random().toString(36).substr(2, 9),
        isBanned: false
      }, { merge: true });

      // Update trust score if phone is added
      if (phoneNumber && !privateInfo?.phoneNumber) {
        const newScore = (profile?.trustScore || 0) + 10;
        const newLevel = getLevelFromScore(newScore);
        await updateDoc(doc(db, 'users', user.uid), { 
          trustScore: newScore,
          userLevel: newLevel
        });
        setProfile(prev => prev ? { ...prev, trustScore: newScore, userLevel: newLevel } : null);
      }

      alert("Profile updated successfully!");
      fetchProfileData();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/private/info`);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="animate-spin h-10 w-10 text-indigo-600" /></div>;

  return (
    <div className="max-w-4xl mx-auto space-y-12 pb-20">
      <div className="flex flex-col md:flex-row items-center md:items-start space-y-6 md:space-y-0 md:space-x-8">
        <div className="relative">
          <img 
            src={user?.photoURL || ''} 
            alt="profile" 
            className="w-32 h-32 rounded-3xl border-4 border-indigo-50 shadow-lg object-cover" 
          />
          <div className="absolute -bottom-2 -right-2 bg-white p-2 rounded-xl shadow-lg border border-indigo-100">
            <ShieldCheck className="h-6 w-6 text-indigo-600" />
          </div>
        </div>
        
        <div className="text-center md:text-left space-y-2 flex-1">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-4xl font-black text-gray-900 tracking-tight">{user?.displayName}</h1>
              <p className="text-gray-500 font-medium">{user?.email}</p>
            </div>
            <button 
              onClick={handleSignOut}
              className="flex items-center justify-center space-x-2 px-6 py-2 bg-white border border-red-100 text-red-600 rounded-xl font-bold hover:bg-red-50 transition-all text-sm shadow-sm"
            >
              <LogOut className="h-4 w-4" />
              <span>Log Out</span>
            </button>
          </div>
          <div className="flex items-center justify-center md:justify-start space-x-4 pt-2">
            <div className="bg-indigo-600 text-white px-4 py-2 rounded-2xl flex items-center shadow-md shadow-indigo-100">
               <Award className="h-5 w-5 mr-2" />
               <div className="flex flex-col">
                 <span className="text-[10px] font-black uppercase tracking-widest leading-none">Trust Score</span>
                 <span className="text-xl font-mono font-black">{profile?.trustScore}</span>
               </div>
            </div>
            <div className="text-xs text-gray-400 font-bold uppercase tracking-widest text-left">
              Level {profile?.userLevel || 'Novice'}
              <div className="w-32 h-1.5 bg-gray-200 rounded-full mt-1 overflow-hidden">
                <div 
                  className="h-full bg-indigo-600 rounded-full" 
                  style={{ width: `${profile?.trustScore}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Verification Hub */}
        <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm space-y-6">
          <h2 className="text-xl font-black text-gray-900 flex items-center">
            <ShieldCheck className="h-6 w-6 mr-2 text-indigo-600" />
            Verification Hub
          </h2>
          <p className="text-sm text-gray-500">Higher trust scores unlock high-value items (Tier 1 & 2) and better lending rates.</p>
          
          <div className="space-y-4">
             <VerificationItem 
               icon={<Mail className="h-5 w-5" />}
               title="Email Address"
               status={user?.emailVerified ? 'verified' : 'pending'}
               points="+20"
             />
             <div className="p-4 rounded-2xl border border-gray-100 flex items-center justify-between hover:bg-gray-50 transition-colors">
               <div className="flex items-center space-x-3">
                 <div className="bg-blue-50 p-2 rounded-lg"><Linkedin className="h-5 w-5 text-blue-600" /></div>
                 <div>
                   <h4 className="font-bold text-gray-900 text-sm">Professional Socials</h4>
                   <p className="text-[10px] text-gray-400 font-bold uppercase">LinkedIn Identity</p>
                 </div>
               </div>
               {profile?.verifiedLinkedIn ? (
                 <CheckCircle2 className="h-6 w-6 text-green-500" />
               ) : (
                 <button 
                  onClick={handleVerifyLinkedIn}
                  disabled={saving}
                  className="text-xs bg-indigo-600 text-white px-3 py-1.5 rounded-lg font-bold hover:bg-indigo-700 transition-all flex items-center"
                 >
                   {saving ? <Loader2 className="animate-spin h-3 w-3" /> : 'Verify (+30)'}
                 </button>
               )}
             </div>
             <VerificationItem 
               icon={<IdCard className="h-5 w-5" />}
               title="Government ID"
               status="pending"
               points="+40"
               locked
             />
          </div>
        </div>

        {/* Private Info Form */}
        <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm space-y-6">
          <h2 className="text-xl font-black text-gray-900 flex items-center">
            <Award className="h-6 w-6 mr-2 text-indigo-600" />
            Security Profile
          </h2>
          
          <div id="recaptcha-container"></div>

          {!showOtpInput ? (
            <form onSubmit={handleSendOTP} className="space-y-4">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Phone Number (E.164 format)</label>
                <div className="relative">
                  <input 
                    required
                    type="tel" 
                    placeholder="+15550000000"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    disabled={!!privateInfo?.phoneNumber}
                    className="w-full pl-10 pr-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-600 focus:bg-white transition-all font-mono font-bold disabled:opacity-50"
                  />
                  <Phone className="absolute left-3 top-3.5 h-5 w-5 text-gray-400" />
                </div>
              </div>
              
              {privateInfo?.phoneNumber ? (
                <div className="bg-green-50 p-4 rounded-xl border border-green-100 flex items-center space-x-3 text-green-700">
                  <CheckCircle2 className="h-5 w-5" />
                  <span className="text-sm font-bold">Number Verified: {privateInfo.phoneNumber}</span>
                </div>
              ) : (
                <button 
                  disabled={saving}
                  type="submit"
                  className="w-full bg-gray-900 text-white py-3 rounded-xl font-bold hover:bg-black transition-all flex items-center justify-center space-x-2 shadow-lg disabled:opacity-50"
                >
                  {saving ? <Loader2 className="animate-spin h-5 w-5" /> : (
                    <>
                      <Smartphone className="h-5 w-5" />
                      <span>Send Verification Code</span>
                    </>
                  )}
                </button>
              )}
            </form>
          ) : (
            <form onSubmit={handleVerifyOTP} className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Enter OTP Code</label>
                  <button 
                    type="button" 
                    onClick={() => setShowOtpInput(false)}
                    className="text-[10px] text-indigo-600 font-bold hover:underline"
                  >
                    Change Number
                  </button>
                </div>
                <div className="relative">
                  <input 
                    required
                    type="text" 
                    placeholder="123456"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-600 focus:bg-white transition-all font-mono font-black text-center text-xl tracking-[12px]"
                  />
                  <Key className="absolute left-3 top-3.5 h-5 w-5 text-gray-400" />
                </div>
              </div>
              
              <button 
                disabled={saving}
                type="submit"
                className="w-full bg-indigo-600 text-white py-3 rounded-xl font-bold hover:bg-indigo-700 transition-all flex items-center justify-center space-x-2 shadow-lg disabled:opacity-50"
              >
                {saving ? <Loader2 className="animate-spin h-5 w-5" /> : 'Verify Code'}
              </button>
            </form>
          )}

          <div className="bg-amber-50 p-4 rounded-xl border border-amber-100 flex items-start space-x-3">
            <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0" />
            <p className="text-xs text-amber-800 leading-tight">Your data is never shared publicly. Phone verification adds +20 to your Trust Score.</p>
          </div>
        </div>
      </div>
      
      <div className="bg-indigo-900 rounded-3xl p-10 text-white shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10">
          <Repeat className="h-40 w-40" />
        </div>
        <div className="relative z-10 space-y-6 max-w-xl">
          <h2 className="text-3xl font-black tracking-tight leading-tight">The "Pro" Advantage</h2>
          <ul className="space-y-3">
             <li className="flex items-center text-indigo-100 font-medium">
               <div className="bg-white/20 p-1 rounded-full mr-3"><CheckCircle2 className="h-3 w-3" /></div>
               Reduced service fees (8% instead of 15%)
             </li>
             <li className="flex items-center text-indigo-100 font-medium">
               <div className="bg-white/20 p-1 rounded-full mr-3"><CheckCircle2 className="h-3 w-3" /></div>
               Priority search placement for your items
             </li>
             <li className="flex items-center text-indigo-100 font-medium">
               <div className="bg-white/20 p-1 rounded-full mr-3"><CheckCircle2 className="h-3 w-3" /></div>
               Access to the $10k Premium Protection Plan
             </li>
          </ul>
           <button className="bg-white text-indigo-900 px-6 py-3 rounded-full font-black text-sm uppercase tracking-wide hover:shadow-xl transition-all">
             Unlock Pro Status
           </button>
        </div>
      </div>
    </div>
  );
}

function VerificationItem({ icon, title, status, points, locked }: { icon: React.ReactNode, title: string, status: 'verified' | 'pending', points: string, locked?: boolean }) {
  return (
    <div className={`p-4 rounded-2xl border border-gray-100 flex items-center justify-between group transition-all ${locked ? 'opacity-50 grayscale' : 'hover:bg-gray-50'}`}>
      <div className="flex items-center space-x-3">
        <div className="bg-gray-50 p-2 rounded-lg group-hover:bg-white transition-colors">{icon}</div>
        <div>
          <h4 className="font-bold text-gray-900 text-sm">{title}</h4>
          <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">{points} Trust Points</p>
        </div>
      </div>
      <div className="flex items-center">
        {status === 'verified' ? (
          <CheckCircle2 className="h-6 w-6 text-green-500" />
        ) : (
          <div className="text-[10px] font-black uppercase text-gray-400 bg-gray-100 px-2 py-1 rounded-md">Pending</div>
        )}
      </div>
    </div>
  );
}
