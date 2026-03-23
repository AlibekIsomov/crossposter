import { useState, useEffect } from 'react';
import { Share2, Plus, Trash2, X, Key, Bot, MessageCircle, Gamepad2, Instagram } from 'lucide-react';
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
  chatId: string;
}

const PlatformIcon = ({ type, size = 24, className = "" }: { type: string, size?: number, className?: string }) => {
  if (type === 'telegram') return <MessageCircle size={size} className={`text-sky-400 ${className}`} />;
  if (type === 'discord') return <Gamepad2 size={size} className={`text-indigo-400 ${className}`} />;
  if (type === 'instagram') return <Instagram size={size} className={`text-pink-500 ${className}`} />;
  return <Bot size={size} className={`text-slate-400 ${className}`} />;
};

const CREDENTIAL_LABELS: Record<string, { label: string; key: keyof CredentialFields; hint: string }[]> = {
  telegram: [
    { label: 'Bot Token', key: 'botToken', hint: 'From @BotFather on Telegram' },
    { label: 'Default Chat ID (Optional)', key: 'chatId', hint: 'Backup target if no channels selected' },
  ],
  discord: [
    { label: 'Bot Token', key: 'botToken', hint: 'From the Discord Developer Portal' },
    { label: 'Default Channel ID (Optional)', key: 'chatId', hint: 'Backup target if no channels selected' },
  ],
  instagram: [
    { label: 'Access Token', key: 'accessToken', hint: 'Facebook Graph API long-lived token' },
    { label: 'Instagram Account ID', key: 'accountId', hint: 'Your IG Business Account ID' },
  ],
};

const buildCredentials = (type: string, fields: CredentialFields): Record<string, string> => {
  const trim = (s: string) => s.trim();
  if (type === 'telegram') return { botToken: trim(fields.botToken), ...(fields.chatId ? { chatId: trim(fields.chatId) } : {}) };
  if (type === 'discord') return { botToken: trim(fields.botToken), ...(fields.chatId ? { chatId: trim(fields.chatId) } : {}) };
  if (type === 'instagram') return { accessToken: trim(fields.accessToken), accountId: trim(fields.accountId) };
  return {};
};

