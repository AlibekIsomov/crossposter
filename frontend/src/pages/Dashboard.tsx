import { useEffect, useState } from 'react';
import { Plus, Send, AlertCircle, CheckCircle2, Clock } from 'lucide-react';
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

const PLATFORM_ICONS: Record<string, string> = {
  telegram: '💬',
  discord: '🎮',
  instagram: '📸',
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
    <div className="space-y-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-white">Dashboard</h1>
          <p className="text-slate-400 mt-1">Check your publishing status and active platforms.</p>
        </div>
        <Link
          to="/new-post"
          className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-medium rounded-xl px-4 py-2.5 shadow-lg shadow-purple-500/20 transition-all hover:shadow-purple-500/30"
        >
          <Plus size={18} />
          Create Post
        </Link>
      </div>

      {/* Connected Platforms Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-3 py-6 text-center text-slate-500 animate-pulse">Loading platforms...</div>
        ) : platforms.length === 0 ? (
          <div className="col-span-3 bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center text-slate-400">
            No platforms connected.{' '}
            <Link to="/platforms" className="text-purple-400 hover:text-purple-300">
              Connect one now.
            </Link>
          </div>
        ) : (
          platforms.map((platform) => (
            <div
              key={platform.id}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex items-center justify-between hover:border-slate-700 transition-colors"
            >
              <div className="flex items-center gap-4">
                <span className="text-3xl bg-slate-800 w-12 h-12 rounded-xl flex items-center justify-center border border-slate-700">
                  {PLATFORM_ICONS[platform.type] ?? '🔌'}
                </span>
                <div>
                  <h3 className="font-semibold text-white">{platform.name}</h3>
                  <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400">
                    Connected
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Recent Posts */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-white">Recent Posts</h2>
          <Link to="/new-post" className="text-sm text-purple-400 hover:text-purple-300 font-medium">
            + New Post
          </Link>
        </div>

        <div className="divide-y divide-slate-800">
          {loading ? (
            <div className="py-8 text-center text-slate-500 animate-pulse">Loading posts...</div>
          ) : posts.length === 0 ? (
            <div className="py-8 text-center text-slate-500">No posts yet.</div>
          ) : (
            posts.map((post) => (
              <div key={post.id} className="py-4 flex items-center justify-between first:pt-0 last:pb-0">
                <div className="flex flex-col gap-1.5">
                  <span className="font-medium text-slate-100">{truncate(post.content)}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-slate-500">{formatDate(post.createdAt)}</span>
                    <div className="flex gap-1">
                      {post.results?.map((r) => (
                        <span key={r.id} className="text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded capitalize">
                          {PLATFORM_ICONS[r.platformType] ?? ''} {r.platformType}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0 ml-4">
                  {post.status === 'published' && (
                    <span className="flex items-center gap-1 text-emerald-400 text-sm">
                      <CheckCircle2 size={16} /> Published
                    </span>
                  )}
                  {post.status === 'pending' && (
                    <span className="flex items-center gap-1 text-amber-400 text-sm">
                      <Clock size={16} className="animate-pulse" /> Pending
                    </span>
                  )}
                  {post.status === 'failed' && (
                    <span className="flex items-center gap-1 text-red-400 text-sm">
                      <AlertCircle size={16} /> Failed
                    </span>
                  )}
                  {post.status === 'partial' && (
                    <span className="flex items-center gap-1 text-orange-400 text-sm">
                      <Send size={16} /> Partial
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
