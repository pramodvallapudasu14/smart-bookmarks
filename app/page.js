"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";

export default function Home() {
  const supabase = createClient();
  const [bookmarks, setBookmarks] = useState([]);
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAndSubscribe = async () => {
      // 1. Get initial bookmarks
      const { data } = await supabase
        .from("bookmarks")
        .select("*")
        .order("created_at", { ascending: false });
      
      setBookmarks(data || []);
      setLoading(false);

      // 2. Realtime Subscription (Requirement #4)
      const channel = supabase
        .channel('bookmark-changes')
        .on('postgres_changes', 
          { event: '*', schema: 'public', table: 'bookmarks' }, 
          (payload) => {
            if (payload.eventType === 'INSERT') {
              setBookmarks((prev) => [payload.new, ...prev]);
            } else if (payload.eventType === 'DELETE') {
              setBookmarks((prev) => prev.filter(b => b.id !== payload.old.id));
            }
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    };

    fetchAndSubscribe();
  }, [supabase]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      alert("Please login with Google first!");
      return;
    }

    const { error } = await supabase.from("bookmarks").insert([
      { title, url, user_id: user.id }
    ]);

    if (error) console.error(error);
    setTitle("");
    setUrl("");
  };

  const deleteBookmark = async (id) => {
    await supabase.from("bookmarks").delete().eq("id", id);
  };

  const handleLogin = () => {
    supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` }
    });
  };

  return (
    <main className="min-h-screen bg-gray-50 p-4 md:p-12">
      <div className="max-w-2xl mx-auto">
        <header className="flex justify-between items-center mb-10">
          <h1 className="text-3xl font-extrabold text-blue-600 tracking-tight">Smart Bookmarks</h1>
          <button 
            onClick={handleLogin}
            className="bg-white border border-gray-300 px-4 py-2 rounded-full text-sm font-medium hover:bg-gray-50 shadow-sm transition"
          >
            Login with Google
          </button>
        </header>

        {/* Form Section */}
        <section className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 mb-8">
          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <input 
              className="p-3 border rounded-xl outline-blue-500"
              placeholder="Website Name (e.g. GitHub)" 
              value={title} 
              onChange={e => setTitle(e.target.value)} 
              required 
            />
            <input 
              className="p-3 border rounded-xl outline-blue-500"
              placeholder="URL (https://...)" 
              value={url} 
              onChange={e => setUrl(e.target.value)} 
              required 
            />
            <button className="bg-blue-600 text-white p-3 rounded-xl font-bold hover:bg-blue-700 transition">
              Add Bookmark
            </button>
          </form>
        </section>

        {/* List Section */}
        <div className="space-y-3">
          {loading ? (
            <p className="text-center text-gray-500">Loading your bookmarks...</p>
          ) : (
            bookmarks.map(b => (
              <div key={b.id} className="flex justify-between items-center p-4 bg-white border border-gray-100 rounded-xl hover:shadow-md transition group">
                <div className="overflow-hidden">
                  <p className="font-bold text-gray-800">{b.title}</p>
                  <a href={b.url} target="_blank" rel="noreferrer" className="text-sm text-blue-500 hover:underline truncate block">
                    {b.url}
                  </a>
                </div>
                <button 
                  onClick={() => deleteBookmark(b.id)} 
                  className="text-gray-400 hover:text-red-500 p-2 transition"
                >
                  Delete
                </button>
              </div>
            ))
          )}
          {!loading && bookmarks.length === 0 && (
            <div className="text-center py-10 text-gray-400">No bookmarks found. Add your first one above!</div>
          )}
        </div>
      </div>
    </main>
  );
}