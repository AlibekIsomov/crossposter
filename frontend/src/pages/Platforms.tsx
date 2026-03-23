import { useState, useEffect } from 'react';
import { Share2, Plus, Trash2, X, Key, Bot } from 'lucide-react';
import { platformsApi } from '../lib/api';

interface Platform {
  id: string;
  name: string;
  type: string;
  createdAt: string;
}

interface CredentialFields {
  botToken: string;
  accessToken: string;
  accountId: string;
}

const PLATFORM_ICONS: Record<string, string> = {
  telegram: '💬',
  discord: '🎮',
  instagram: '📸',
};

const CREDENTIAL_LABELS: Record<string, { label: string; key: keyof CredentialFields; hint: string }[]> = {
  telegram: [
    { label: 'Bot Token', key: 'botToken', hint: 'Get it from @BotFather on Telegram' },
  ],
  discord: [
    { label: 'Bot Token', key: 'botToken', hint: 'Copy from the Discord Developer Portal' },
  ],
  instagram: [
    { label: 'Access Token', key: 'accessToken', hint: 'Facebook Graph API long-lived token' },
    { label: 'Instagram Account ID', key: 'accountId', hint: 'Your IG Business Account ID' },
  ],
};

const buildCredentials = (type: string, fields: CredentialFields): Record<string, string> => {
  if (type === 'telegram') return { botToken: fields.botToken };
  if (type === 'discord') return { botToken: fields.botToken };
  if (type === 'instagram') return { accessToken: fields.accessToken, accountId: fields.accountId };
  return {};
};

const emptyFields = (): CredentialFields => ({
  botToken: '',
  accessToken: '',
  accountId: '',
});

export default function Platforms() {
  const [platforms, setPlatforms] = useState<Platform[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [type, setType] = useState('telegram');
  const [name, setName] = useState('');
  const [fields, setFields] = useState<CredentialFields>(emptyFields());

  const fetchPlatforms = async () => {
    try {
      const response = await platformsApi.getConnected();
      setPlatforms(response.data?.data?.platforms || []);
    } catch (err) {
      console.error('Failed to fetch platforms:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlatforms();
  }, []);

  const handleTypeChange = (newType: string) => {
    setType(newType);
    setFields(emptyFields()); // reset fields when switching platform type
    setError('');
  };

  const handleFieldChange = (key: keyof CredentialFields, value: string) => {
    setFields((prev) => ({ ...prev, [key]: value }));
  };

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    const credentials = buildCredentials(type, fields);

    try {
      await platformsApi.connect({ type, name, credentials });
      setShowModal(false);
      setName('');
      setFields(emptyFields());
      await fetchPlatforms();
    } catch (err: any) {
      console.error('Failed to connect platform:', err);
      setError(err.response?.data?.error || 'Failed to connect. Please review your inputs.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDisconnect = async (id: string) => {
    if (!confirm('Disconnect this platform? Posts targeting it will no longer be published there.')) return;
    try {
      await platformsApi.disconnect(id);
      await fetchPlatforms();
    } catch (err) {
      console.error('Disconnect failed:', err);
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setError('');
    setName('');
    setType('telegram');
    setFields(emptyFields());
  };

  if (loading) {
    return <div className="text-white animate-pulse">Loading platforms...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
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

      {/* Platform Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {platforms.map((platform) => (
          <div key={platform.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 hover:border-slate-700 transition-colors">
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-4">
                <span className="text-3xl bg-slate-800 w-12 h-12 rounded-xl flex items-center justify-center border border-slate-700">
                  {PLATFORM_ICONS[platform.type] ?? '🔌'}
                </span>
                <div>
                  <h3 className="font-semibold text-white text-lg">{platform.name}</h3>
                  <span className="text-xs text-slate-500 uppercase">{platform.type}</span>
                </div>
              </div>

              <button
                onClick={() => handleDisconnect(platform.id)}
                className="p-2 rounded-lg bg-slate-800/50 hover:bg-red-500/10 text-slate-500 hover:text-red-400 transition-colors"
                title="Disconnect"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}

        {/* Add New Tile */}
        <div
          onClick={() => setShowModal(true)}
          className="border border-slate-800 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center text-center hover:border-purple-500/50 cursor-pointer group transition-colors min-h-[140px]"
        >
          <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 group-hover:bg-purple-900/20 group-hover:border-purple-500/30 transition-colors">
            <Share2 size={24} className="text-slate-500 group-hover:text-purple-400 transition-colors" />
          </div>
          <span className="mt-3 font-medium text-slate-400 group-hover:text-slate-200 transition-colors">
            Add Platform
          </span>
        </div>
      </div>

      {/* Connection Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-5 relative shadow-2xl">
            <button onClick={closeModal} className="absolute top-4 right-4 text-slate-400 hover:text-white">
              <X size={20} />
            </button>

            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-600/10 rounded-xl border border-purple-500/20">
                <Bot size={20} className="text-purple-400" />
              </div>
              <h2 className="text-xl font-bold text-white">Connect Platform</h2>
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm p-3 rounded-xl">
                {error}
              </div>
            )}

            <form onSubmit={handleConnect} className="space-y-4">
              {/* Platform Type */}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Platform</label>
                <select
                  value={type}
                  onChange={(e) => handleTypeChange(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-purple-500"
                >
                  <option value="telegram">💬 Telegram</option>
                  <option value="discord">🎮 Discord</option>
                  <option value="instagram">📸 Instagram</option>
                </select>
              </div>

              {/* Display Name */}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Display Name</label>
                <input
                  type="text"
                  value={name}
                  required
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. My Telegram Channel"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
                />
              </div>

              {/* Dynamic Credential Fields */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-medium text-slate-300">
                  <Key size={14} className="text-slate-500" />
                  Credentials
                </div>
                {(CREDENTIAL_LABELS[type] ?? []).map(({ label, key, hint }) => (
                  <div key={key}>
                    <label className="block text-sm text-slate-400 mb-1">{label}</label>
                    <input
                      type="password"
                      value={fields[key]}
                      required
                      onChange={(e) => handleFieldChange(key, e.target.value)}
                      placeholder={hint}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white placeholder-slate-600 focus:outline-none focus:border-purple-500 font-mono text-sm"
                    />
                    <p className="text-xs text-slate-600 mt-1">{hint}</p>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 rounded-xl border border-slate-800 text-slate-400 hover:bg-slate-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-medium rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  {submitting ? 'Connecting…' : 'Connect'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
