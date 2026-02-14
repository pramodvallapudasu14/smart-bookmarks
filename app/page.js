"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";

export default function Home() {
  const [bookmarks, setBookmarks] = useState([]);
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);

  const supabase = createClient();

  useEffect(() => {
    const initApp = async () => {
      // 1. Check for active session
      const { data: { session } } = await supabase.auth.getSession();
      const currentUser = session?.user ?? null;
      setUser(currentUser);

      if (currentUser) {
        await fetchBookmarks();
        
        // 2. REQUIREMENT #4: Real-time Listener
        // Listens for database changes and updates UI without refresh
        const channel = supabase
          .channel('realtime-bookmarks')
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

        return () => supabase.removeChannel(channel);
      } else {
        setLoading(false);
      }
    };

    initApp();
    
    // Listen for auth state changes (Login/Logout)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) fetchBookmarks();
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchBookmarks = async () => {
    const { data } = await supabase
      .from("bookmarks")
      .select("*")
      .order("created_at", { ascending: false });
    setBookmarks(data || []);
    setLoading(false);
  };

  const handleLogin = async () => {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` }
    });
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setBookmarks([]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) return alert("Login required!");

    const { error } = await supabase.from("bookmarks").insert([
      { title, url, user_id: user.id }
    ]);

    if (!error) {
      setTitle("");
      setUrl("");
    }
  };

  const deleteBookmark = async (id) => {
    await supabase.from("bookmarks").delete().eq("id", id);
  };

  return (
    <main className="min-h-screen bg-gray-50 p-6 md:p-12 text-black font-sans">
      <div className="max-w-2xl mx-auto">
        
        {/* REQUIREMENT #1: Auth Header */}
        <header className="flex justify-between items-center mb-10">
          <h1 className="text-3xl font-extrabold text-blue-600 tracking-tight">Smart Bookmarks</h1>
          
          {!user ? (
            <button 
              onClick={handleLogin}
              className="bg-blue-600 text-white px-6 py-2 rounded-full font-bold hover:bg-blue-700 transition shadow-lg"
            >
              Login with Google
            </button>
          ) : (
            <div className="flex items-center gap-4">
              <span className="bg-green-100 text-green-700 text-xs font-bold px-3 py-1 rounded-full uppercase">
                Active
              </span>
              <button 
                onClick={handleSignOut}
                className="text-sm text-gray-500 hover:text-red-500 transition"
              >
                Sign Out
              </button>
            </div>
          )}
        </header>

        {/* REQUIREMENT #2: Add Bookmark Form */}
        {user ? (
          <>
            <section className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 mb-8">
              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <input 
                  className="border border-gray-200 p-3 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition" 
                  placeholder="Website Title" 
                  value={title} 
                  onChange={e => setTitle(e.target.value)} 
                  required
                />
                <input 
                  className="border border-gray-200 p-3 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition" 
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

            {/* REQUIREMENT #3 & #5: Bookmark List & Delete */}
            <div className="grid gap-3">
              {loading ? (
                <p className="text-center text-gray-400">Syncing bookmarks...</p>
              ) : bookmarks.length > 0 ? (
                bookmarks.map(b => (
                  <div key={b.id} className="flex justify-between items-center p-5 bg-white border border-gray-100 rounded-2xl hover:shadow-md transition group">
                    <div className="truncate pr-4">
                      <p className="font-bold text-gray-800 text-lg">{b.title}</p>
                      <a href={b.url} target="_blank" rel="noreferrer" className="text-blue-500 text-sm hover:underline truncate block">
                        {b.url}
                      </a>
                    </div>
                    <button 
                      onClick={() => deleteBookmark(b.id)} 
                      className="text-gray-300 hover:text-red-500 p-2 transition-colors font-medium"
                    >
                      Delete
                    </button>
                  </div>
                ))
              ) : (
                <p className="text-center text-gray-400 py-10">No bookmarks yet. Add your first one!</p>
              )}
            </div>
          </>
        ) : (
          <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-300">
            <p className="text-gray-500">Please login to access your private vault.</p>
          </div>
        )}
      </div>
    </main>
  );
}