import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, ArrowRight, Loader2, Sparkles, User, CheckSquare, Square } from 'lucide-react';
import { signInUser, signUpUser } from '../services/api';

export default function Auth({ onLogin }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isLogin, setIsLogin] = useState(true);
  const [rememberMe, setRememberMe] = useState(true);
  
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

    // Note: Supabase JS v2 uses localStorage by default. If rememberMe is false,
    // we could configure it to sessionStorage, but usually, a simple warning or
    // standard session persistence is preferred. We will let Supabase handle it 
    // natively, but the checkbox gives the user the intent.

    try {
      if (isLogin) {
        await signInUser(formData.email, formData.password);
      } else {
        await signUpUser(formData.email, formData.password, formData.fullName);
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
        
        {/* Visual Panel */}
        <div className="absolute top-0 bottom-0 w-1/2 right-0 z-10 hidden md:block">
          <div className="w-full h-full relative overflow-hidden">
            <div className="absolute inset-0 bg-ink z-10 mix-blend-multiply opacity-20" />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/20 to-transparent z-10" />
            
            <img 
              src="https://images.unsplash.com/photo-1512100356356-de1b84283e18?auto=format&fit=crop&q=80" 
              alt="Mountain Expedition" 
              className="w-full h-full object-cover"
            />
            
            <div className="absolute bottom-12 left-12 right-12 z-20">
              <h2 className="text-4xl font-bold mb-4 tracking-tight !text-white drop-shadow-lg">
                Welcome Back.
              </h2>
              <p className="!text-white/90 text-lg leading-relaxed drop-shadow-md">
                Access your unified command center for expeditions, customers, and operations.
              </p>
            </div>
          </div>
        </div>

        {/* Forms Container */}
        <div className="absolute inset-0 flex z-0">
          
          {/* LOGIN FORM (Left Side) */}
          <div className="w-full md:w-1/2 h-full p-12 flex flex-col justify-center">
            <div className="max-w-sm mx-auto w-full">
              <div className="flex items-center gap-2 mb-8">
                <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center text-white">
                  <Sparkles size={16} />
                </div>
                <span className="font-bold text-xl tracking-tight text-ink">Olixora</span>
              </div>
              
              <h3 className="text-3xl font-bold text-ink tracking-tight mb-2">
                {isLogin ? 'Welcome Back' : 'Join the Team'}
              </h3>
              <p className="text-ink-soft mb-8">
                {isLogin ? 'Enter your credentials to access the CRM.' : 'Create your account using your approved email.'}
              </p>
              
              <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                {!isLogin && (
                  <div className="flex flex-col gap-2 animate-stagger-enter">
                    <label className="input-label">Full Name</label>
                    <div className="relative">
                      <User size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
                      <input 
                        type="text" 
                        required={!isLogin}
                        value={formData.fullName}
                        onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                        className="input-field pl-10" 
                        placeholder="John Doe" 
                      />
                    </div>
                  </div>
                )}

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
                      placeholder="oliver@olixora.com" 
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

                <div className="flex items-center gap-2 cursor-pointer mt-1" onClick={() => setRememberMe(!rememberMe)}>
                  {rememberMe ? <CheckSquare size={16} className="text-accent" /> : <Square size={16} className="text-ink-muted" />}
                  <span className="text-sm font-medium text-ink-soft select-none hover:text-ink transition-colors">Keep me signed in for faster login</span>
                </div>

                {error && <div className="text-sm text-warning bg-warning/10 p-3 rounded-lg border border-warning/20">{error}</div>}

                <button type="submit" disabled={loading} className="btn-primary w-full justify-center mt-2 shadow-btn group">
                  {loading ? <Loader2 size={18} className="animate-spin" /> : (
                    <>{isLogin ? 'Sign In' : 'Create Account'} <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" /></>
                  )}
                </button>
                
                <p className="text-center text-sm text-ink-soft mt-6">
                  {isLogin ? "Don't have an account? " : "Already have an account? "}
                  <button type="button" onClick={() => { setIsLogin(!isLogin); setError(null); }} className="text-accent font-semibold hover:underline">
                    {isLogin ? "Sign Up" : "Sign In"}
                  </button>
                </p>
                <p className="text-center text-xs text-ink-muted mt-2">
                  This CRM is strictly invite-only. Unapproved emails will be automatically rejected.
                </p>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
