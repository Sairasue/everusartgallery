/* =====================================================================
   config.js — settings for the whole EVERUS website.
   This is the only file you need to edit to connect the internet services.
   ===================================================================== */
export const CONFIG = {
  /* ---------- Uploads + tour bookings (free Supabase project) ----------
     1. Create a free project at https://supabase.com
     2. Run supabase-setup.sql in its SQL Editor
     3. Paste your Project URL and "anon public" key below
     Leave both empty and the website runs in DEMO MODE: only the built-in
     artworks show, and the upload form explains that uploads are not
     connected yet. */
  supabaseUrl: 'https://osgdwjhdipxbxndhbigp.supabase.co/rest/v1/',        
  supabaseAnonKey: 'sb_publishable_PBuNqdzpuphMbMyEipmEJw_C0KnrBn2',
  bucket: 'artworks',     // storage bucket created by supabase-setup.sql

  /* ---------- Music for the 3D museum ---------- */
  musicFile: 'audio/music.mp3',   // put your mp3 in the audio folder ('' = no music)
  musicVolume: 0.45,              // 0 (silent) to 1 (full)

  /* ---------- Contact ---------- */
  email: 'eag@everusartgallery.com',   // demo-mode bookings / messages open an email to this address
};
