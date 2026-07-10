import React, { useState } from 'react';
import { LogIn, GraduationCap, Sparkles, Loader2, ShieldCheck, Globe, BookOpen } from 'lucide-react';
import { signIn } from '../firebase';
import { motion } from 'motion/react';

interface LoginProps {
  onLoginSuccess: (user: any) => void;
}

export default function Login({ onLoginSuccess }: LoginProps) {
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setError(null);
    try {
      const user = await signIn();
      onLoginSuccess(user);
    } catch (err) {
      setError("Failed to sign in. Please try again.");
      console.error(err);
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row overflow-hidden">
      {/* Left Side: Branding & Info */}
      <div className="lg:w-1/2 bg-indigo-600 p-12 lg:p-24 text-white flex flex-col justify-between relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500 rounded-full blur-3xl -mr-48 -mt-48 opacity-50"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-indigo-700 rounded-full blur-3xl -ml-48 -mb-48 opacity-50"></div>
        
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-12">
            <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-indigo-600 shadow-xl shadow-indigo-900/20">
              <GraduationCap size={28} />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">Belize Teacher Planner</h1>
          </div>
          
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="space-y-6"
          >
            <h2 className="text-5xl lg:text-6xl font-bold leading-tight">
              The AI Operating System for <span className="text-indigo-200 italic">Belizean Teachers.</span>
            </h2>
            <p className="text-xl text-indigo-100 max-w-lg leading-relaxed">
              Plan your entire school year in minutes. From curriculum pacing to 5E lesson plans and classroom resources, all powered by AI.
            </p>
          </motion.div>
        </div>

        <div className="relative z-10 grid grid-cols-2 gap-8 pt-12 border-t border-indigo-500/30">
          <div className="flex items-start gap-4">
            <div className="p-2 bg-indigo-500/30 rounded-lg"><ShieldCheck size={20} /></div>
            <div>
              <h4 className="font-bold text-sm">Secure & Private</h4>
              <p className="text-xs text-indigo-200 mt-1">Your plans are yours. Securely stored in the cloud.</p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <div className="p-2 bg-indigo-500/30 rounded-lg"><Globe size={20} /></div>
            <div>
              <h4 className="font-bold text-sm">Belize National Curriculum</h4>
              <p className="text-xs text-indigo-200 mt-1">Pre-loaded with national standards and cycles.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side: Login Form */}
      <div className="lg:w-1/2 flex items-center justify-center p-8 lg:p-24 bg-white">
        <div className="max-w-md w-full space-y-10">
          <div className="text-center lg:text-left">
            <h3 className="text-3xl font-bold text-slate-900 mb-3">Welcome Back</h3>
            <p className="text-slate-500">Sign in with your Google account to access your planning dashboard.</p>
          </div>

          <div className="space-y-6">
            <button
              onClick={handleLogin}
              disabled={isLoggingIn}
              className="w-full flex items-center justify-center gap-4 px-8 py-4 bg-white border-2 border-slate-100 rounded-2xl font-bold text-slate-700 hover:border-indigo-200 hover:bg-slate-50 transition-all shadow-sm group disabled:opacity-50"
            >
              {isLoggingIn ? (
                <Loader2 size={24} className="animate-spin text-indigo-600" />
              ) : (
                <>
                  <img src="https://www.google.com/favicon.ico" alt="Google" className="w-6 h-6" />
                  Continue with Google
                </>
              )}
            </button>

            {error && (
              <div className="p-4 bg-red-50 border border-red-100 rounded-xl text-red-600 text-sm text-center">
                {error}
              </div>
            )}

            <div className="relative">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-100"></div></div>
              <div className="relative flex justify-center text-xs uppercase"><span className="bg-white px-4 text-slate-400 font-bold tracking-widest">Trusted by Educators</span></div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="p-4 bg-slate-50 rounded-2xl flex flex-col items-center gap-2 text-center">
                <BookOpen size={20} className="text-indigo-600" />
                <span className="text-[10px] font-bold text-slate-500 uppercase">Curriculum</span>
              </div>
              <div className="p-4 bg-slate-50 rounded-2xl flex flex-col items-center gap-2 text-center">
                <Sparkles size={20} className="text-indigo-600" />
                <span className="text-[10px] font-bold text-slate-500 uppercase">AI Planning</span>
              </div>
              <div className="p-4 bg-slate-50 rounded-2xl flex flex-col items-center gap-2 text-center">
                <LogIn size={20} className="text-indigo-600" />
                <span className="text-[10px] font-bold text-slate-500 uppercase">Cloud Sync</span>
              </div>
            </div>
          </div>

          <p className="text-center text-xs text-slate-400">
            By signing in, you agree to our Terms of Service and Privacy Policy.
          </p>
        </div>
      </div>
    </div>
  );
}
