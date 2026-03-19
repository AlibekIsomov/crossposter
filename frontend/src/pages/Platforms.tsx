import { useState, useEffect } from 'react';
import { Share2, Plus, RefreshCw, Trash2, X } from 'lucide-react';
import { platformsApi } from '../lib/api';

export default function Platforms() {
  const [platforms, setPlatforms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Form State
  const [type, setType] = useState('telegram');
  const [name, setName] = useState('');
  const [credentials, setCredentials] = useState('');

  const fetchPlatforms = async () => {
    try {
      const response = await platformsApi.getConnected();
      setPlatforms(response.data?.data?.platforms || []);
    } catch (error) {
      console.error('Failed to fetch platforms', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlatforms();
  }, []);

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    let credsObj = {};
    try {
      credsObj = credentials ? JSON.parse(credentials) : {};
    } catch {
      setError('Invalid Credentials layout. Must be a valid JSON object.');
      setSubmitting(false);
      return;
    }

    try {
      await platformsApi.connect({ type, name, credentials: credsObj });
      setShowModal(false);
      setName('');
      setCredentials('');
      fetchPlatforms(); // Refresh list
    } catch (err: any) {
      console.error('Failed to connect platform', err);
      setError(err.response?.data?.error || 'Failed to connect. Please review inputs.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDisconnect = async (id: string) => {
    if (!confirm('Are you sure you want to disconnect this platform?')) return;
    try {
      await platformsApi.disconnect(id);
      fetchPlatforms();
    } catch (error) {
      console.error('Disconnect failed', error);
    }
  };

  const getIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case 'telegram': return '💬';
      case 'discord': return '🎮';
      case 'instagram': return '📸';
      default: return '🔌';
    }
  };

  if (loading) return <div className="text-white">Loading platforms...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-white">Platforms</h1>
          <p className="text-slate-400 mt-1">Manage connected services where you crosspost.</p>
        </div>
        <button 
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-medium rounded-xl px-4 py-2.5 shadow-lg shadow-purple-500/20 transition-all"
        >
          <Plus size={18} />
          Add Platform
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {platforms.map((platform) => (
          <div key={platform.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 hover:border-slate-700 transition-colors">
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-4">
                <span className="text-3xl bg-slate-800 w-12 h-12 rounded-xl flex items-center justify-center border border-slate-700">
                  {getIcon(platform.type)}
                </span>
                <div>
                  <h3 className="font-semibold text-white text-lg">{platform.name}</h3>
                  <div className="flex flex-col mt-1">
                    <span className="text-xs text-slate-500 uppercase">{platform.type}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button 
                  onClick={() => handleDisconnect(platform.id)}
                  className="p-2 rounded-lg bg-slate-800/50 hover:bg-red-500/10 text-slate-500 hover:text-red-400 transition-colors tooltip" 
                  title="Disconnect"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          </div>
        ))}

        {/* Add New Platform Card trigger */}
        <div 
          onClick={() => setShowModal(true)}
          className="border border-slate-800 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center text-center hover:border-purple-500/50 cursor-pointer group transition-colors min-h-[140px]"
        >
          <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 group-hover:bg-purple-900/20 group-hover:border-purple-500/30 transition-colors">
            <Share2 size={24} className="text-slate-500 group-hover:text-purple-400 transition-colors" />
          </div>
          <span className="mt-3 font-medium text-slate-400 group-hover:text-slate-200 transition-colors">Add Platform</span>
        </div>
      </div>

      {/* Connection Modal layout */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 relative shadow-2xl">
            <button onClick={() => setShowModal(false)} className="absolute top-4 right-4 text-slate-400 hover:text-white">
              <X size={20} />
            </button>
            <h2 className="text-xl font-bold text-white">Connect Platform</h2>

            {error && <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm p-3 rounded-xl text-center">{error}</div>}

            <form onSubmit={handleConnect} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Type</label>
                <select 
                  value={type} 
                  onChange={(e) => setType(e.target.value)} 
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2 text-white focus:outline-none focus:border-purple-500"
                >
                  <option value="telegram">Telegram</option>
                  <option value="discord">Discord</option>
                  <option value="instagram">Instagram</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Name / Label</label>
                <input 
                  type="text" 
                  value={name} 
                  required
                  onChange={(e) => setName(e.target.value)} 
                  placeholder="My Platform Label" 
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2 text-white focus:outline-none focus:border-purple-500" 
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Credentials (JSON)</label>
                <textarea 
                  rows={4} 
                  value={credentials} 
                  required
                  onChange={(e) => setCredentials(e.target.value)} 
                  placeholder='{\n  "botToken": "...",\n  "chatId": "..."\n}' 
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2 text-white font-mono text-sm focus:outline-none focus:border-purple-500" 
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded-xl border border-slate-800 text-slate-400 hover:bg-slate-800">Cancel</button>
                <button type="submit" disabled={submitting} className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-medium rounded-xl">
                  {submitting ? 'Connecting...' : 'Connect'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
