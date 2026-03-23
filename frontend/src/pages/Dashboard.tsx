import { useEffect, useState } from 'react';
import { Plus, AlertCircle, CheckCircle2, Clock, Send, Gamepad2, Instagram, MessageCircle, Share2, Activity } from 'lucide-react';
import { Link } from 'react-router-dom';
import { postsApi, platformsApi } from '../lib/api';

interface Platform {
  id: string;
  name: string;
  type: string;
}

interface PostResult {
  id: string;
  platformType: string;
  status: string;
}

interface Post {
  id: string;
  content?: string;
  status: string;
  createdAt: string;
  results: PostResult[];
}

const PlatformIcon = ({ type, size = 24, className = "" }: { type: string, size?: number, className?: string }) => {
  if (type === 'telegram') return <MessageCircle size={size} className={`text-sky-400 ${className}`} />;
  if (type === 'discord') return <Gamepad2 size={size} className={`text-indigo-400 ${className}`} />;
  if (type === 'instagram') return <Instagram size={size} className={`text-pink-500 ${className}`} />;
  return <Share2 size={size} className={`text-slate-400 ${className}`} />;
};

const formatDate = (isoString: string) => {
  return new Date(isoString).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

const truncate = (text: string | undefined, max = 80) => {
  if (!text) return '(no text content)';
  return text.length > max ? `${text.slice(0, max)}…` : text;
};

export default function Dashboard() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [platforms, setPlatforms] = useState<Platform[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [postsRes, platformsRes] = await Promise.all([
          postsApi.getAll(),
          platformsApi.getConnected(),
        ]);
        setPosts(postsRes.data?.data?.posts || []);
        setPlatforms(platformsRes.data?.data?.platforms || []);
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  return (
    <div className="space-y-10 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-400 tracking-tight">
            Dashboard
          </h1>
          <p className="text-slate-400 mt-1 text-lg">Check your publishing status and active platforms.</p>
        </div>
        <Link
          to="/new-post"
          className="group relative flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/10 backdrop-blur-md text-white font-semibold rounded-2xl px-5 py-3 shadow-[0_0_40px_-10px_rgba(168,85,247,0.4)] transition-all duration-300 hover:scale-105 hover:-translate-y-1"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-purple-500/20 to-indigo-500/20 rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          <Plus size={20} className="relative z-10 transition-transform group-hover:rotate-90 duration-300" />
          <span className="relative z-10">Create Post</span>
        </Link>
      </div>

      {/* Connected Platforms Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-3 py-12 flex justify-center items-center">
            <Activity className="animate-spin text-purple-500" size={32} />
          </div>
        ) : platforms.length === 0 ? (
          <div className="col-span-3 bg-gradient-to-b from-slate-800/50 to-slate-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-10 text-center flex flex-col items-center">
            <div className="bg-white/5 p-4 rounded-full mb-4">
              <Share2 size={32} className="text-slate-400" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">No platforms connected</h3>
            <p className="text-slate-400 mb-6">Connect your social accounts to start crossposting seamlessly.</p>
            <Link to="/platforms" className="text-purple-400 hover:text-purple-300 font-medium px-6 py-2 bg-purple-500/10 rounded-full hover:bg-purple-500/20 transition-colors">
              Connect a Platform
            </Link>
          </div>
        ) : (
          platforms.map((platform) => (
            <div
              key={platform.id}
              className="group relative bg-gradient-to-br from-slate-800/40 to-slate-900/80 backdrop-blur-md border border-white/10 rounded-3xl p-6 flex flex-col justify-between hover:border-purple-500/50 overflow-hidden transition-all duration-300 hover:shadow-[0_8px_30px_rgba(0,0,0,0.5)] hover:-translate-y-1"
            >
              <div className="absolute -right-6 -top-6 opacity-5 group-hover:opacity-10 transition-opacity duration-500">
                <PlatformIcon type={platform.type} size={120} />
              </div>
              <div className="flex items-center gap-4 relative z-10">
                <div className="bg-white/5 bg-opacity-50 w-14 h-14 rounded-2xl flex items-center justify-center border border-white/10 shadow-inner">
                  <PlatformIcon type={platform.type} size={28} />
                </div>
                <div>
                  <h3 className="font-bold text-white text-lg tracking-wide">{platform.name}</h3>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-xs font-semibold text-emerald-400/80 uppercase tracking-wider">
                      Active
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Recent Posts */}
      <div className="bg-gradient-to-b from-slate-800/40 to-slate-900/80 backdrop-blur-xl border border-white/5 rounded-3xl p-8 shadow-2xl">
        <div className="flex justify-between items-center mb-8 border-b border-white/5 pb-4">
          <h2 className="text-2xl font-bold text-white flex items-center gap-3">
            <Clock className="text-purple-400" size={24} /> 
            Recent Dispatches
          </h2>
          <Link to="/new-post" className="text-sm text-purple-400 hover:text-purple-300 font-semibold px-4 py-1.5 rounded-full hover:bg-white/5 transition-colors">
            View All →
          </Link>
        </div>

        <div className="space-y-4">
          {loading ? (
            <div className="py-8 text-center text-slate-500 animate-pulse">Syncing timeline...</div>
          ) : posts.length === 0 ? (
            <div className="py-12 text-center text-slate-500 font-medium">No posts successfully submitted yet.</div>
          ) : (
            posts.map((post) => (
              <div 
                key={post.id} 
                className="group p-5 bg-white/5 border border-white/5 rounded-2xl hover:bg-white/10 transition-all duration-300 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex flex-col gap-2 flex-1">
                  <span className="font-semibold text-slate-200 text-lg leading-snug group-hover:text-white transition-colors">
                    {truncate(post.content)}
                  </span>
                  <div className="flex items-center gap-4">
                    <span className="text-xs text-slate-500 font-medium bg-black/20 px-2.5 py-1 rounded-md">
                      {formatDate(post.createdAt)}
                    </span>
                    <div className="flex gap-2">
                      {post.results?.map((r) => (
                        <div key={r.id} className="flex items-center gap-1.5 bg-slate-800/80 border border-white/5 px-2 py-1 rounded-md" title={r.platformType}>
                          <PlatformIcon type={r.platformType} size={14} />
                          <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider hidden sm:block">
                            {r.platformType}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end md:justify-start shrink-0">
                  <div className="px-4 py-2 rounded-xl bg-black/20 border border-white/5 shadow-inner">
                    {post.status === 'published' && (
                      <span className="flex items-center gap-2 text-emerald-400 font-semibold text-sm">
                        <CheckCircle2 size={18} /> Published
                      </span>
                    )}
                    {post.status === 'pending' && (
                      <span className="flex items-center gap-2 text-amber-400 font-semibold text-sm">
                        <Clock size={18} className="animate-spin-slow" /> Pending
                      </span>
                    )}
                    {post.status === 'failed' && (
                      <span className="flex items-center gap-2 text-red-400 font-semibold text-sm">
                        <AlertCircle size={18} /> Failed
                      </span>
                    )}
                    {post.status === 'partial' && (
                      <span className="flex items-center gap-2 text-orange-400 font-semibold text-sm">
                        <Send size={18} /> Partial
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
