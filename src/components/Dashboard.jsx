import React, { useState, useEffect, useMemo } from 'react';
import Icon from './Icon';
import CertificatePreview from './CertificatePreview';

export default function Dashboard({ apiBase, token, currentUser, onLogout }) {
  const [activeTab, setActiveTab] = useState('certificates');
  
  // Certificates State
  const [certs, setCerts] = useState([]);
  const [certsSearch, setCertsSearch] = useState('');
  const [certsLoading, setCertsLoading] = useState(false);
  const [certsError, setCertsError] = useState('');
  const [selectedCert, setSelectedCert] = useState(null);

  // Single Cert Form State
  const [newCert, setNewCert] = useState({
    certificateId: '',
    studentName: '',
    internshipDomain: '',
    startDate: '',
    endDate: '',
  });
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  // Bulk Excel Import State
  const [excelFile, setExcelFile] = useState(null);
  const [importLoading, setImportLoading] = useState(false);
  const [importError, setImportError] = useState('');
  const [importDetails, setImportDetails] = useState([]);
  const [importSuccess, setImportSuccess] = useState('');

  // User Management State (Admin Only)
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState('');
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    password: '',
    role: 'user',
  });
  const [userFormLoading, setUserFormLoading] = useState(false);
  const [userFormError, setUserFormError] = useState('');

  // Headers helper
  const authHeaders = useMemo(() => ({
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
  }), [token]);

  // Load Certificates
  const fetchCertificates = async (query = '') => {
    setCertsLoading(true);
    setCertsError('');
    try {
      const res = await fetch(`${apiBase}/api/admin/certificates?q=${encodeURIComponent(query)}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Failed to fetch certificates');
      setCerts(json.items || []);
    } catch (err) {
      setCertsError(err.message || 'Error loading certificates');
    } finally {
      setCertsLoading(false);
    }
  };

  // Load Users (Admin Only)
  const fetchUsers = async () => {
    if (currentUser.role !== 'admin') return;
    setUsersLoading(true);
    setUsersError('');
    try {
      const res = await fetch(`${apiBase}/api/admin/users`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Failed to fetch users');
      setUsers(json.users || []);
    } catch (err) {
      setUsersError(err.message || 'Error loading users');
    } finally {
      setUsersLoading(false);
    }
  };

  // Initial Fetches
  useEffect(() => {
    fetchCertificates();
    if (currentUser.role === 'admin') {
      fetchUsers();
    }
  }, [token]);

  // Handle Search Input change
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchCertificates(certsSearch);
  };

  // Delete Certificate
  const handleDeleteCert = async (id) => {
    if (!window.confirm('Are you sure you want to delete this certificate? This action is permanent.')) return;
    try {
      const res = await fetch(`${apiBase}/api/admin/certificates/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Failed to delete certificate');
      
      // Update list
      setCerts(certs.filter(c => c._id !== id));
      if (selectedCert && selectedCert._id === id) {
        setSelectedCert(null);
      }
    } catch (err) {
      alert(err.message || 'Error deleting certificate');
    }
  };

  // Create Single Certificate
  const handleSingleCertSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');
    setFormLoading(true);

    try {
      const res = await fetch(`${apiBase}/api/admin/certificates`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(newCert),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Failed to add certificate');

      setFormSuccess(`Certificate ${json.certificateId} for ${json.studentName} generated successfully!`);
      setNewCert({
        certificateId: '',
        studentName: '',
        internshipDomain: '',
        startDate: '',
        endDate: '',
      });
      fetchCertificates(); // Refresh certs list
    } catch (err) {
      setFormError(err.message || 'Error generating certificate');
    } finally {
      setFormLoading(false);
    }
  };

  // Import Excel File
  const handleExcelImport = async (e) => {
    e.preventDefault();
    if (!excelFile) {
      setImportError('Please select an Excel file first.');
      return;
    }

    setImportLoading(true);
    setImportError('');
    setImportDetails([]);
    setImportSuccess('');

    const formData = new FormData();
    formData.append('file', excelFile);

    try {
      const res = await fetch(`${apiBase}/api/admin/certificates/import-excel`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData,
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 422 && json.details) {
          setImportDetails(json.details);
          throw new Error('Excel validation failed. Please check the row errors below.');
        }
        if (json.duplicates) {
          setImportDetails(json.duplicates.map(id => ({ row: 'Database Check', error: `Duplicate ID already exists in DB: ${id}` })));
          throw new Error(json.error || 'Duplicate certificates detected');
        }
        throw new Error(json.error || 'Failed to import certificates');
      }

      setImportSuccess(`Successfully imported ${json.inserted} certificates!`);
      setExcelFile(null);
      // Clear file input
      document.getElementById('excel-file-input').value = '';
      fetchCertificates();
    } catch (err) {
      setImportError(err.message || 'Error importing Excel sheet');
    } finally {
      setImportLoading(false);
    }
  };

  // Add User (Admin Only)
  const handleAddUserSubmit = async (e) => {
    e.preventDefault();
    setUserFormError('');
    setUserFormLoading(true);

    try {
      const res = await fetch(`${apiBase}/api/admin/users`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(newUser),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Failed to add user account');

      setUsers([json, ...users]);
      setShowAddUserModal(false);
      setNewUser({ name: '', email: '', password: '', role: 'user' });
    } catch (err) {
      setUserFormError(err.message || 'Error creating user');
    } finally {
      setUserFormLoading(false);
    }
  };

  // Delete User (Admin Only)
  const handleDeleteUser = async (id) => {
    if (id === currentUser.id) {
      alert('You cannot delete your own logged-in admin account.');
      return;
    }
    if (!window.confirm('Are you sure you want to delete this staff user?')) return;

    try {
      const res = await fetch(`${apiBase}/api/admin/users/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Failed to delete user');

      setUsers(users.filter(u => u._id !== id));
    } catch (err) {
      alert(err.message || 'Error deleting user');
    }
  };

  // Toggle user active status (Admin Only)
  const handleToggleUserStatus = async (user) => {
    if (user._id === currentUser.id) {
      alert('You cannot disable your own logged-in admin account.');
      return;
    }
    try {
      const res = await fetch(`${apiBase}/api/admin/users/${user._id}`, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({ isActive: !user.isActive }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Failed to update user status');

      setUsers(users.map(u => u._id === user._id ? { ...u, isActive: json.isActive } : u));
    } catch (err) {
      alert(err.message || 'Error updating user status');
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-900 text-slate-100 font-sans">
      {/* Sidebar Navigation */}
      <aside className="w-64 border-r border-slate-800 bg-slate-950 p-6 flex flex-col justify-between shrink-0">
        <div>
          {/* Logo Brand */}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-500 to-violet-500 text-white">
              <Icon name="award" className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-bold tracking-tight text-white leading-none">CVS Admin</h1>
              <span className="text-3xs font-semibold tracking-wider text-slate-500 uppercase">Management Portal</span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="mt-8 space-y-1">
            <button
              onClick={() => { setActiveTab('certificates'); setSelectedCert(null); }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold tracking-wide transition-all ${
                activeTab === 'certificates' 
                  ? 'bg-indigo-600/10 border border-indigo-500/20 text-indigo-400' 
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`}
            >
              <Icon name="award" className="h-5 w-5" />
              Certificates List
            </button>

            <button
              onClick={() => setActiveTab('add-single')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold tracking-wide transition-all ${
                activeTab === 'add-single' 
                  ? 'bg-indigo-600/10 border border-indigo-500/20 text-indigo-400' 
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`}
            >
              <Icon name="plus" className="h-5 w-5" />
              Generate Certificate
            </button>

            <button
              onClick={() => setActiveTab('bulk-import')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold tracking-wide transition-all ${
                activeTab === 'bulk-import' 
                  ? 'bg-indigo-600/10 border border-indigo-500/20 text-indigo-400' 
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`}
            >
              <Icon name="upload" className="h-5 w-5" />
              Bulk Import Excel
            </button>

            {currentUser.role === 'admin' && (
              <button
                onClick={() => setActiveTab('user-management')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold tracking-wide transition-all ${
                  activeTab === 'user-management' 
                    ? 'bg-indigo-600/10 border border-indigo-500/20 text-indigo-400' 
                    : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                }`}
              >
                <Icon name="users" className="h-5 w-5" />
                Staff Management
              </button>
            )}
          </nav>
        </div>

        {/* User Info & Logout Footer */}
        <div className="border-t border-slate-800 pt-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="h-9 w-9 rounded-full bg-slate-800 flex items-center justify-center text-sm font-bold text-white border border-slate-700 uppercase">
              {currentUser.name.slice(0, 2)}
            </div>
            <div className="overflow-hidden">
              <div className="text-sm font-semibold text-white truncate">{currentUser.name}</div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className={`inline-block text-3xs font-extrabold px-1.5 py-0.25 rounded-md uppercase tracking-wider ${
                  currentUser.role === 'admin' ? 'bg-indigo-500/10 text-indigo-400' : 'bg-amber-500/10 text-amber-400'
                }`}>
                  {currentUser.role}
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-900 hover:bg-red-950/25 hover:text-red-400 border border-slate-850 px-4 py-3 text-sm font-semibold text-slate-400 transition-all hover:scale-[1.01]"
          >
            <Icon name="logout" className="h-4.5 w-4.5" />
            Log Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-8 overflow-y-auto">
        
        {/* TAB: Certificates List */}
        {activeTab === 'certificates' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-white">Certificates Database</h2>
                <p className="text-sm text-slate-400 mt-1">Search, preview, and delete verified student certificates.</p>
              </div>
            </div>

            {/* Search Bar Form */}
            <form onSubmit={handleSearchSubmit} className="flex gap-2.5 max-w-lg">
              <div className="relative flex-1">
                <Icon name="search" className="absolute left-3.5 top-3.5 h-4.5 w-4.5 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search by ID, student name, or domain..."
                  value={certsSearch}
                  onChange={(e) => setCertsSearch(e.target.value)}
                  className="w-full rounded-xl border border-slate-850 bg-slate-950/50 pl-10 pr-4 py-3 text-sm text-white placeholder:text-slate-500 outline-none transition-all focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <button
                type="submit"
                disabled={certsLoading}
                className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 active:scale-[0.98] transition-all disabled:opacity-50"
              >
                {certsLoading ? 'Searching...' : 'Search'}
              </button>
            </form>

            {/* Main Certificates Viewport */}
            {selectedCert ? (
              <div className="bg-slate-950/40 rounded-2xl border border-slate-850 p-6 space-y-6">
                <div className="flex items-center justify-between border-b border-slate-850 pb-4">
                  <button
                    onClick={() => setSelectedCert(null)}
                    className="flex items-center gap-1.5 text-sm font-semibold text-slate-400 hover:text-slate-200"
                  >
                    <Icon name="arrowLeft" className="h-4.5 w-4.5" />
                    Back to List
                  </button>
                  <button
                    onClick={() => handleDeleteCert(selectedCert._id)}
                    className="flex items-center gap-1.5 text-sm font-semibold text-red-500 hover:text-red-400"
                  >
                    <Icon name="trash" className="h-4.5 w-4.5" />
                    Delete Certificate
                  </button>
                </div>
                {/* Beautiful Certificate Render */}
                <CertificatePreview 
                  data={selectedCert} 
                  onDownload={() => window.open(`${apiBase}/api/certificates/download/${encodeURIComponent(selectedCert.certificateId)}.pdf`, '_blank')} 
                />
              </div>
            ) : (
              <div className="bg-slate-950/40 rounded-2xl border border-slate-850 overflow-hidden">
                {certsLoading ? (
                  <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-3">
                    <Icon name="spinner" className="h-8 w-8 text-indigo-500" />
                    <span>Loading certificate records...</span>
                  </div>
                ) : certsError ? (
                  <div className="flex items-center gap-2.5 rounded-xl border border-red-500/20 bg-red-500/10 m-6 p-4 text-sm text-red-400">
                    <Icon name="alertCircle" className="h-5 w-5 shrink-0" />
                    <span>{certsError}</span>
                  </div>
                ) : certs.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-2">
                    <Icon name="award" className="h-10 w-10 text-slate-700" />
                    <span className="font-semibold text-slate-300">No certificates found</span>
                    <span className="text-xs text-slate-500">Add a new certificate or upload an Excel sheet to get started.</span>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-850 bg-slate-950/70 text-slate-400 text-3xs font-semibold uppercase tracking-wider">
                          <th className="px-6 py-4">Certificate ID</th>
                          <th className="px-6 py-4">Student Name</th>
                          <th className="px-6 py-4">Domain</th>
                          <th className="px-6 py-4">Start Date</th>
                          <th className="px-6 py-4">End Date</th>
                          <th className="px-6 py-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-850/50">
                        {certs.map((c) => (
                          <tr key={c._id} className="hover:bg-slate-900/30 transition-colors text-sm text-slate-300">
                            <td className="px-6 py-4 font-mono font-semibold text-white">{c.certificateId}</td>
                            <td className="px-6 py-4 font-medium text-slate-200">{c.studentName}</td>
                            <td className="px-6 py-4 text-slate-400">{c.internshipDomain}</td>
                            <td className="px-6 py-4 text-slate-400">{new Date(c.startDate).toLocaleDateString()}</td>
                            <td className="px-6 py-4 text-slate-400">{new Date(c.endDate).toLocaleDateString()}</td>
                            <td className="px-6 py-4 text-right">
                              <div className="flex items-center justify-end gap-3">
                                <button
                                  onClick={() => setSelectedCert(c)}
                                  className="flex items-center gap-1 text-xs font-semibold text-indigo-400 hover:text-indigo-300"
                                >
                                  <Icon name="eye" className="h-4.5 w-4.5" />
                                  Preview
                                </button>
                                <button
                                  onClick={() => handleDeleteCert(c._id)}
                                  className="text-red-500 hover:text-red-400 transition-colors"
                                  title="Delete Record"
                                >
                                  <Icon name="trash" className="h-4.5 w-4.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB: Generate Certificate (Single creation) */}
        {activeTab === 'add-single' && (
          <div className="max-w-2xl space-y-6">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-white">Generate Internship Certificate</h2>
              <p className="text-sm text-slate-400 mt-1">Manually generate a secure certificate for a student.</p>
            </div>

            <div className="bg-slate-950/40 rounded-2xl border border-slate-850 p-6">
              {formError && (
                <div className="flex items-start gap-2.5 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400 mb-6">
                  <Icon name="alertCircle" className="h-5 w-5 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              {formSuccess && (
                <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-400 mb-6">
                  <Icon name="checkCircle" className="h-5 w-5 shrink-0 mt-0.5" />
                  <span>{formSuccess}</span>
                </div>
              )}

              <form onSubmit={handleSingleCertSubmit} className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* ID */}
                  <div>
                    <label className="block text-xs font-semibold tracking-wider text-slate-400 uppercase">Certificate ID</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. CERT-2026-0001"
                      value={newCert.certificateId}
                      onChange={(e) => setNewCert({ ...newCert, certificateId: e.target.value })}
                      className="w-full mt-1.5 rounded-xl border border-slate-850 bg-slate-900 px-4 py-3 text-sm text-white outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>

                  {/* Student Name */}
                  <div>
                    <label className="block text-xs font-semibold tracking-wider text-slate-400 uppercase">Student Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Alice Johnson"
                      value={newCert.studentName}
                      onChange={(e) => setNewCert({ ...newCert, studentName: e.target.value })}
                      className="w-full mt-1.5 rounded-xl border border-slate-850 bg-slate-900 px-4 py-3 text-sm text-white outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>

                  {/* Domain */}
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold tracking-wider text-slate-400 uppercase">Internship Domain</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Full Stack Web Development"
                      value={newCert.internshipDomain}
                      onChange={(e) => setNewCert({ ...newCert, internshipDomain: e.target.value })}
                      className="w-full mt-1.5 rounded-xl border border-slate-850 bg-slate-900 px-4 py-3 text-sm text-white outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>

                  {/* Start Date */}
                  <div>
                    <label className="block text-xs font-semibold tracking-wider text-slate-400 uppercase">Start Date</label>
                    <input
                      type="date"
                      required
                      value={newCert.startDate}
                      onChange={(e) => setNewCert({ ...newCert, startDate: e.target.value })}
                      className="w-full mt-1.5 rounded-xl border border-slate-850 bg-slate-900 px-4 py-3 text-sm text-white outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>

                  {/* End Date */}
                  <div>
                    <label className="block text-xs font-semibold tracking-wider text-slate-400 uppercase">End Date</label>
                    <input
                      type="date"
                      required
                      value={newCert.endDate}
                      onChange={(e) => setNewCert({ ...newCert, endDate: e.target.value })}
                      className="w-full mt-1.5 rounded-xl border border-slate-850 bg-slate-900 px-4 py-3 text-sm text-white outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={formLoading}
                  className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/10 hover:shadow-indigo-500/20 active:scale-[0.98] transition-all disabled:opacity-50"
                >
                  {formLoading ? (
                    <>
                      <Icon name="spinner" className="h-5 w-5" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Icon name="plus" className="h-5 w-5" />
                      Generate and Save
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* TAB: Bulk Import Excel */}
        {activeTab === 'bulk-import' && (
          <div className="max-w-3xl space-y-6">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-white">Bulk Import Student Certificates</h2>
              <p className="text-sm text-slate-400 mt-1">Upload an Excel spreadsheet (`.xlsx`, `.xls`) with columns: Certificate ID, Student Name, Internship Domain, Start Date, End Date.</p>
            </div>

            <div className="bg-slate-950/40 rounded-2xl border border-slate-850 p-6 space-y-6">
              {importError && (
                <div className="flex flex-col gap-2 rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-400 animate-fadeIn">
                  <div className="flex items-center gap-2">
                    <Icon name="alertCircle" className="h-5 w-5 shrink-0" />
                    <span className="font-semibold">{importError}</span>
                  </div>
                  {importDetails.length > 0 && (
                    <div className="mt-2 border-t border-red-500/10 pt-2 space-y-1.5 max-h-48 overflow-y-auto font-mono text-2xs">
                      {importDetails.map((det, i) => (
                        <div key={i} className="flex gap-2">
                          <span className="text-red-500 font-bold">Row {det.row}:</span>
                          <span>{det.error}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {importSuccess && (
                <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-400">
                  <Icon name="checkCircle" className="h-5 w-5 shrink-0 mt-0.5" />
                  <span>{importSuccess}</span>
                </div>
              )}

              <form onSubmit={handleExcelImport} className="space-y-6">
                {/* Drag and Drop Box */}
                <div className="relative border-2 border-dashed border-slate-800 hover:border-slate-700 bg-slate-900/30 hover:bg-slate-900/50 rounded-2xl p-8 transition-colors flex flex-col items-center justify-center text-center cursor-pointer">
                  <input
                    id="excel-file-input"
                    type="file"
                    accept=".xlsx, .xls"
                    onChange={(e) => setExcelFile(e.target.files[0] || null)}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <div className="h-12 w-12 rounded-xl bg-slate-800/80 flex items-center justify-center text-indigo-400 mb-4 border border-slate-750">
                    <Icon name="upload" className="h-6 w-6" />
                  </div>
                  {excelFile ? (
                    <div>
                      <span className="text-sm font-semibold text-white block">{excelFile.name}</span>
                      <span className="text-xs text-slate-500 mt-1 block">{(excelFile.size / 1024).toFixed(1)} KB — Click or drag to replace</span>
                    </div>
                  ) : (
                    <div>
                      <span className="text-sm font-semibold text-slate-200 block">Choose Excel Spreadsheet</span>
                      <span className="text-xs text-slate-500 mt-1 block">Drag and drop file here, or browse local files</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between text-2xs text-slate-500">
                  <span>Excel column header variations: "Certificate ID", "Student Name", "Internship Domain", "Start Date", "End Date" (or camelCase)</span>
                  {excelFile && (
                    <button
                      type="button"
                      onClick={() => { setExcelFile(null); document.getElementById('excel-file-input').value = ''; }}
                      className="text-red-400 hover:text-red-300 font-semibold"
                    >
                      Clear Selection
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={importLoading || !excelFile}
                  className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-6 py-3.5 text-sm font-semibold text-white shadow-lg transition-all active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none"
                >
                  {importLoading ? (
                    <>
                      <Icon name="spinner" className="h-5 w-5" />
                      Parsing & Importing File...
                    </>
                  ) : (
                    <>
                      <Icon name="upload" className="h-5 w-5" />
                      Import Certificate Records
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* TAB: User Management (Admin Only) */}
        {activeTab === 'user-management' && currentUser.role === 'admin' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-white">Staff Account Management</h2>
                <p className="text-sm text-slate-400 mt-1">Manage admin and staff member logins for this portal.</p>
              </div>
              <button
                onClick={() => { setUserFormError(''); setShowAddUserModal(true); }}
                className="flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-5 py-3 text-sm font-semibold text-white active:scale-[0.98] transition-all"
              >
                <Icon name="plus" className="h-4.5 w-4.5" />
                Add Staff Member
              </button>
            </div>

            {/* Users list database grid */}
            <div className="bg-slate-950/40 rounded-2xl border border-slate-850 overflow-hidden">
              {usersLoading ? (
                <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-3">
                  <Icon name="spinner" className="h-8 w-8 text-indigo-500" />
                  <span>Loading user profiles...</span>
                </div>
              ) : usersError ? (
                <div className="flex items-center gap-2.5 rounded-xl border border-red-500/20 bg-red-500/10 m-6 p-4 text-sm text-red-400">
                  <Icon name="alertCircle" className="h-5 w-5 shrink-0" />
                  <span>{usersError}</span>
                </div>
              ) : users.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-slate-450">
                  <span>No users configured.</span>
                </div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-850 bg-slate-950/70 text-slate-400 text-3xs font-semibold uppercase tracking-wider">
                      <th className="px-6 py-4">Name</th>
                      <th className="px-6 py-4">Email</th>
                      <th className="px-6 py-4">Role</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4">Created Date</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-850/50">
                    {users.map((u) => (
                      <tr key={u._id} className="hover:bg-slate-900/30 transition-colors text-sm text-slate-350">
                        <td className="px-6 py-4 font-semibold text-white">{u.name} {u._id === currentUser.id && <span className="text-2xs text-slate-500">(You)</span>}</td>
                        <td className="px-6 py-4 font-mono text-slate-400">{u.email}</td>
                        <td className="px-6 py-4">
                          <span className={`inline-block text-3xs font-extrabold px-2 py-0.5 rounded-md uppercase tracking-wider ${
                            u.role === 'admin' ? 'bg-indigo-500/10 text-indigo-400' : 'bg-slate-800 text-slate-300'
                          }`}>
                            {u.role}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <button
                            onClick={() => handleToggleUserStatus(u)}
                            disabled={u._id === currentUser.id}
                            className={`inline-flex items-center gap-1.5 px-2 py-0.75 rounded-md text-3xs font-bold transition-all ${
                              u._id === currentUser.id ? 'opacity-50 cursor-not-allowed' : ''
                            } ${
                              u.isActive ? 'bg-emerald-500/10 text-emerald-450 hover:bg-emerald-500/20' : 'bg-red-500/10 text-red-400 hover:bg-red-500/20'
                            }`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${u.isActive ? 'bg-emerald-400' : 'bg-red-400'}`}></span>
                            {u.isActive ? 'Active' : 'Suspended'}
                          </button>
                        </td>
                        <td className="px-6 py-4 text-slate-450">{new Date(u.createdAt).toLocaleDateString()}</td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => handleDeleteUser(u._id)}
                            disabled={u._id === currentUser.id}
                            className="text-red-500 hover:text-red-400 disabled:opacity-30 disabled:hover:text-red-500 transition-colors"
                            title="Delete User"
                          >
                            <Icon name="trash" className="h-4.5 w-4.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Modal Dialog: Add User Form */}
            {showAddUserModal && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 px-4 backdrop-blur-sm animate-fadeIn">
                <div className="w-full max-w-md rounded-2xl border border-slate-850 bg-slate-900 p-6 shadow-2xl space-y-5 animate-scaleUp">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <h3 className="text-lg font-bold text-white">Create Staff Member</h3>
                    <button
                      onClick={() => setShowAddUserModal(false)}
                      className="text-slate-400 hover:text-slate-200"
                    >
                      <Icon name="x" className="h-5 w-5" />
                    </button>
                  </div>

                  {userFormError && (
                    <div className="flex items-start gap-2.5 rounded-xl border border-red-500/20 bg-red-500/10 p-3.5 text-sm text-red-400">
                      <Icon name="alertCircle" className="h-5 w-5 shrink-0 mt-0.5" />
                      <span>{userFormError}</span>
                    </div>
                  )}

                  <form onSubmit={handleAddUserSubmit} className="space-y-4">
                    {/* Name */}
                    <div>
                      <label className="block text-xs font-semibold tracking-wider text-slate-400 uppercase">Full Name</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Robert Miller"
                        value={newUser.name}
                        onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                        className="w-full mt-1.5 rounded-xl border border-slate-800 bg-slate-950 px-4 py-2.5 text-sm text-white outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>

                    {/* Email */}
                    <div>
                      <label className="block text-xs font-semibold tracking-wider text-slate-400 uppercase">Email Address</label>
                      <input
                        type="email"
                        required
                        placeholder="robert@college.edu"
                        value={newUser.email}
                        onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                        className="w-full mt-1.5 rounded-xl border border-slate-800 bg-slate-950 px-4 py-2.5 text-sm text-white outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>

                    {/* Password */}
                    <div>
                      <label className="block text-xs font-semibold tracking-wider text-slate-400 uppercase">Temporary Password</label>
                      <input
                        type="password"
                        required
                        placeholder="••••••••"
                        value={newUser.password}
                        onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                        className="w-full mt-1.5 rounded-xl border border-slate-800 bg-slate-950 px-4 py-2.5 text-sm text-white outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>

                    {/* Role */}
                    <div>
                      <label className="block text-xs font-semibold tracking-wider text-slate-400 uppercase">System Role</label>
                      <select
                        value={newUser.role}
                        onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                        className="w-full mt-1.5 rounded-xl border border-slate-800 bg-slate-950 px-4 py-2.5 text-sm text-white outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                      >
                        <option value="user">Staff / User (Cannot manage team)</option>
                        <option value="admin">Administrator (Full Access)</option>
                      </select>
                    </div>

                    <div className="flex gap-3 justify-end border-t border-slate-800 pt-4 mt-5">
                      <button
                        type="button"
                        onClick={() => setShowAddUserModal(false)}
                        className="rounded-xl border border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200 px-5 py-2.5 text-sm font-semibold transition-all"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={userFormLoading}
                        className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 text-sm font-semibold shadow-lg transition-all active:scale-[0.98]"
                      >
                        {userFormLoading ? 'Adding...' : 'Create Account'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

      </main>
    </div>
  );
}
