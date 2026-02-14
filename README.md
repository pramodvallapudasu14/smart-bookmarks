# Smart Bookmark App

A real-time, private bookmark manager built for the technical assessment.

## 🚀 Live Demo
**Live URL:** [Paste your Vercel URL here]

## 🛠 Tech Stack
- **Framework:** Next.js 14 (App Router)
- **Database & Auth:** Supabase
- **Styling:** Tailwind CSS
- **Deployment:** Vercel

## ✨ Key Features & Requirements
- **Google OAuth Only:** Secure login via Google (Requirement #1).
- **Private Bookmarks:** Uses Supabase Row Level Security (RLS) to ensure users only see their own data (Requirement #3).
- **Real-time Updates:** PostgreSQL CDC (Change Data Capture) allows multiple tabs to sync instantly without refreshing (Requirement #4).
- **Full CRUD:** Users can add and delete their own bookmarks (Requirement #2 & #5).

## 🧠 Challenges & Solutions

### 1. Real-time Synchronization
**Problem:** Getting changes to reflect in other open tabs instantly.
**Solution:** I utilized Supabase's Realtime JS library to subscribe to the `INSERT` and `DELETE` events on the `bookmarks` table. I also had to enable the replication settings in the Supabase dashboard to allow these broadcasts.

### 2. Securing User Data
**Problem:** Ensuring User A cannot access User B's bookmarks via API calls.
**Solution:** I implemented **Row Level Security (RLS)**. By creating a policy `(auth.uid() = user_id)`, the database itself rejects any request for data that doesn't belong to the logged-in user, satisfying the privacy requirement.

### 3. Auth Callback Handling
**Problem:** Handling the transition from Google's servers back to the application.
**Solution:** I created a server-side route at `/auth/callback` to exchange the temporary auth code for a persistent session cookie using `@supabase/ssr`.

## 🛠 Installation & Local Setup
1. Clone the repository.
2. Install dependencies: `npm install`
3. Create a `.env.local` file with your `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
4. Run the development server: `npm run dev`