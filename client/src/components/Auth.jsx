import React, { useState } from 'react';
import axios from 'axios';
import { useAuthStore } from '../store';
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, User, KeyRound, ArrowRight, ArrowLeft } from 'lucide-react';

// eslint-disable-next-line no-unused-vars
const InputField = ({ icon: Icon, type, placeholder, value, onChange }) => (
    <div className="relative group">
        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-white/40 group-focus-within:text-blue-400 transition-colors">
            <Icon size={18} />
        </div>
        <input
            type={type}
            className="w-full bg-white/5 border border-white/10 rounded-2xl py-3.5 pl-12 pr-4 text-sm text-white focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 transition-all placeholder:text-white/20"
            placeholder={placeholder}
            value={value}
            onChange={onChange}
            required
        />
    </div>
);

const Auth = () => {
    const [view, setView] = useState('login'); // login, signup, forgot
    const [formData, setFormData] = useState({ username: '', email: '', password: '', newPassword: '' });
    const [error, setError] = useState('');
    const [msg, setMsg] = useState('');
    const [loading, setLoading] = useState(false);
    const { setAuth } = useAuthStore();

    const handleChange = (e, field) => setFormData({ ...formData, [field]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setMsg('');
        setLoading(true);

        try {
            if (view === 'signup') {
                const res = await axios.post('/api/auth/signup', {
                    username: formData.username,
                    email: formData.email,
                    password: formData.password
                });
                setAuth(res.data.user, res.data.token);
            } else if (view === 'login') {
                const res = await axios.post('/api/auth/login', {
                    email: formData.email,
                    password: formData.password
                });
                setAuth(res.data.user, res.data.token);
            } else if (view === 'forgot') {
                const res = await axios.post('/api/auth/forgot', {
                    email: formData.email,
                    newPassword: formData.newPassword
                });
                setMsg(res.data.message);
                setTimeout(() => setView('login'), 3000);
            }
        } catch (err) {
            setError(err.response?.data?.error || 'Authentication failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-[#0a0a0a] flex items-center justify-center font-sans overflow-y-auto py-10">
            {/* Animated Background Blob */}
            <div className="absolute inset-0 z-0 flex items-center justify-center opacity-30 pointer-events-none">
                <div className="w-[800px] h-[800px] bg-blue-600 rounded-full blur-[150px] mix-blend-screen opacity-50 animate-pulse" />
                <div className="absolute w-[600px] h-[600px] bg-purple-600 rounded-full blur-[120px] mix-blend-screen opacity-40 ml-40 mt-40" />
            </div>

            <AnimatePresence mode="wait">
                <motion.div
                    key={view}
                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: -20 }}
                    transition={{ duration: 0.3 }}
                    className="relative z-10 w-full max-w-md"
                >
                    <div className="bg-[#121416]/80 backdrop-blur-2xl border border-white/10 rounded-3xl shadow-2xl overflow-hidden shadow-blue-500/5">
                        <div className="px-10 py-12">
                            {/* Header */}
                            <div className="text-center mb-10">
                                <div className="inline-flex items-center justify-center p-4 bg-white/5 rounded-2xl mb-6 shadow-inner border border-white/5">
                                    <KeyRound size={32} className="text-blue-400" />
                                </div>
                                <p className="text-sm font-mono text-blue-400/60 uppercase tracking-[0.2em] mb-2">
                                    {view === 'login' ? 'System Login' : view === 'signup' ? 'Create Account' : 'Reset Access'}
                                </p>
                                <h1 className="text-4xl font-black text-white tracking-tighter italic uppercase mb-2">
                                    F15 OS
                                </h1>
                                <p className="text-[10px] text-white/30 uppercase tracking-widest">
                                    {view === 'login' ? 'Authenticate to access persistent core' 
                                    : view === 'signup' ? 'Register new credentials' 
                                    : 'Recover your encrypted key'}
                                </p>
                            </div>

                            {/* Error/Message */}
                            <AnimatePresence>
                                {error && (
                                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs text-center py-3 px-4 rounded-xl mb-6 font-bold tracking-wide">
                                        {error}
                                    </motion.div>
                                )}
                                {msg && (
                                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="bg-green-500/10 border border-green-500/20 text-green-400 text-xs text-center py-3 px-4 rounded-xl mb-6 font-bold tracking-wide">
                                        {msg}
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            {/* Form */}
                            <form onSubmit={handleSubmit} className="space-y-4">
                                {view === 'signup' && (
                                    <InputField icon={User} type="text" placeholder="Username" value={formData.username} onChange={(e) => handleChange(e, 'username')} />
                                )}
                                <InputField icon={Mail} type="email" placeholder="Email Address" value={formData.email} onChange={(e) => handleChange(e, 'email')} />
                                {(view === 'login' || view === 'signup') && (
                                    <InputField icon={Lock} type="password" placeholder="Password" value={formData.password} onChange={(e) => handleChange(e, 'password')} />
                                )}
                                {view === 'forgot' && (
                                    <InputField icon={Lock} type="password" placeholder="New Password" value={formData.newPassword} onChange={(e) => handleChange(e, 'newPassword')} />
                                )}

                                {view === 'login' && (
                                    <div className="flex justify-end pt-1">
                                        <button type="button" onClick={() => setView('forgot')} className="text-xs font-semibold text-white/40 hover:text-white transition-colors">
                                            Forgot password?
                                        </button>
                                    </div>
                                )}

                                <button 
                                    type="submit" 
                                    disabled={loading}
                                    className="w-full relative flex items-center justify-center space-x-2 bg-blue-600 hover:bg-blue-500 text-white font-black text-xs uppercase tracking-[0.2em] py-4 rounded-2xl transition-all shadow-lg shadow-blue-500/20 active:scale-95 disabled:opacity-50 disabled:active:scale-100 group mt-6"
                                >
                                    <span>{loading ? 'Processing...' : view === 'login' ? 'Authenticate' : view === 'signup' ? 'Create Account' : 'Reset Password'}</span>
                                    {!loading && <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />}
                                </button>
                            </form>
                        </div>

                        {/* Footer Toggle */}
                        <div className="bg-[#0a0c0e] py-6 text-center border-t border-white/5">
                            {view === 'login' ? (
                                <p className="text-xs text-white/40 font-medium">
                                    New to F15 OS?{' '}
                                    <button onClick={() => setView('signup')} className="text-blue-400 hover:text-white transition-colors font-bold ml-1">Create Account</button>
                                </p>
                            ) : (
                                <button onClick={() => setView('login')} className="flex items-center justify-center space-x-2 w-full text-xs text-white/40 hover:text-white transition-colors font-bold">
                                    <ArrowLeft size={14} />
                                    <span>Back to Login</span>
                                </button>
                            )}
                        </div>
                    </div>
                </motion.div>
            </AnimatePresence>
        </div>
    );
};

export default Auth;
