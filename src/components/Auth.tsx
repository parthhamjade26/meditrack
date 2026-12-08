import { FormEvent, useState } from 'react';
import { Activity, Heart } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export default function Auth({ initialError }: { initialError?: string }) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase) return;

    setError('');
    setMessage('');
    setSubmitting(true);

    try {
      if (isSignUp) {
        const { data, error: authError } = await supabase.auth.signUp({ email, password });
        if (authError) throw authError;
        if (!data.session) {
          setMessage('Check your email to confirm your account, then sign in.');
        }
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
        if (authError) throw authError;
      }
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-teal-50/40 to-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-teal-500 to-teal-600 text-white shadow-lg shadow-teal-500/30 mb-4">
            <Heart className="w-8 h-8" />
          </div>
          <h1 className="text-3xl font-bold text-slate-800">MediTrack</h1>
          <p className="text-slate-500 mt-2">Sign in to securely access your health data.</p>
        </div>

        <form onSubmit={submit} className="bg-white rounded-2xl shadow-xl shadow-slate-200/60 border border-slate-100 p-6 sm:p-8 space-y-5">
          <h2 className="text-lg font-semibold text-slate-800">
            {isSignUp ? 'Create your account' : 'Welcome back'}
          </h2>
          {(initialError || error) && (
            <p role="alert" className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-sm text-rose-700">
              {error || initialError}
            </p>
          )}
          {message && (
            <p role="status" className="rounded-xl bg-teal-50 border border-teal-200 px-3 py-2 text-sm text-teal-700">
              {message}
            </p>
          )}
          <div>
            <label htmlFor="auth-email" className="text-sm font-medium text-slate-700 mb-1.5 block">Email</label>
            <input id="auth-email" className={inputClass} type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
          </div>
          <div>
            <label htmlFor="auth-password" className="text-sm font-medium text-slate-700 mb-1.5 block">Password</label>
            <input id="auth-password" className={inputClass} type="password" autoComplete={isSignUp ? 'new-password' : 'current-password'} minLength={6} required value={password} onChange={(event) => setPassword(event.target.value)} />
          </div>
          <button type="submit" disabled={submitting} className="w-full rounded-xl bg-gradient-to-r from-teal-500 to-teal-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-teal-500/30 transition hover:from-teal-600 hover:to-teal-700 disabled:opacity-60">
            {submitting ? 'Please wait…' : isSignUp ? 'Create account' : 'Sign in'}
          </button>
          <p className="text-center text-sm text-slate-500">
            {isSignUp ? 'Already have an account?' : 'New to MediTrack?'}{' '}
            <button type="button" className="font-semibold text-teal-600 hover:text-teal-700" onClick={() => { setIsSignUp((value) => !value); setError(''); setMessage(''); }}>
              {isSignUp ? 'Sign in' : 'Create an account'}
            </button>
          </p>
        </form>

        <div className="flex items-center justify-center gap-2 mt-6 text-xs text-slate-400">
          <Activity className="w-3.5 h-3.5" />
          Your records are stored in your secured account.
        </div>
      </div>
    </div>
  );
}
