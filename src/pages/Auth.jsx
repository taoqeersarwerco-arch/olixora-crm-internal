import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Loader2, Mountain, Eye, EyeOff, ArrowUpRight } from 'lucide-react';
import { signInUser, signUpUser } from '../services/api';
import AlpineThreeCanvas from '../components/AlpineThreeCanvas';

export default function Auth({ onLogin }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isLogin, setIsLogin] = useState(true);
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    fullName: ''
  });

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    window.localStorage.setItem('olixora_remember_me', rememberMe ? 'true' : 'false');
    
    try {
      if (isLogin) {
        await signInUser(formData.email, formData.password);
      } else {
        await signUpUser(formData.email, formData.password, formData.fullName);
      }
      if (onLogin) onLogin();
      navigate('/');
    } catch (err) {
      setError(err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-[#FDFBF7] font-sans antialiased">
      
      {/* ─── LEFT HERO PANEL (PINE VELVET #163E2B) ─── */}
      <div className="w-full md:w-1/2 bg-[#163E2B] text-[#FDFBF7] flex flex-col justify-between p-8 sm:p-12 lg:p-16 relative overflow-hidden select-none">
        <AlpineThreeCanvas />
        
        {/* Top Brand Logo */}
        <div className="flex items-center gap-2.5 z-10">
          <div className="w-8 h-8 rounded-lg bg-[#FDFBF7]/10 border border-[#FDFBF7]/20 flex items-center justify-center text-[#FF6F59]">
            <Mountain size={18} strokeWidth={2.4} />
          </div>
          <span className="text-xl font-bold tracking-tight text-[#FDFBF7] font-sans">
            olixora
          </span>
        </div>

        {/* Hero Title & Vector Mountain Graphic */}
        <div className="my-8 z-10">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-serif text-[#FDFBF7] tracking-tight leading-[1.1] mb-6">
            Less admin.<br />
            More adventure.
          </h1>

          {/* Stylized Layered Mountain Artwork SVG (Pine Velvet, Crema Ivory & Coral Rocket) */}
          <div className="relative w-full max-w-md h-64 sm:h-72 my-4">
            <svg viewBox="0 0 500 350" className="w-full h-full" fill="none" xmlns="http://www.w3.org/2000/svg">
              {/* Coral Rocket Sun / Moon Indicator */}
              <circle cx="370" cy="80" r="28" fill="#FF6F59" opacity="0.92" />
              
              {/* Back Mountain Ridge */}
              <path d="M120 280 L230 140 L340 280 Z" fill="#1F5139" />
              <path d="M230 140 L280 200 L340 280 L230 280 Z" fill="#113323" />

              {/* Mid Mountain Ridge */}
              <path d="M30 300 L160 110 L290 300 Z" fill="#2A684A" />
              <path d="M160 110 L210 180 L290 300 L160 300 Z" fill="#1F5139" />
              <path d="M160 110 L140 180 L160 210 L180 180 Z" fill="#FDFBF7" opacity="0.25" />

              {/* Foreground Peaks */}
              <path d="M-20 320 L100 170 L220 320 Z" fill="#357A58" />
              <path d="M100 170 L140 230 L220 320 L100 320 Z" fill="#23573E" />

              {/* Snow Caps / Crema Ivory Highlights */}
              <path d="M160 110 L145 150 L160 160 L175 145 Z" fill="#FDFBF7" />
              <path d="M100 170 L88 205 L100 215 L112 200 Z" fill="#F7F3EA" />
              <path d="M230 140 L218 175 L230 185 L242 170 Z" fill="#FDFBF7" />

              {/* Front Right Ridge */}
              <path d="M200 320 L350 160 L480 320 Z" fill="#1F5139" />
              <path d="M350 160 L410 240 L480 320 L350 320 Z" fill="#123625" />
              <path d="M350 160 L335 200 L350 210 L365 195 Z" fill="#FDFBF7" />

              {/* Winding Coral Rocket Expedition Trail */}
              <path d="M190 310 Q210 280 195 260 T210 230" stroke="#FF6F59" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.85" />
              <path d="M0 310 C150 310 220 315 500 310 L500 350 L0 350 Z" fill="#0F2B1D" />
            </svg>
          </div>
        </div>

        {/* Bottom Hero Caption */}
        <div className="flex flex-col gap-1 z-10 pt-4 border-t border-[#FDFBF7]/15">
          <span className="text-[11px] font-medium text-[#FF6F59]">
            The Olixora workspace
          </span>
          <h2 className="text-xl font-serif text-[#FDFBF7] tracking-tight">
            From first hello to the next summit.
          </h2>
          <p className="text-xs text-[#E2D9C8] max-w-sm leading-relaxed mt-1">
            One home for your team, your travelers, and every extraordinary journey in between.
          </p>
        </div>
      </div>

      {/* ─── RIGHT LOGIN FORM PANEL (CREMA IVORY #FDFBF7) ─── */}
      <div className="w-full md:w-1/2 flex flex-col justify-between p-8 sm:p-12 lg:p-16 bg-[#FDFBF7] min-h-[600px]">
        
        {/* Top Utility: Contact Support */}
        <div className="flex justify-end">
          <a 
            href="mailto:support@olixora.com" 
            className="text-xs font-medium text-[#5C584F] hover:text-[#163E2B] flex items-center gap-1 transition-colors"
          >
            Need a hand? <span className="underline">Contact support</span> <ArrowUpRight size={12} className="text-[#FF6F59]" />
          </a>
        </div>

        {/* Center: Auth Form Box */}
        <div className="max-w-md w-full mx-auto my-auto py-8">
          
          {/* Eyebrow badge */}
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#163E2B] bg-[#FFEBE7] border border-[#FF6F59]/30 px-2.5 py-0.5 rounded-full mb-3">
            <span className="w-1.5 h-1.5 rounded-full bg-[#FF6F59]" />
            Operational workspace
          </span>

          <h2 className="text-3xl sm:text-4xl font-serif text-[#163E2B] tracking-tight mb-2">
            {isLogin ? 'Sign in to Olixora' : 'Create your account'}
          </h2>
          <p className="text-xs text-[#5C584F] mb-8">
            {isLogin ? 'Enter your credentials to access operations.' : 'Sign up using your approved organizational email.'}
          </p>

          {/* Form */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            
            {!isLogin && (
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#163E2B]">Full Name</label>
                <input 
                  type="text"
                  required={!isLogin}
                  value={formData.fullName}
                  onChange={e => setFormData({ ...formData, fullName: e.target.value })}
                  placeholder="Sofia Bennett"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2D9C8] focus:border-[#163E2B] focus:ring-2 focus:ring-[#163E2B]/10 text-xs text-[#163E2B] placeholder:text-[#5C584F] outline-none transition-all"
                />
              </div>
            )}

            {/* Work email */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-[#163E2B]">Work email</label>
              <input 
                type="email"
                required
                value={formData.email}
                onChange={e => setFormData({ ...formData, email: e.target.value })}
                placeholder="sofia@olixora.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2D9C8] focus:border-[#163E2B] focus:ring-2 focus:ring-[#163E2B]/10 text-xs text-[#163E2B] placeholder:text-[#5C584F] outline-none transition-all"
              />
            </div>

            {/* Password */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-[#163E2B]">Password</label>
              <div className="relative">
                <input 
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={formData.password}
                  onChange={e => setFormData({ ...formData, password: e.target.value })}
                  placeholder="••••••••••••"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-[#FFFFFF] border border-[#E2D9C8] focus:border-[#163E2B] focus:ring-2 focus:ring-[#163E2B]/10 text-xs text-[#163E2B] placeholder:text-[#5C584F] outline-none transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#FF6F59] hover:text-[#E65A45] cursor-pointer"
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {/* Remember me & Forgot Password */}
            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-2 cursor-pointer select-none text-[#5C584F]">
                <input 
                  type="checkbox"
                  checked={rememberMe}
                  onChange={e => setRememberMe(e.target.checked)}
                  className="rounded border-[#E2D9C8] accent-[#163E2B] focus:ring-[#163E2B]"
                />
                <span>Remember me</span>
              </label>

              <button 
                type="button" 
                onClick={() => alert("Password reset instructions will be sent to your administrator or email.")}
                className="text-[#5C584F] hover:text-[#163E2B] transition-colors cursor-pointer"
              >
                Forgot password?
              </button>
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-3 rounded-xl bg-[#FFEBE7] border border-[#FF6F59]/40 text-xs text-[#163E2B]">
                {error}
              </div>
            )}

            {/* Primary Sign In Button (Pine Velvet with Coral Rocket Icon) */}
            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3 rounded-xl bg-[#163E2B] hover:bg-[#0F2B1D] text-[#FDFBF7] text-xs font-semibold flex items-center justify-center gap-2 shadow-xs cursor-pointer transition-all disabled:opacity-50"
            >
              {loading ? (
                <Loader2 size={16} className="animate-spin text-[#FF6F59]" />
              ) : (
                <>
                  <span>{isLogin ? 'Sign in' : 'Create account'}</span>
                  <ArrowRight size={14} className="text-[#FF6F59]" />
                </>
              )}
            </button>

            {/* Divider */}
            <div className="flex items-center gap-3 my-2">
              <div className="flex-1 h-px bg-[#E2D9C8]" />
              <span className="text-[11px] text-[#5C584F]">or</span>
              <div className="flex-1 h-px bg-[#E2D9C8]" />
            </div>

            {/* Continue with Google */}
            <button
              type="button"
              onClick={() => alert("Google SSO is available for authorized team domains.")}
              className="w-full py-2.5 rounded-xl border border-[#E2D9C8] hover:border-[#E2D9C8] bg-[#FFFFFF] hover:bg-[#F5EFE4] text-xs font-semibold text-[#163E2B] flex items-center justify-center gap-2 transition-all cursor-pointer shadow-2xs"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path fill="#FF6F59" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"/>
                <path fill="#163E2B" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z"/>
                <path fill="#FF6F59" opacity="0.65" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"/>
                <path fill="#163E2B" opacity="0.8" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
              </svg>
              <span>Continue with Google</span>
            </button>

            {/* Invitation Helper Note */}
            <p className="text-center text-xs text-[#5C584F] mt-4">
              New here? <span className="text-[#163E2B] font-semibold">Ask your admin for a workspace invitation.</span>
            </p>
            <p className="text-center text-xs text-[#5C584F]">
              {isLogin ? "Need to setup invited account? " : "Already confirmed? "}
              <button 
                type="button" 
                onClick={() => { setIsLogin(!isLogin); setError(null); }}
                className="text-[#163E2B] font-semibold hover:underline cursor-pointer"
              >
                {isLogin ? "Activate Invite" : "Return to Sign In"}
              </button>
            </p>
          </form>
        </div>

        {/* Bottom Footer */}
        <div className="text-center text-xs text-[#5C584F]">
          Secure access. Extraordinary possibilities.
        </div>
      </div>

    </div>
  );
}
