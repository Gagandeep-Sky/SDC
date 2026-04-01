"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, UserCheck, Users } from "lucide-react";

// --- OUR DATABASE OF OFFICIALS ---
const OFFICIAL_DB: Record<string, { pass: string, role: string, dept: string }> = {
  "mayor_admin": { pass: "admin123", role: "SUPER_ADMIN", dept: "ALL" },
  "water_chief": { pass: "water123", role: "DEPT_HEAD", dept: "Water & Sanitation Dept" },
  "power_chief": { pass: "power123", role: "DEPT_HEAD", dept: "Electrical Dept" }
};

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(false);
  const router = useRouter();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    
    const user = OFFICIAL_DB[username];

    // Check if user exists and password matches
    if (user && user.pass === password) {
      // We save their ROLE and DEPT in the cookie so the dashboard knows who they are!
      document.cookie = `admin_session=${user.role}; path=/; max-age=3600`;
      document.cookie = `admin_dept=${user.dept}; path=/; max-age=3600`;
      router.push("/dashboard");
    } else {
      setError(true);
      setTimeout(() => setError(false), 2000);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-200 p-8 md:p-10">
        
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-indigo-100 text-indigo-600 mb-4 shadow-inner">
            <Users size={32} />
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">GovNet Access</h1>
          <p className="text-slate-500 font-medium text-sm mt-2">Enter your designated official credentials</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">
              Official Username
            </label>
            <input 
              type="text"
              placeholder="e.g., water_chief"
              className="w-full px-5 py-4 rounded-2xl border-2 bg-slate-50 text-slate-900 outline-none transition-all border-slate-100 focus:border-indigo-500 focus:bg-white"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">
              Secure Password
            </label>
            <input 
              type="password"
              placeholder="••••••••"
              className={`w-full px-5 py-4 rounded-2xl border-2 bg-slate-50 text-slate-900 outline-none transition-all ${
                error ? 'border-red-500 ring-4 ring-red-50' : 'border-slate-100 focus:border-indigo-500 focus:bg-white'
              }`}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {error && <p className="text-red-500 text-xs font-bold mt-2 ml-1 animate-pulse">Unauthorized Credentials</p>}
          </div>

          <button 
            type="submit"
            className="w-full mt-4 bg-indigo-600 hover:bg-indigo-700 text-white font-black py-4 rounded-2xl shadow-lg shadow-indigo-500/30 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
          >
            Authenticate <UserCheck size={20} />
          </button>
        </form>
      </div>
    </main>
  );
}