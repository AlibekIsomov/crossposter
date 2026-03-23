import React, { useState, useEffect } from 'react';
import { FilePlus, Image, ChevronDown, ChevronUp, Loader2, MessageCircle, Gamepad2, Instagram, Share2, Type, Paperclip } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { postsApi, platformsApi } from '../lib/api';

interface Platform {
  id: string;
  name: string;
  type: string;
}

interface Target {
  id: string;
  name: string;
  type: string;
}

interface SelectedTarget {
  platformId: string;
  targetId?: string;
}

const SUPPORTS_TARGETS = new Set(['telegram', 'discord']);

const PlatformIcon = ({ type, size = 24, className = "" }: { type: string, size?: number, className?: string }) => {
  if (type === 'telegram') return <MessageCircle size={size} className={`text-sky-400 ${className}`} />;
  if (type === 'discord') return <Gamepad2 size={size} className={`text-indigo-400 ${className}`} />;
  if (type === 'instagram') return <Instagram size={size} className={`text-pink-500 ${className}`} />;
  return <Share2 size={size} className={`text-slate-400 ${className}`} />;
};

export default function NewPost() {
  const [content, setContent] = useState('');
  const [platforms, setPlatforms] = useState<Platform[]>([]);
  const [selectedTargets, setSelectedTargets] = useState<SelectedTarget[]>([]);
  const [platformTargets, setPlatformTargets] = useState<Record<string, Target[]>>({});
  const [loadingTargets, setLoadingTargets] = useState<Record<string, boolean>>({});
  const [expandedPlatforms, setExpandedPlatforms] = useState<Record<string, boolean>>({});
  const [files, setFiles] = useState<FileList | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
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
    fetchPlatforms();
  }, []);

  const isPlatformSelected = (platformId: string) =>
    selectedTargets.some((t) => t.platformId === platformId);

  const fetchTargets = async (platform: Platform) => {
    if (!SUPPORTS_TARGETS.has(platform.type)) return;
    if (platformTargets[platform.id]) return; // already fetched

    setLoadingTargets((prev) => ({ ...prev, [platform.id]: true }));
    try {
      const res = await platformsApi.getTargets(platform.id);
      setPlatformTargets((prev) => ({ ...prev, [platform.id]: res.data?.data?.targets || [] }));
    } catch (err) {
      console.error(`Failed to fetch targets for ${platform.name}:`, err);
      setPlatformTargets((prev) => ({ ...prev, [platform.id]: [] }));
    } finally {
      setLoadingTargets((prev) => ({ ...prev, [platform.id]: false }));
    }
  };

  const togglePlatform = async (platform: Platform) => {
    const alreadySelected = isPlatformSelected(platform.id);

    if (alreadySelected) {
      setSelectedTargets((prev) => prev.filter((t) => t.platformId !== platform.id));
      setExpandedPlatforms((prev) => ({ ...prev, [platform.id]: false }));
    } else {
      setSelectedTargets((prev) => [...prev, { platformId: platform.id }]);
      setExpandedPlatforms((prev) => ({ ...prev, [platform.id]: true }));
      await fetchTargets(platform);
    }
  };

  const toggleTarget = (platformId: string, targetId: string) => {
    setSelectedTargets((prev) => {
      const isSelected = prev.some(t => t.platformId === platformId && t.targetId === targetId);
      if (isSelected) {
        const next = prev.filter(t => !(t.platformId === platformId && t.targetId === targetId));
        if (!next.some(t => t.platformId === platformId)) {
          next.push({ platformId });
        }
        return next;
      } else {
        const next = prev.filter(t => !(t.platformId === platformId && !t.targetId));
        next.push({ platformId, targetId });
        return next;
      }
    });
  };

  const toggleExpanded = async (platform: Platform) => {
    const next = !expandedPlatforms[platform.id];
    setExpandedPlatforms((prev) => ({ ...prev, [platform.id]: next }));
    if (next) await fetchTargets(platform);
  };

  const getSelectedTargetIds = (platformId: string) =>
    selectedTargets.filter((t) => t.platformId === platformId && t.targetId).map(t => t.targetId as string);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    const formData = new FormData();
    formData.append('content', content);
    formData.append('targets', JSON.stringify(selectedTargets));

    if (files && files.length > 0) {
      for (let i = 0; i < files.length; i++) {
        formData.append('media', files[i]);
      }
    }

    try {
      await postsApi.create(formData);
      navigate('/');
    } catch (err: any) {
      console.error('Failed to create post:', err);
      setError(err.response?.data?.error || 'Failed to create post. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20 text-purple-500 animate-pulse">
        <Loader2 size={40} className="animate-spin" />
      </div>
    );
  }

  const canSubmit = selectedTargets.length > 0 && !!content && !submitting;

  return (
    <div className="max-w-4xl mx-auto space-y-10 animate-fade-in pb-12">
      <div className="text-center md:text-left space-y-2">
        <h1 className="text-4xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-fuchsia-500 to-indigo-500 tracking-tight drop-shadow-sm">
          Compose Dispatch
        </h1>
        <p className="text-slate-400 text-lg">Broadcast your message across synchronized platforms instantly.</p>
      </div>

      {error && (
        <div className="bg-red-500/10 border-l-4 border-red-500 text-red-400 p-4 rounded-r-xl flex items-center gap-3 backdrop-blur-md shadow-lg">
          <Share2 className="shrink-0" size={20} />
          <span className="font-medium tracking-wide">{error}</span>
        </div>
      )}

      {platforms.length === 0 ? (
        <div className="bg-gradient-to-br from-slate-800/50 to-slate-900/80 backdrop-blur-xl border border-white/10 rounded-3xl p-12 text-center flex flex-col items-center">
          <div className="bg-white/5 p-4 rounded-full mb-4">
            <Share2 size={32} className="text-slate-400" />
          </div>
          <h2 className="text-xl font-bold text-white mb-2">No active integrations found</h2>
          <p className="text-slate-400 mb-6">You must connect at least one platform before composing a post.</p>
          <Link to="/platforms" className="bg-purple-500/10 text-purple-400 hover:bg-purple-500/20 px-6 py-2.5 rounded-full font-bold transition-all hover:scale-105">
            Configure Integrations
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-8 relative">
          
          {/* Platform & Target Selector */}
          <div className="bg-gradient-to-b from-slate-800/40 to-slate-900/80 backdrop-blur-xl border border-white/5 rounded-3xl p-8 shadow-2xl relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-purple-500 to-indigo-500 opacity-50 group-hover:opacity-100 transition-opacity duration-500" />
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-purple-500/20 rounded-xl border border-purple-500/30">
                <Share2 size={20} className="text-purple-400" />
              </div>
              <h2 className="text-xl font-bold text-white tracking-wide">Select Destinations</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {platforms.map((platform) => {
                const isSelected = isPlatformSelected(platform.id);
                const isExpanded = expandedPlatforms[platform.id];
                const targets = platformTargets[platform.id];
                const isFetchingTargets = loadingTargets[platform.id];
                const supportsTargets = SUPPORTS_TARGETS.has(platform.type);
                const chosenTargetIds = getSelectedTargetIds(platform.id);

                return (
                  <div
                    key={platform.id}
                    className={`rounded-2xl border transition-all duration-300 overflow-hidden ${
                      isSelected ? 'border-purple-500/50 bg-purple-900/10 shadow-[0_0_20px_rgba(168,85,247,0.15)] ring-1 ring-purple-500/50 scale-[1.02]' : 'border-white/10 bg-slate-900/50 hover:border-slate-600 hover:bg-slate-800/80 hover:shadow-lg'
                    }`}
                  >
                    <div className="flex items-center justify-between p-4 relative z-10">
                      <button
                        type="button"
                        onClick={() => togglePlatform(platform)}
                        className="flex items-center gap-4 flex-1 text-left"
                      >
                        <div className={`p-2.5 rounded-xl border transition-colors duration-300 ${isSelected ? 'bg-purple-500/20 border-purple-500/30' : 'bg-slate-800 border-white/5'}`}>
                          <PlatformIcon type={platform.type} size={24} />
                        </div>
                        <div>
                          <span className={`font-extrabold text-base tracking-wide transition-colors ${isSelected ? 'text-white' : 'text-slate-300'}`}>
                            {platform.name}
                          </span>
                          <div className="h-4">
                            {isSelected && chosenTargetIds.length > 0 && targets && (
                              <p className="text-xs font-semibold text-purple-400 animate-in fade-in slide-in-from-left-2 duration-300">
                                {chosenTargetIds.length} channel{chosenTargetIds.length > 1 ? 's' : ''} targeted
                              </p>
                            )}
                            {isSelected && chosenTargetIds.length === 0 && supportsTargets && (
                              <p className="text-xs font-semibold text-amber-400/80 animate-in fade-in duration-300">Waitlisted - Select channels ↓</p>
                            )}
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-2">
                        {isSelected && supportsTargets && (
                          <button
                            type="button"
                            onClick={() => toggleExpanded(platform)}
                            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-700 transition-all border border-transparent hover:border-white/10 shadow-sm"
                          >
                            {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                          </button>
                        )}
                      </div>
                    </div>

                    {isSelected && supportsTargets && isExpanded && (
                      <div className="px-4 pb-4 border-t border-white/5 bg-black/20 animate-in slide-in-from-top-2 duration-300">
                        {isFetchingTargets ? (
                          <div className="flex items-center justify-center gap-3 py-6 text-purple-400/80 text-sm font-semibold tracking-wide">
                            <Loader2 size={16} className="animate-spin" /> Querying servers...
                          </div>
                        ) : targets && targets.length > 0 ? (
                          <div className="mt-3 space-y-2 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                            {targets.map((target) => {
                              const isTargetSelected = chosenTargetIds.includes(target.id);
                              return (
                                <button
                                  key={target.id}
                                  type="button"
                                  onClick={() => toggleTarget(platform.id, target.id)}
                                  className={`w-full text-left px-4 py-3 rounded-xl text-sm transition-all duration-300 border ${
                                    isTargetSelected
                                      ? 'bg-purple-500/20 text-white border-purple-500/40 shadow-inner'
                                      : 'bg-white/5 text-slate-300 border-white/5 hover:bg-white/10 hover:border-white/10'
                                  }`}
                                >
                                  <div className="flex items-center justify-between">
                                    <span className="font-medium tracking-wide">
                                      {target.name} 
                                      <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded-md bg-black/30 text-slate-400 uppercase tracking-widest border border-white/5">{target.type}</span>
                                    </span>
                                    {isTargetSelected && (
                                      <span className="flex items-center gap-1.5 text-xs text-purple-300 font-bold bg-purple-500/20 px-2 py-0.5 rounded-full border border-purple-500/20 shadow-sm">
                                        <div className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse" /> Live
                                      </span>
                                    )}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-500 py-4 text-center font-medium bg-white/5 rounded-xl border border-white/5 mt-3">
                            No channels found. Verify integration access bounds.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Content Area */}
          <div className="bg-gradient-to-t from-slate-900/80 to-slate-800/40 backdrop-blur-xl border border-white/5 rounded-3xl p-8 shadow-2xl relative">
            <div className="space-y-6">
              
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Type size={18} className="text-slate-400" />
                  <label className="block text-sm font-bold text-slate-300 uppercase tracking-wider">Payload Text</label>
                </div>
                <textarea
                  rows={6}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Draft your worldwide transmission..."
                  className="w-full bg-black/30 border border-white/10 rounded-2xl p-5 text-white text-lg placeholder-slate-600 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/50 transition-all resize-none shadow-inner"
                  required
                />
              </div>

              {/* Media Upload */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Paperclip size={18} className="text-slate-400" />
                  <label className="block text-sm font-bold text-slate-300 uppercase tracking-wider">Attachments</label>
                </div>
                <div className="relative border-2 border-slate-700 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center text-center cursor-pointer hover:border-purple-500/80 hover:bg-purple-900/10 transition-all duration-300 group overflow-hidden bg-black/20 ring-offset-slate-900 focus-within:ring-2 focus-within:ring-purple-500">
                  <input
                    type="file"
                    multiple
                    onChange={(e) => setFiles(e.target.files)}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  />
                  
                  <div className="absolute inset-0 bg-gradient-to-b from-transparent to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

                  <div className="p-4 bg-slate-800/80 rounded-2xl group-hover:bg-purple-500/20 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3 shadow-lg border border-white/5 group-hover:border-purple-500/30 relative z-0">
                    <Image size={32} className="text-slate-400 group-hover:text-purple-300 transition-colors" />
                  </div>
                  <span className="mt-5 text-sm font-bold tracking-wide text-slate-300 group-hover:text-white transition-colors relative z-0">
                    {files && files.length > 0 ? (
                      <span className="text-purple-300">{files.length} payload(s) synchronized</span>
                    ) : (
                      'Inject Media Assets'
                    )}
                  </span>
                  <span className="text-xs text-slate-500 font-medium mt-2 relative z-0">Drop files anywhere inside this secure zone</span>
                </div>
              </div>

            </div>
          </div>

          <div className="flex justify-end pt-4">
            <button
              type="submit"
              disabled={!canSubmit}
              className="group relative flex items-center justify-center gap-3 bg-gradient-to-r from-purple-600 via-fuchsia-600 to-indigo-600 hover:from-purple-500 hover:via-fuchsia-500 hover:to-indigo-500 text-white font-bold text-lg rounded-2xl px-10 py-4 shadow-[0_0_40px_-10px_rgba(168,85,247,0.6)] transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed hover:scale-[1.02] hover:shadow-[0_0_50px_-5px_rgba(168,85,247,0.8)] overflow-hidden"
            >
              <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-500 ease-out" />
              <FilePlus size={22} className="relative z-10 transition-transform group-hover:rotate-12 duration-300" />
              <span className="relative z-10 tracking-wide uppercase">{submitting ? 'Transmitting...' : 'Initiate Broadcast'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
