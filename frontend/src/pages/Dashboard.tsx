import { useEffect, useState } from 'react';
import { Plus, Send, AlertCircle, CheckCircle2 } from 'lucide-react';
import { postsApi } from '../lib/api';

export default function Dashboard() {
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Mock platforms
  const platforms = [
    { name: 'Telegram', status: 'Connected', icon: '💬' },
    { name: 'Discord', status: 'Connected', icon: '🎮' },
    { name: 'Instagram', status: 'Disconnected', icon: '📸' },
  ];

  useEffect(() => {
    const fetchPosts = async () => {
      try {
        const response = await postsApi.getAll();
        // Backend returns { posts: [] } inside data wrapper
        setPosts(response.data?.data?.posts || []);
      } catch (error) {
        console.error('Failed to fetch posts, using mock data.', error);
        // Fallback to mock data for demo
        setPosts([
          { id: 1, title: 'Check out our new feature!', status: 'Published', date: '2025-03-19', platforms: ['Telegram', 'Discord'] },
          { id: 2, title: 'Weekly Update #42', status: 'Pending', date: '2025-03-18', platforms: ['Telegram'] },
          { id: 3, title: 'We are hiring developers!', status: 'Error', date: '2025-03-15', platforms: ['Instagram'] },
        ]);
      } finally {
        setLoading(false);
      }
    };

    fetchPosts();
  }, []);

  return (
    <div className="space-y-8">
      {/* Welcome Section */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-white">Dashboard</h1>
          <p className="text-slate-400 mt-1">Check your publishing status and active platforms.</p>
        </div>
        <button className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-medium rounded-xl px-4 py-2.5 shadow-lg shadow-purple-500/20 transition-all hover:shadow-purple-500/30">
          <Plus size={18} />
          Create Post
        </button>
      </div>

      {/* Grid Stats / Status */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {platforms.map((platform) => (
          <div key={platform.name} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex items-center justify-between hover:border-slate-700 transition-colors">
            <div className="flex items-center gap-4">
              <span className="text-3xl bg-slate-800 w-12 h-12 rounded-xl flex items-center justify-center border border-slate-700">
                {platform.icon}
              </span>
              <div>
                <h3 className="font-semibold text-white">{platform.name}</h3>
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                  platform.status === 'Connected' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
                }`}>
                  {platform.status}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Recent Posts Section */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-white">Recent Posts</h2>
          <button className="text-sm text-purple-400 hover:text-purple-300 font-medium">View All</button>
        </div>

        <div className="divide-y divide-slate-800">
          {loading ? (
            <div className="py-8 text-center text-slate-500 animate-pulse">Loading posts...</div>
          ) : posts.length === 0 ? (
            <div className="py-8 text-center text-slate-500">No posts yet.</div>
          ) : (
            posts.map((post: any) => (
              <div key={post.id} className="py-4 flex items-center justify-between first:pt-0 last:pb-0">
                <div className="flex flex-col">
                  <span className="font-medium text-slate-100 hover:text-purple-400 cursor-pointer transition-colors">
                    {post.title}
                  </span>
                  <div className="flex items-center gap-3 mt-1.5">
                    <span className="text-xs text-slate-500">{post.date}</span>
                    <div className="flex gap-1">
                      {post.platforms && post.platforms.map((p: string) => (
                        <span key={p} className="text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded">
                          {p}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {post.status === 'Published' && (
                    <span className="flex items-center gap-1 text-emerald-400 text-sm">
                      <CheckCircle2 size={16} />
                      Published
                    </span>
                  )}
                  {post.status === 'Pending' && (
                    <span className="flex items-center gap-1 text-amber-400 text-sm">
                      <Send size={16} className="animate-pulse" />
                      Pending
                    </span>
                  )}
                  {post.status === 'Error' && (
                    <span className="flex items-center gap-1 text-red-400 text-sm">
                      <AlertCircle size={16} />
                      Error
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
