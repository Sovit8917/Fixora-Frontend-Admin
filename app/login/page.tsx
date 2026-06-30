'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Phone, Shield, Wrench, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import toast from 'react-hot-toast';
import api from '@/lib/api';

type Step = 'phone' | 'otp';

export default function LoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) return toast.error('Enter phone number');
    setLoading(true);
    try {
      await api.post('/auth/send-otp', { phone });
      toast.success('OTP sent!');
      setStep('otp');
    } catch (err: any) {
      // In dev with OTP_BYPASS, just move to OTP step anyway
      toast.success('Enter your OTP (or bypass code)');
      setStep('otp');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp.trim()) return toast.error('Enter OTP');
    setLoading(true);
    try {
      const res = await api.post('/auth/verify-otp', { phone, otp });
      const data = res.data?.data;
      const token = data?.token;
      const role = data?.user?.role || data?.worker?.role;

      if (!token) throw new Error('No token');
      if (role !== 'ADMIN') {
        toast.error('Access denied — not an admin account');
        return;
      }

      localStorage.setItem('admin_token', token);
      toast.success('Welcome, Admin!');
      router.push('/dashboard');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 p-4">
      {/* Decorative blobs */}
      <div className="absolute top-0 left-0 w-72 h-72 bg-blue-100/60 rounded-full -translate-x-1/2 -translate-y-1/2 blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-indigo-100/60 rounded-full translate-x-1/4 translate-y-1/4 blur-3xl pointer-events-none" />

      <div className="relative w-full max-w-sm">
        <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-8">

          {/* Logo */}
          <div className="flex flex-col items-center mb-8">
            <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-blue-700 rounded-2xl flex items-center justify-center shadow-lg mb-4">
              <Wrench className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-xl font-bold text-slate-800">Admin Portal</h1>
            <p className="text-sm text-slate-400 mt-1">HomeService Marketplace</p>
          </div>

          {/* Step indicator */}
          <div className="flex items-center gap-2 mb-6">
            <div className={`flex-1 h-1 rounded-full transition-all ${step === 'otp' ? 'bg-blue-500' : 'bg-slate-200'}`} />
            <div className={`flex-1 h-1 rounded-full transition-all ${step === 'otp' ? 'bg-blue-500' : 'bg-slate-200'}`} />
          </div>

          {step === 'phone' ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <p className="text-sm font-semibold text-slate-700 mb-1">Phone Number</p>
                <p className="text-xs text-slate-400 mb-3">We'll send an OTP to verify your identity</p>
              </div>
              <Input
                type="tel"
                placeholder="+91 98765 43210"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                icon={<Phone className="w-4 h-4" />}
                required
              />
              <Button type="submit" loading={loading} className="w-full py-2.5">
                Send OTP
              </Button>

              {/* Dev hint */}
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
                <p className="text-xs font-semibold text-amber-700 mb-1">Development Mode</p>
                <p className="text-xs text-amber-600">
                  Set <code className="bg-amber-100 px-1 rounded">OTP_BYPASS=123456</code> in backend <code className="bg-amber-100 px-1 rounded">.env</code> to skip real SMS.
                </p>
              </div>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <button
                  type="button"
                  onClick={() => { setStep('phone'); setOtp(''); }}
                  className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600 mb-3 transition-colors"
                >
                  <ArrowLeft className="w-3 h-3" /> Back
                </button>
                <p className="text-sm font-semibold text-slate-700 mb-1">Enter OTP</p>
                <p className="text-xs text-slate-400 mb-3">
                  Sent to <span className="font-medium text-slate-600">{phone}</span>
                </p>
              </div>

              <Input
                type="text"
                placeholder="6-digit OTP"
                value={otp}
                onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                icon={<Shield className="w-4 h-4" />}
                maxLength={6}
                required
              />

              <Button type="submit" loading={loading} className="w-full py-2.5">
                Verify & Sign In
              </Button>

              <button
                type="button"
                onClick={handleSendOtp}
                disabled={loading}
                className="w-full text-xs text-blue-600 hover:underline disabled:opacity-40"
              >
                Resend OTP
              </button>
            </form>
          )}

          <p className="text-center text-xs text-slate-400 mt-6">
            Secure access · HomeService Admin v1.0
          </p>
        </div>
      </div>
    </div>
  );
}
