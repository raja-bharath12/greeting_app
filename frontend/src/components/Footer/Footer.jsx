import { Link } from 'react-router-dom';
import { Sparkles, Heart } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

export default function Footer() {
  const { user } = useAuth();

  return (
    <footer className="border-t border-slate-200/80 dark:border-white/10 bg-white/60 dark:bg-black/30">
      <div className="wishora-shell py-10 sm:py-12">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-amber-400 via-rose-500 to-indigo-600 text-white">
                <Sparkles className="h-4 w-4" />
              </div>
              <span className="font-display text-lg font-bold tracking-wider">WISHORA</span>
            </div>
            <p className="mt-3 max-w-md text-sm text-slate-600 dark:text-slate-400">
              Every Emotion Deserves an Experience. Transform ordinary wishes into interactive reveals,
              memory timelines, AI-narrated stories, and shareable celebrations across English, Tamil,
              Hindi, Malayalam, and Telugu.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-white">Platform</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li><Link to="/occasions" className="hover:text-amber-400">Occasions</Link></li>
              <li><Link to="/themes" className="hover:text-amber-400">Theme Studio</Link></li>
              <li><Link to="/customize" className="hover:text-amber-400">Greeting Editor</Link></li>
              <li><Link to="/g/8xK92LmP" className="hover:text-amber-400">Sample Greeting</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-white">Account</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li><Link to="/auth" className="hover:text-amber-400">Sign In / Register</Link></li>
              <li><Link to="/my-greetings" className="hover:text-amber-400">My Greetings</Link></li>
              {user?.role === 'ADMIN' && (
                <li><Link to="/admin" className="hover:text-amber-400">Admin Console</Link></li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-200 dark:border-white/10 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} WISHORA. Crafted with <Heart className="inline h-3.5 w-3.5 text-rose-500" /> for unforgettable moments.</p>
          <p>Supports English • தமிழ் • हिन्दी • മലയാളം • తెలుగు</p>
        </div>
      </div>
    </footer>
  );
}
