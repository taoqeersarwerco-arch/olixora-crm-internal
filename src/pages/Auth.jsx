import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Loader2, Mountain, Eye, EyeOff, ArrowUpRight } from 'lucide-react';
import { signInUser, signUpUser } from '../services/api';
import AlpineThreeCanvas from '../components/AlpineThreeCanvas';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput';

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
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-[#E9E4DA] font-sans antialiased">
      
      {/* ─── LEFT HERO PANEL (PINE VELVET #1D3B2C) ─── */}
      <div className="w-full md:w-1/2 bg-[#1D3B2C] text-[#F7F4EE] flex flex-col justify-between p-8 sm:p-12 lg:p-16 relative overflow-hidden select-none">
        <AlpineThreeCanvas />
        
        {/* Top Brand Logo */}
        <div className="flex items-center gap-2.5 z-10">
          <div className="w-8 h-8 rounded-lg bg-[#E9E4DA]/10 border border-[#E9E4DA]/20 flex items-center justify-center text-[#FF4A1C]">
            <Mountain size={18} strokeWidth={2.4} />
          </div>
          <span className="text-xl font-bold tracking-tight text-[#F7F4EE] font-sans">
            olixora
          </span>
        </div>

        {/* Hero Title & Vector Mountain Graphic */}
        <div className="my-8 z-10">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-serif text-[#F7F4EE] tracking-tight leading-[1.1] mb-6">
            Less admin.<br />
            More adventure.
          </h1>

          {/* Stylized Layered Mountain Artwork SVG (Pine Velvet, Crema Ivory & Coral Rocket) */}
          <div className="relative w-full max-w-md h-64 sm:h-72 my-4">
            <svg viewBox="0 0 500 350" className="w-full h-full" fill="none" xmlns="http://www.w3.org/2000/svg">
              {/* Coral Rocket Sun / Moon Indicator */}
              <circle cx="370" cy="80" r="28" fill="#FF4A1C" opacity="0.92" />
              
              {/* Back Mountain Ridge */}
              <path d="M120 280 L230 140 L340 280 Z" fill="#1F5139" />
              <path d="M230 140 L280 200 L340 280 L230 280 Z" fill="#113323" />

              {/* Mid Mountain Ridge */}
              <path d="M30 300 L160 110 L290 300 Z" fill="#2A684A" />
              <path d="M160 110 L210 180 L290 300 L160 300 Z" fill="#1F5139" />
              <path d="M160 110 L140 180 L160 210 L180 180 Z" fill="#E9E4DA" opacity="0.25" />

              {/* Foreground Peaks */}
              <path d="M-20 320 L100 170 L220 320 Z" fill="#357A58" />
              <path d="M100 170 L140 230 L220 320 L100 320 Z" fill="#23573E" />

              {/* Snow Caps / Crema Ivory Highlights */}
              <path d="M160 110 L145 150 L160 160 L175 145 Z" fill="#E9E4DA" />
              <path d="M100 170 L88 205 L100 215 L112 200 Z" fill="#F7F4EE" />
              <path d="M230 140 L218 175 L230 185 L242 170 Z" fill="#E9E4DA" />

              {/* Front Right Ridge */}
              <path d="M200 320 L350 160 L480 320 Z" fill="#1F5139" />
              <path d="M350 160 L410 240 L480 320 L350 320 Z" fill="#123625" />
              <path d="M350 160 L335 200 L350 210 L365 195 Z" fill="#E9E4DA" />

              {/* Winding Coral Rocket Expedition Trail */}
              <path d="M190 310 Q210 280 195 260 T210 230" stroke="#FF4A1C" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.85" />
              <path d="M0 310 C150 310 220 315 500 310 L500 350 L0 350 Z" fill="#142B1F" />
            </svg>
          </div>
        </div>

        {/* Bottom Hero Caption */}
        <div className="flex flex-col gap-1 z-10 pt-4 border-t border-[#E9E4DA]/15">
          <span className="text-[11px] font-medium text-[#FF4A1C]">
            The Olixora workspace
          </span>
          <h2 className="text-xl font-serif text-[#F7F4EE] tracking-tight">
            From first hello to the next summit.
          </h2>
          <p className="text-xs text-[#D4CEC2] max-w-sm leading-relaxed mt-1">
            One home for your team, your travelers, and every extraordinary journey in between.
          </p>
        </div>
      </div>

      {/* ─── RIGHT LOGIN FORM PANEL (CREMA IVORY #E9E4DA) ─── */}
      <div className="w-full md:w-1/2 flex flex-col justify-between p-8 sm:p-12 lg:p-16 bg-[#E9E4DA] min-h-[600px]">
        
        {/* Top Utility: Contact Support */}
        <div className="flex justify-end">
          <a 
            href="mailto:support@olixora.com" 
            className="text-xs font-medium text-[#4E5D55] hover:text-[#1D3B2C] flex items-center gap-1 transition-colors"
          >
            Need a hand? <span className="underline">Contact support</span> <ArrowUpRight size={12} className="text-[#FF4A1C]" />
          </a>
        </div>

        {/* Center: Auth Form Box */}
        <div className="max-w-md w-full mx-auto my-auto py-8">
          
          {/* Eyebrow badge */}
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#1D3B2C] bg-[#FFEBE5] border border-[#FF4A1C]/30 px-2.5 py-0.5 rounded-full mb-3">
            <span className="w-1.5 h-1.5 rounded-full bg-[#FF4A1C]" />
            Operational workspace
          </span>

          <h2 className="text-3xl sm:text-4xl font-serif text-[#1D3B2C] tracking-tight mb-2">
            {isLogin ? 'Sign in to Olixora' : 'Create your account'}
          </h2>
          <p className="text-xs text-[#4E5D55] mb-8">
            {isLogin ? 'Enter your credentials to access operations.' : 'Sign up using your approved organizational email.'}
          </p>

          {/* Form */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            
            {!isLogin && (
              <TextInput
                label="Full Name"
                type="text"
                isRequired={!isLogin}
                value={formData.fullName}
                onChange={val => setFormData({ ...formData, fullName: val })}
                placeholder="Sofia Bennett"
                width="100%"
              />
            )}

            {/* Work email */}
            <TextInput
              label="Work email"
              type="email"
              isRequired
              value={formData.email}
              onChange={val => setFormData({ ...formData, email: val })}
              placeholder="sofia@olixora.com"
              width="100%"
            />

            {/* Password */}
            <div className="relative">
              <TextInput
                label="Password"
                type={showPassword ? 'text' : 'password'}
                isRequired
                value={formData.password}
                onChange={val => setFormData({ ...formData, password: val })}
                placeholder="••••••••••••"
                width="100%"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 bottom-2.5 text-[#4E5D55] hover:text-[#1D3B2C] cursor-pointer"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>

            {/* Remember me & Forgot Password */}
            <div className="flex items-center justify-between text-xs pt-1">
              <CheckboxInput
                label="Remember me"
                size="sm"
                value={rememberMe}
                onChange={checked => setRememberMe(checked)}
              />

              <button 
                type="button" 
                onClick={() => alert("Password reset instructions will be sent to your administrator or email.")}
                className="text-[#4E5D55] hover:text-[#1D3B2C] transition-colors cursor-pointer"
              >
                Forgot password?
              </button>
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-3 rounded-xl bg-[#FFEBE5] border border-[#FF4A1C]/40 text-xs text-[#1D3B2C]">
                {error}
              </div>
            )}

            {/* Primary Sign In Button (Astryx Button) */}
            <div className="mt-2">
              <Button
                type="submit"
                label={isLogin ? 'Sign in' : 'Create account'}
                variant="primary"
                size="lg"
                width="100%"
                isLoading={loading}
                endContent={<ArrowRight size={14} className="text-[#FF4A1C]" />}
              />
            </div>

            {/* Divider */}
            <div className="flex items-center gap-3 my-2">
              <div className="flex-1 h-px bg-[#D4CEC2]" />
              <span className="text-[11px] text-[#4E5D55]">or</span>
              <div className="flex-1 h-px bg-[#D4CEC2]" />
            </div>

            {/* Continue with Google */}
            <button
              type="button"
              onClick={() => alert("Google SSO is available for authorized team domains.")}
              className="w-full py-2.5 rounded-xl border border-[#D4CEC2] hover:border-[#D4CEC2] bg-[#FFFFFF] hover:bg-[#E9E4DA] text-xs font-semibold text-[#1D3B2C] flex items-center justify-center gap-2 transition-all cursor-pointer shadow-2xs"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path fill="#FF4A1C" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"/>
                <path fill="#1D3B2C" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z"/>
                <path fill="#FF4A1C" opacity="0.65" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"/>
                <path fill="#1D3B2C" opacity="0.8" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
              </svg>
              <span>Continue with Google</span>
            </button>

            {/* Invitation Helper Note */}
            <p className="text-center text-xs text-[#4E5D55] mt-4">
              New here? <span className="text-[#1D3B2C] font-semibold">Ask your admin for a workspace invitation.</span>
            </p>
            <p className="text-center text-xs text-[#4E5D55]">
              {isLogin ? "Need to setup invited account? " : "Already confirmed? "}
              <button 
                type="button" 
                onClick={() => { setIsLogin(!isLogin); setError(null); }}
                className="text-[#1D3B2C] font-semibold hover:underline cursor-pointer"
              >
                {isLogin ? "Activate Invite" : "Return to Sign In"}
              </button>
            </p>
          </form>
        </div>

        {/* Bottom Footer */}
        <div className="text-center text-xs text-[#4E5D55]">
          Secure access. Extraordinary possibilities.
        </div>
      </div>

    </div>
  );
}