const emptyFields = (): CredentialFields => ({
  botToken: '',
  accessToken: '',
  accountId: '',
  chatId: '',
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
    setFields(emptyFields());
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
    return (
      <div className="flex justify-center items-center py-20">
        <Bot className="animate-bounce text-purple-500" size={48} />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in relative">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-white/10 pb-6">
        <div>
          <h1 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-500 tracking-tight">
            Platforms
          </h1>
          <p className="text-slate-400 mt-2 text-lg">Manage integrations and secure credentials.</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="group flex items-center gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold rounded-2xl px-6 py-3 shadow-[0_0_30px_-5px_rgba(168,85,247,0.5)] transition-all duration-300 hover:scale-[1.03] hover:shadow-[0_0_40px_-5px_rgba(168,85,247,0.7)]"
        >
          <Plus size={20} className="transition-transform group-hover:rotate-180 duration-500" />
          Add Platform
        </button>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {platforms.map((platform) => (
          <div key={platform.id} className="group relative overflow-hidden bg-slate-900/50 backdrop-blur-xl border border-white/10 rounded-3xl p-6 transition-all duration-500 hover:border-purple-500/50 hover:shadow-[0_10px_40px_-10px_rgba(168,85,247,0.3)] hover:-translate-y-2">
            <div className="absolute -right-8 -bottom-8 opacity-[0.03] group-hover:opacity-10 transition-opacity duration-500 transform group-hover:scale-110">
              <PlatformIcon type={platform.type} size={150} />
            </div>
            
            <div className="flex justify-between items-start relative z-10">
              <div className="flex items-center gap-4">
                <div className="bg-gradient-to-br from-slate-800 to-slate-900 w-16 h-16 rounded-2xl flex items-center justify-center border border-white/5 shadow-inner group-hover:border-purple-500/30 transition-colors duration-300">
                  <PlatformIcon type={platform.type} size={32} />
                </div>
                <div>
                  <h3 className="font-bold text-white text-xl tracking-tight">{platform.name}</h3>
                  <span className="text-xs text-slate-400 uppercase tracking-widest font-semibold">{platform.type}</span>
                </div>
              </div>

              <button
                onClick={() => handleDisconnect(platform.id)}
                className="p-2.5 rounded-xl bg-slate-800/80 hover:bg-red-500 hover:text-white border border-transparent hover:border-red-400/50 hover:shadow-[0_0_15px_rgba(239,68,68,0.5)] text-slate-500 transition-all duration-300 transform"
                title="Disconnect"
              >
                <Trash2 size={18} />
              </button>
            </div>
          </div>
        ))}

        {/* Add New Tile */}
        <div
          onClick={() => setShowModal(true)}
          className="group cursor-pointer bg-slate-800/20 backdrop-blur-md border border-white/10 border-dashed rounded-3xl p-6 flex flex-col items-center justify-center text-center transition-all duration-300 hover:border-purple-500/60 hover:bg-purple-500/5 hover:scale-[1.02] min-h-[160px]"
        >
          <div className="p-4 bg-slate-900/50 rounded-2xl border border-white/5 group-hover:bg-purple-600/20 group-hover:border-purple-500/50 transition-all duration-500 group-hover:shadow-[0_0_20px_rgba(168,85,247,0.4)]">
            <Plus size={32} className="text-slate-500 group-hover:text-purple-300 transition-colors" />
          </div>
          <span className="mt-4 font-bold text-slate-400 group-hover:text-purple-200 transition-colors tracking-wide">
            Integrate New
          </span>
        </div>
      </div>

      {/* Connection Modal Overlay */}
      {showModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-gradient-to-b from-slate-900 to-slate-950 border border-white/10 rounded-3xl max-w-md w-full p-8 shadow-[0_0_50px_rgba(0,0,0,0.8)] relative animate-in slide-in-from-bottom-4 duration-300">
            <button 
              onClick={closeModal} 
              className="absolute top-6 right-6 p-2 bg-white/5 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X size={20} />
            </button>

            <div className="flex items-center gap-4 mb-6">
              <div className="p-3 bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-2xl border border-purple-500/30">
                <PlatformIcon type={type} size={28} />
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-white drop-shadow-sm">Connect Platform</h2>
            </div>

            {error && (
              <div className="bg-red-500/10 border-l-4 border-red-500 text-red-400 text-sm p-4 rounded-r-xl mb-6 flex items-start gap-3">
                <AlertCircle size={18} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleConnect} className="space-y-6">
              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-bold text-slate-300 mb-2 tracking-wide uppercase">Platform Service</label>
                  <select
                    value={type}
                    onChange={(e) => handleTypeChange(e.target.value)}
                    className="w-full bg-slate-800/80 border border-white/10 rounded-2xl p-3.5 text-white font-medium focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all shadow-inner hover:bg-slate-800"
                  >
                    <option value="telegram">Telegram</option>
                    <option value="discord">Discord</option>
                    <option value="instagram">Instagram</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-300 mb-2 tracking-wide uppercase">Display Alias</label>
                  <input
                    type="text"
                    value={name}
                    required
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. My Primary Channel"
                    className="w-full bg-slate-800/80 border border-white/10 rounded-2xl p-3.5 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all shadow-inner hover:bg-slate-800"
                  />
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t border-white/10">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-300 tracking-wide uppercase">
                  <Key size={16} className="text-purple-400" />
                  Authentication Keys
                </div>
                {(CREDENTIAL_LABELS[type] ?? []).map(({ label, key, hint }) => (
                  <div key={key} className="group">
                    <label className="block text-sm font-semibold text-slate-400 mb-1.5">{label}</label>
                    <input
                      type={key.toLowerCase().includes('token') ? 'password' : 'text'}
                      value={fields[key]}
                      required={!label.includes('Optional')}
                      onChange={(e) => handleFieldChange(key, e.target.value)}
                      placeholder={hint}
                      className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-slate-300 placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent font-mono text-sm transition-all shadow-inner group-hover:border-white/20"
                    />
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-3 pt-6">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-6 py-3 rounded-xl font-bold text-slate-400 hover:bg-white/5 hover:text-white transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-8 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40"
                >
                  {submitting ? 'Verifying...' : 'Establish Connection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
