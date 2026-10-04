import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, User as UserIcon, ArrowRight, Loader2, Sparkles } from 'lucide-react';
import { signInUser, signUpUser } from '../services/api';

export default function Auth({ onLogin }) {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    fullName: ''
  });

  const navigate = useNavigate();

  const handleToggle = () => {
    setIsLogin(!isLogin);
    setError(null);
    setFormData({ email: '', password: '', fullName: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (isLogin) {
        await signInUser(formData.email, formData.password);
      } else {
        await signUpUser(formData.email, formData.password, formData.fullName);
        // Supabase might require email confirmation depending on settings. 
        // Assuming auto-login for now if confirmation is off.
      }
      
      if (onLogin) onLogin();
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-surface-alt flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-5xl h-[600px] bg-white rounded-[2rem] shadow-2xl overflow-hidden flex relative">
        
        {/* Sliding Visual Panel */}
        <div 
          className={`absolute top-0 bottom-0 w-1/2 z-10 transition-transform duration-700 ease-in-out hidden md:block ${
            isLogin ? 'translate-x-full' : 'translate-x-0'
          }`}
        >
          <div className="w-full h-full relative overflow-hidden">
            <div className="absolute inset-0 bg-ink z-10 mix-blend-multiply opacity-20" />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/20 to-transparent z-10" />
            
            <img 
              src={isLogin 
                ? "https://images.unsplash.com/photo-1512100356356-de1b84283e18?auto=format&fit=crop&q=80" 
                : "https://images.unsplash.com/photo-1454496522488-7a8e488e8606?auto=format&fit=crop&q=80"}
              alt="Mountain Expedition" 
              className="w-full h-full object-cover transition-all duration-1000 scale-105"
            />
            
            <div className="absolute bottom-12 left-12 right-12 z-20">
              <h2 className="text-4xl font-bold mb-4 tracking-tight !text-white drop-shadow-lg">
                {isLogin ? 'Welcome Back.' : 'Join the Journey.'}
              </h2>
              <p className="!text-white/90 text-lg leading-relaxed drop-shadow-md">
                {isLogin 
                  ? 'Access your unified command center for expeditions, customers, and operations.' 
                  : 'Get started with the most powerful CRM designed specifically for adventure and travel.'}
              </p>
            </div>
          </div>
        </div>

        {/* Forms Container */}
        <div className="absolute inset-0 flex z-0">
          
          {/* LOGIN FORM (Left Side) */}
          <div className={`w-full md:w-1/2 h-full p-12 flex flex-col justify-center transition-opacity duration-700 ${!isLogin ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
            <div className="max-w-sm mx-auto w-full">
              <div className="flex items-center gap-2 mb-8">
                <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center text-white">
                  <Sparkles size={16} />
                </div>
                <span className="font-bold text-xl tracking-tight text-ink">Olixora</span>
              </div>
              
              <h3 className="text-3xl font-bold text-ink tracking-tight mb-2">Welcome Back</h3>
              <p className="text-ink-soft mb-8">Enter your credentials to access the CRM.</p>
              
              <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                <div className="flex flex-col gap-2">
                  <label className="input-label">Email Address</label>
                  <div className="relative">
                    <Mail size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
                    <input 
                      type="email" 
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({...formData, email: e.target.value})}
                      className="input-field pl-10" 
                      placeholder="admin@olixoratravel.com" 
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <label className="input-label">Password</label>
                  <div className="relative">
                    <Lock size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
                    <input 
                      type="password" 
                      required
                      value={formData.password}
                      onChange={(e) => setFormData({...formData, password: e.target.value})}
                      className="input-field pl-10" 
                      placeholder="••••••••" 
                    />
                  </div>
                </div>

                {error && <div className="text-sm text-warning bg-warning/10 p-3 rounded-lg border border-warning/20">{error}</div>}

                <button type="submit" disabled={loading} className="btn-primary w-full justify-center mt-2 shadow-btn group">
                  {loading ? <Loader2 size={18} className="animate-spin" /> : (
                    <>Sign In <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" /></>
                  )}
                </button>
                
                <p className="text-center text-sm text-ink-soft mt-4">
                  Don't have an account? <button type="button" onClick={handleToggle} className="text-accent font-semibold hover:underline">Sign Up</button>
                </p>
              </form>
            </div>
          </div>

          {/* SIGNUP FORM (Right Side) */}
          <div className={`w-full md:w-1/2 h-full p-12 flex flex-col justify-center transition-opacity duration-700 ${isLogin ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
            <div className="max-w-sm mx-auto w-full">
              <div className="flex items-center gap-2 mb-8">
                <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center text-white">
                  <Sparkles size={16} />
                </div>
                <span className="font-bold text-xl tracking-tight text-ink">Olixora</span>
              </div>
              
              <h3 className="text-3xl font-bold text-ink tracking-tight mb-2">Create Account</h3>
              <p className="text-ink-soft mb-8">Sign up to start managing your expeditions.</p>
              
              <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                <div className="flex flex-col gap-2">
                  <label className="input-label">Full Name</label>
                  <div className="relative">
                    <UserIcon size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
                    <input 
                      type="text" 
                      required
                      value={formData.fullName}
                      onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                      className="input-field pl-10" 
                      placeholder="Jane Doe" 
                    />
                  </div>
                </div>
                
                <div className="flex flex-col gap-2">
                  <label className="input-label">Email Address</label>
                  <div className="relative">
                    <Mail size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
                    <input 
                      type="email" 
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({...formData, email: e.target.value})}
                      className="input-field pl-10" 
                      placeholder="jane@example.com" 
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <label className="input-label">Password</label>
                  <div className="relative">
                    <Lock size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
                    <input 
                      type="password" 
                      required
                      value={formData.password}
                      onChange={(e) => setFormData({...formData, password: e.target.value})}
                      className="input-field pl-10" 
                      placeholder="••••••••" 
                    />
                  </div>
                </div>

                {error && <div className="text-sm text-warning bg-warning/10 p-3 rounded-lg border border-warning/20">{error}</div>}

                <button type="submit" disabled={loading} className="btn-primary w-full justify-center mt-2 shadow-btn">
                  {loading ? <Loader2 size={18} className="animate-spin" /> : 'Create Account'}
                </button>
                
                <p className="text-center text-sm text-ink-soft mt-4">
                  Already have an account? <button type="button" onClick={handleToggle} className="text-accent font-semibold hover:underline">Sign In</button>
                </p>
              </form>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
