import { useEffect, useState } from 'react';
import Icon from './components/Icon';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import CertificatePreview from './components/CertificatePreview';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5000';

export default function App() {
  const [currentView, setCurrentView] = useState('loading'); // 'loading', 'setup', 'public', 'login', 'dashboard'
  const [setupData, setSetupData] = useState({ name: '', email: '', password: '' });
  const [setupLoading, setSetupLoading] = useState(false);
  const [setupError, setSetupError] = useState('');

  // Auth state
  const [token, setToken] = useState(() => localStorage.getItem('cvs_token') || '');
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('cvs_user');
    return saved ? JSON.parse(saved) : null;
  });

  // Public search state
  const [certificateId, setCertificateId] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [verifiedCert, setVerifiedCert] = useState(null);

  // Check setup status and validate existing session on load
  useEffect(() => {
    const checkStatus = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/auth/setup-status`);
        const json = await res.json().catch(() => ({}));
        
        if (json.needsSetup) {
          setCurrentView('setup');
          return;
        }

        // If we have token, let's double check if it is active. If not, clear it.
        if (token && currentUser) {
          setCurrentView('dashboard');
        } else {
          setCurrentView('public');
        }
      } catch (err) {
        console.error('Error during initial setup status check', err);
        setCurrentView('public');
      }
    };
    checkStatus();
  }, [token, currentUser]);

  // Login handler
  const handleLoginSuccess = (userToken, user) => {
    localStorage.setItem('cvs_token', userToken);
    localStorage.setItem('cvs_user', JSON.stringify(user));
    setToken(userToken);
    setCurrentUser(user);
    setCurrentView('dashboard');
  };

  // Logout handler
  const handleLogout = () => {
    localStorage.removeItem('cvs_token');
    localStorage.removeItem('cvs_user');
    setToken('');
    setCurrentUser(null);
    setCurrentView('public');
  };

  // Bootstrap Admin Form Submit
  const handleSetupSubmit = async (e) => {
    e.preventDefault();
    setSetupError('');
    setSetupLoading(true);

    try {
      const res = await fetch(`${API_BASE}/api/auth/bootstrap-admin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(setupData),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || 'Failed to bootstrap administrative account.');
      }

      // Automatically log them in after bootstrapping
      const loginRes = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: setupData.email, password: setupData.password }),
      });

      const loginJson = await loginRes.json().catch(() => ({}));
      if (!loginRes.ok) {
        throw new Error('Bootstrap success, but auto-login failed. Please sign in manually.');
      }

      handleLoginSuccess(loginJson.token, loginJson.user);
    } catch (err) {
      setSetupError(err.message || 'Setup error');
    } finally {
      setSetupLoading(false);
    }
  };

  // Public Search Submission
  const handlePublicSearch = async (e) => {
    e.preventDefault();
    setSearchError('');
    setVerifiedCert(null);
    const id = certificateId.trim();
    if (!id) return;

    setSearchLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/certificates/verify/${encodeURIComponent(id)}`);
      const json = await res.json().catch(() => ({}));
      
      if (!res.ok) {
        throw new Error(json.error || 'No matching certificate found in our records.');
      }
      setVerifiedCert(json);
    } catch (err) {
      setSearchError(err.message || 'Verification search encountered an issue.');
    } finally {
      setSearchLoading(false);
    }
  };

  // PDF Download Trigger
  const handlePdfDownload = () => {
    if (!verifiedCert) return;
    const id = verifiedCert.certificateId;
    window.open(`${API_BASE}/api/certificates/download/${encodeURIComponent(id)}.pdf`, '_blank', 'noopener,noreferrer');
  };

  if (currentView === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-900 text-slate-400">
        <div className="flex flex-col items-center gap-3">
          <Icon name="spinner" className="h-10 w-10 text-indigo-500" />
          <span className="text-sm font-semibold tracking-wider uppercase">Loading Portal...</span>
        </div>
      </div>
    );
  }

  // Setup View
  if (currentView === 'setup') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-900 px-4 py-12 relative overflow-hidden">
        <div className="absolute -top-40 -left-40 h-96 w-96 rounded-full bg-indigo-600/25 blur-3xl"></div>
        <div className="absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-violet-600/25 blur-3xl"></div>

        <div className="w-full max-w-md z-10">
          <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-8 shadow-2xl backdrop-blur-xl">
            <div className="text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-500 to-violet-500 text-white shadow-lg">
                <Icon name="shield" className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-2xl font-bold tracking-tight text-white">System Initialization</h2>
              <p className="mt-1.5 text-sm text-slate-450">
                Setup the master Administrator account to activate the verification system.
              </p>
            </div>

            <form onSubmit={handleSetupSubmit} className="mt-8 space-y-5">
              {setupError && (
                <div className="flex items-start gap-2.5 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400 animate-fadeIn">
                  <Icon name="alertCircle" className="h-5 w-5 shrink-0 mt-0.5" />
                  <span>{setupError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold tracking-wider text-slate-400 uppercase">Administrator Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Administrator"
                  value={setupData.name}
                  onChange={(e) => setSetupData({ ...setupData, name: e.target.value })}
                  className="w-full mt-1.5 rounded-xl border border-slate-880 bg-slate-900 px-4 py-3 text-sm text-white outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold tracking-wider text-slate-400 uppercase">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="admin@college.edu"
                  value={setupData.email}
                  onChange={(e) => setSetupData({ ...setupData, email: e.target.value })}
                  className="w-full mt-1.5 rounded-xl border border-slate-880 bg-slate-900 px-4 py-3 text-sm text-white outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold tracking-wider text-slate-400 uppercase">Admin Password</label>
                <input
                  type="password"
                  required
                  placeholder="Minimum 8 characters"
                  value={setupData.password}
                  onChange={(e) => setSetupData({ ...setupData, password: e.target.value })}
                  className="w-full mt-1.5 rounded-xl border border-slate-880 bg-slate-900 px-4 py-3 text-sm text-white outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <button
                type="submit"
                disabled={setupLoading}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 py-3.5 text-sm font-semibold text-white shadow-lg hover:scale-[1.01] transition-all disabled:opacity-50"
              >
                {setupLoading ? (
                  <>
                    <Icon name="spinner" className="h-5 w-5" />
                    Initializing System...
                  </>
                ) : (
                  <>
                    <Icon name="shield" className="h-5 w-5" />
                    Bootstrap Admin Account
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // Login View
  if (currentView === 'login') {
    return (
      <Login
        apiBase={API_BASE}
        onLoginSuccess={handleLoginSuccess}
        onCancel={() => setCurrentView('public')}
      />
    );
  }

  // Dashboard View
  if (currentView === 'dashboard') {
    return (
      <Dashboard
        apiBase={API_BASE}
        token={token}
        currentUser={currentUser}
        onLogout={handleLogout}
      />
    );
  }

  // Public Verification View (Landing Page)
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between relative overflow-hidden">
      {/* Background Decorative Grids / Lights */}
      <div className="absolute top-0 inset-x-0 h-160 bg-gradient-to-b from-indigo-950/20 to-transparent pointer-events-none select-none"></div>
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 h-140 w-140 rounded-full bg-indigo-500/5 blur-3xl pointer-events-none select-none"></div>

      {/* Header */}
      <header className="relative z-10 max-w-6xl mx-auto w-full px-6 py-6 flex items-center justify-between border-b border-slate-900">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-600 to-yellow-500 text-white shadow-md">
            <Icon name="award" className="h-5.5 w-5.5" />
          </div>
          <div>
            <h1 className="font-bold tracking-tight text-white leading-none text-base">CVS Portal</h1>
            <span className="text-4xs font-semibold tracking-wider text-slate-500 uppercase">Certificate Verification System</span>
          </div>
        </div>

        <button
          onClick={() => setCurrentView('login')}
          className="flex items-center gap-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-300 hover:text-slate-150 transition-all hover:scale-[1.01]"
        >
          <Icon name="login" className="h-4 w-4" />
          Staff Sign In
        </button>
      </header>

      {/* Main Body */}
      <main className="relative z-10 flex-1 max-w-4xl mx-auto w-full px-6 py-16 flex flex-col items-center justify-center gap-12">
        <div className="text-center max-w-2xl space-y-4">
          <h2 className="text-4xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-200 to-slate-400 sm:text-5xl">
            Verify Student Credentials
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            Enter a unique Certificate ID below to instantly verify its authenticity. Access and download official internship credentials issued by our organization.
          </p>
        </div>

        {/* Verification Card */}
        <div className="w-full max-w-xl bg-slate-900/40 border border-slate-850 rounded-3xl p-6 sm:p-8 backdrop-blur-md shadow-2xl">
          <form onSubmit={handlePublicSearch} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Icon name="search" className="absolute left-4 top-4 h-5 w-5 text-slate-500" />
              <input
                type="text"
                placeholder="Enter Certificate ID (e.g. CERT-2026-0001)"
                value={certificateId}
                onChange={(e) => setCertificateId(e.target.value)}
                className="w-full rounded-2xl border border-slate-800 bg-slate-950 px-4 py-3.5 pl-11 text-sm text-white placeholder:text-slate-500 outline-none transition-all focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <button
              type="submit"
              disabled={searchLoading || !certificateId.trim()}
              className="rounded-2xl bg-indigo-600 hover:bg-indigo-700 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/15 transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 disabled:pointer-events-none"
            >
              {searchLoading ? (
                <div className="flex items-center gap-2">
                  <Icon name="spinner" className="h-4.5 w-4.5" />
                  Verifying...
                </div>
              ) : (
                'Verify Authenticity'
              )}
            </button>
          </form>

          {searchError && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-red-500/20 bg-red-500/5 p-4 mt-6 text-sm text-red-400 animate-fadeIn">
              <Icon name="alertCircle" className="h-5 w-5 shrink-0 mt-0.5" />
              <span>{searchError}</span>
            </div>
          )}
        </div>

        {/* Result Area */}
        {verifiedCert && (
          <div className="w-full animate-fadeIn border-t border-slate-900 pt-8">
            <div className="text-center mb-6">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-450 border border-emerald-500/20">
                <Icon name="checkCircle" className="h-4 w-4" />
                Certificate Successfully Verified
              </span>
            </div>
            <CertificatePreview data={verifiedCert} onDownload={handlePdfDownload} />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="relative z-10 max-w-6xl mx-auto w-full px-6 py-8 flex flex-col sm:flex-row items-center justify-between border-t border-slate-900 text-xs text-slate-500 gap-4">
        <div>
          &copy; {new Date().getFullYear()} Certificate Verification System. All rights reserved.
        </div>
        <div className="flex items-center gap-1.5">
          <Icon name="shield" className="h-4 w-4 text-emerald-600" />
          <span>Secured by cryptographic verification layers.</span>
        </div>
      </footer>
    </div>
  );
}
