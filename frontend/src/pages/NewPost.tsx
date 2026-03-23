import React, { useState, useEffect } from 'react';
import { FilePlus, Image, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';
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

const PLATFORM_ICONS: Record<string, string> = {
  telegram: '💬',
  discord: '🎮',
  instagram: '📸',
};

// Platforms that support sub-target (channel/group) selection
const SUPPORTS_TARGETS = new Set(['telegram', 'discord']);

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
      // Deselect platform and all its targets
      setSelectedTargets((prev) => prev.filter((t) => t.platformId !== platform.id));
      setExpandedPlatforms((prev) => ({ ...prev, [platform.id]: false }));
    } else {
      // Select with no specific target yet (backend will use default/credential chatId)
      setSelectedTargets((prev) => [...prev, { platformId: platform.id }]);
      setExpandedPlatforms((prev) => ({ ...prev, [platform.id]: true }));
      await fetchTargets(platform);
    }
  };

  const selectTarget = (platformId: string, targetId: string) => {
    setSelectedTargets((prev) =>
      prev.map((t) => (t.platformId === platformId ? { ...t, targetId } : t))
    );
  };

  const toggleExpanded = async (platform: Platform) => {
    const next = !expandedPlatforms[platform.id];
    setExpandedPlatforms((prev) => ({ ...prev, [platform.id]: next }));
    if (next) await fetchTargets(platform);
  };

  const selectedTargetId = (platformId: string) =>
    selectedTargets.find((t) => t.platformId === platformId)?.targetId;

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
    return <div className="text-white animate-pulse">Loading platforms…</div>;
  }

  const canSubmit = selectedTargets.length > 0 && !!content && !submitting;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Create Post</h1>
        <p className="text-slate-400 mt-1">Compose a message and decide where to publish.</p>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm p-3 rounded-xl">
          {error}
        </div>
      )}

      {platforms.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center text-slate-400">
          No platforms connected yet.{' '}
          <Link to="/platforms" className="text-purple-400 hover:text-purple-300">
            Connect a platform first.
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Platform & Target Selector */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-3">
            <label className="block text-sm font-medium text-slate-300 mb-1">Select Platforms & Channels</label>

            {platforms.map((platform) => {
              const isSelected = isPlatformSelected(platform.id);
              const isExpanded = expandedPlatforms[platform.id];
              const targets = platformTargets[platform.id];
              const isFetchingTargets = loadingTargets[platform.id];
              const supportsTargets = SUPPORTS_TARGETS.has(platform.type);
              const chosenTargetId = selectedTargetId(platform.id);

              return (
                <div
                  key={platform.id}
                  className={`rounded-xl border transition-all ${
                    isSelected ? 'border-purple-500 bg-purple-600/5' : 'border-slate-800 bg-slate-900/50'
                  }`}
                >
                  {/* Platform Row */}
                  <div className="flex items-center justify-between p-3">
                    <button
                      type="button"
                      onClick={() => togglePlatform(platform)}
                      className="flex items-center gap-3 flex-1 text-left"
                    >
                      <span className="text-2xl">{PLATFORM_ICONS[platform.type] ?? '🔌'}</span>
                      <div>
                        <span className={`font-medium text-sm ${isSelected ? 'text-white' : 'text-slate-400'}`}>
                          {platform.name}
                        </span>
                        {isSelected && chosenTargetId && targets && (
                          <p className="text-xs text-purple-300 mt-0.5">
                            → {targets.find((t) => t.id === chosenTargetId)?.name ?? chosenTargetId}
                          </p>
                        )}
                        {isSelected && !chosenTargetId && supportsTargets && (
                          <p className="text-xs text-amber-400 mt-0.5">Select a channel below</p>
                        )}
                      </div>
                    </button>

                    {isSelected && supportsTargets && (
                      <button
                        type="button"
                        onClick={() => toggleExpanded(platform)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                      >
                        {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </button>
                    )}
                  </div>

                  {/* Target Sub-list */}
                  {isSelected && supportsTargets && isExpanded && (
                    <div className="px-3 pb-3 border-t border-slate-800">
                      {isFetchingTargets ? (
                        <div className="flex items-center gap-2 py-3 text-slate-500 text-sm">
                          <Loader2 size={14} className="animate-spin" /> Fetching channels…
                        </div>
                      ) : targets && targets.length > 0 ? (
                        <div className="mt-2 space-y-1 max-h-40 overflow-y-auto">
                          {targets.map((target) => (
                            <button
                              key={target.id}
                              type="button"
                              onClick={() => selectTarget(platform.id, target.id)}
                              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                                chosenTargetId === target.id
                                  ? 'bg-purple-600/20 text-purple-300 border border-purple-500/30'
                                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                              }`}
                            >
                              {target.name}
                              <span className="ml-2 text-xs text-slate-600 capitalize">({target.type})</span>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500 py-3">
                          No channels found. Make sure your bot has been added to at least one channel/server.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Content Area */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Message</label>
              <textarea
                rows={6}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="What do you want to share today?"
                className="w-full bg-slate-800/50 border border-slate-700/50 rounded-xl p-4 text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all resize-none"
                required
              />
            </div>

            {/* Media Upload */}
            <div className="relative border border-slate-800 border-dashed rounded-xl p-6 flex flex-col items-center justify-center text-center cursor-pointer hover:border-purple-500/50 hover:bg-slate-800/30 transition-all group">
              <input
                type="file"
                multiple
                onChange={(e) => setFiles(e.target.files)}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
              <div className="p-3 bg-slate-800 rounded-xl group-hover:bg-purple-900/20 transition-colors">
                <Image size={24} className="text-slate-500 group-hover:text-purple-400 transition-colors" />
              </div>
              <span className="mt-3 text-sm font-medium text-slate-400 group-hover:text-slate-200">
                {files && files.length > 0 ? `${files.length} file(s) selected` : 'Upload Media'}
              </span>
              <span className="text-xs text-slate-500 mt-1">Drag & drop or click to browse</span>
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="submit"
              disabled={!canSubmit}
              className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-medium rounded-xl px-5 py-2.5 shadow-lg shadow-purple-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <FilePlus size={18} />
              {submitting ? 'Publishing…' : 'Publish'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
