import React, { useState, useEffect } from 'react';
import { FilePlus, Image, Plus } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import { postsApi, platformsApi } from '../lib/api';

export default function NewPost() {
  const [content, setContent] = useState('');
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);
  const [platforms, setPlatforms] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [files, setFiles] = useState<FileList | null>(null);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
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
    fetchPlatforms();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    const formData = new FormData();
    formData.append('content', content);
    
    // Map selected IDs to targets array structure expect by backend: [{ platformId: "..." }]
    const targets = selectedPlatforms.map(id => ({ platformId: id }));
    formData.append('targets', JSON.stringify(targets));

    if (files && files.length > 0) {
      for (let i = 0; i < files.length; i++) {
        formData.append('media', files[i]);
      }
    }

    try {
      await postsApi.create(formData);
      navigate('/'); // Redirect to dashboard to see post status
    } catch (err: any) {
      console.error('Failed to create post', err);
      setError(err.response?.data?.error || 'Failed to create post. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const togglePlatform = (id: string) => {
    setSelectedPlatforms(prev => 
      prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
    );
  };

  const getIcon = (type: string) => {
    switch(type.toLowerCase()) {
      case 'telegram': return '💬';
      case 'discord': return '🎮';
      case 'instagram': return '📸';
      default: return '🔌';
    }
  }

  if (loading) return <div className="text-white">Loading platforms...</div>;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Create Post</h1>
        <p className="text-slate-400 mt-1">Compose a message and decide where to publish.</p>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm p-3 rounded-xl mb-4 text-center">
          {error}
        </div>
      )}

      {platforms.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center text-slate-400">
          No platforms connected yet. <Link to="/platforms" className="text-purple-400 hover:text-purple-300">Connect a platform first.</Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Platforms Select */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <label className="block text-sm font-medium text-slate-300 mb-3">Select Targets</label>
            <div className="flex flex-wrap gap-4">
              {platforms.map((platform) => {
                const selected = selectedPlatforms.includes(platform.id);
                return (
                  <button
                    type="button"
                    key={platform.id}
                    onClick={() => togglePlatform(platform.id)}
                    className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${
                      selected 
                        ? 'border-purple-500 bg-purple-600/10 text-white' 
                        : 'border-slate-800 bg-slate-900/50 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <span className="text-2xl">{getIcon(platform.type)}</span>
                    <span className="font-medium text-sm">{platform.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Content Area */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Message Content</label>
              <textarea
                rows={6}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="What do you want to share today?"
                className="w-full bg-slate-800/50 border border-slate-700/50 rounded-xl p-4 text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all resize-none"
                required
              />
            </div>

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
                {files && files.length > 0 ? `${files.length} flat files chosen` : 'Upload Media'}
              </span>
              <span className="text-xs text-slate-500 mt-1">Drag and drop or click to browse</span>
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button type="submit" disabled={submitting || selectedPlatforms.length === 0 || !content} className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-medium rounded-xl px-5 py-2.5 shadow-lg shadow-purple-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed">
              <FilePlus size={18} />
              {submitting ? 'Publishing...' : 'Publish'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
