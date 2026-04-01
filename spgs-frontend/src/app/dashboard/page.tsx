"use client";

import { useState, useEffect } from "react";
import axios from "axios";
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid 
} from "recharts";
import { 
  Activity, AlertOctagon, CheckCircle2, Clock, LayoutDashboard, LogOut, ShieldAlert 
} from "lucide-react";

// --- HELPER FUNCTION: Reads the security cookies we set at login ---
function getCookie(name: string) {
  if (typeof document === 'undefined') return null;
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop()?.split(';').shift() || null;
  return null;
}

export default function Dashboard() {
  const [complaints, setComplaints] = useState<any[]>([]);
  const [auditData, setAuditData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  // States to hold the current user's clearance level
  const [userRole, setUserRole] = useState<string | null>(null);
  const [userDept, setUserDept] = useState<string | null>(null);

  const handleLogout = () => {
    // Clear ALL security cookies
    document.cookie = "admin_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC;";
    document.cookie = "admin_dept=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC;";
    window.location.href = "/login"; 
  };

  // --- NEW: RESOLVE LOGIC ---
  const handleResolve = async (trackingId: string) => {
    try {
      await axios.put(`http://127.0.0.1:8000/api/v1/complaints/${trackingId}/resolve`);
      
      // Update the UI immediately without needing to refresh the page
      setComplaints(prevComplaints => 
        prevComplaints.map(c => 
          c.id === trackingId ? { ...c, status: "Resolved" } : c
        )
      );
    } catch (error) {
      alert("Failed to resolve complaint. Check backend connection.");
    }
  };

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        // 1. Identify the user from their cookies
        const role = getCookie("admin_session");
        const deptRaw = getCookie("admin_dept");
        // Decode in case the browser added %20 for spaces
        const dept = deptRaw ? decodeURIComponent(deptRaw) : null; 

        setUserRole(role);
        setUserDept(dept);

        // 2. Fetch all data
        const complaintsRes = await axios.get("http://127.0.0.1:8000/api/v1/complaints");
        let allComplaints = complaintsRes.data.data;

        // --- 3. THE RBAC FILTER (Role-Based Access Control) ---
        // If they are a Department Head, throw away any tickets that aren't theirs!
        if (role === "DEPT_HEAD" && dept) {
          allComplaints = allComplaints.filter((c: any) => c.category === dept);
        }
        setComplaints(allComplaints);

        // 4. Fetch the Audit Data
        const auditRes = await axios.post("http://127.0.0.1:8000/api/v1/admin/run-audit");
        setAuditData(auditRes.data.report);

      } catch (error) {
        console.error("Failed to fetch data", error);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
          <p className="text-lg font-bold text-slate-600 tracking-wide">Authenticating Clearance...</p>
        </div>
      </div>
    );
  }

  // --- CHART FILTERING ---
  // If Dept Head: Only show their bar. If Mayor: Show everyone.
  let chartData = [];
  if (auditData && auditData.department_bottlenecks) {
    if (userRole === "DEPT_HEAD" && userDept) {
      const shortName = userDept.split(" ")[0];
      const deptValue = auditData.department_bottlenecks[userDept] || 0;
      chartData = [{ name: shortName, Pending: deptValue }];
    } else {
      chartData = Object.keys(auditData.department_bottlenecks).map(dept => ({
        name: dept.split(" ")[0], 
        Pending: auditData.department_bottlenecks[dept]
      }));
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10 font-sans text-slate-900">
      <div className="max-w-7xl mx-auto">
        
        {/* Header */}
        <header className="mb-10 flex flex-wrap items-center gap-6">
          <div className={`p-3 rounded-2xl shadow-sm border ${userRole === 'SUPER_ADMIN' ? 'bg-indigo-600 border-indigo-700' : 'bg-white border-slate-200'}`}>
            {userRole === 'SUPER_ADMIN' ? (
              <ShieldAlert className="text-white" size={28} />
            ) : (
              <LayoutDashboard className="text-indigo-600" size={28} />
            )}
          </div>
          
          <div className="flex flex-col">
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              {userRole === 'SUPER_ADMIN' ? "Mayor's Oversight Dashboard" : `${userDept} Terminal`}
            </h1>
            <p className="text-slate-500 font-medium mt-1">
              {userRole === 'SUPER_ADMIN' ? "Global Anti-Corruption & Bottleneck Tracking" : "Department Task Management"}
            </p>
          </div>

          <button 
            onClick={handleLogout}
            className="flex items-center gap-2 bg-white border border-slate-200 text-slate-500 text-[10px] uppercase tracking-widest font-bold py-2 px-4 rounded-xl hover:bg-red-50 hover:text-red-600 hover:border-red-100 transition-all shadow-sm active:scale-95 ml-auto"
          >
            <LogOut size={14} /> Logout
          </button>
        </header>

        {/* KPI Stat Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
          <StatCard title="Total Assigned" value={complaints.length} icon={<Activity size={24} className="text-blue-600" />} bg="bg-blue-50" />
          <StatCard title="Action Required" value={complaints.filter(c => c.status === "Pending").length} icon={<Clock size={24} className="text-amber-600" />} bg="bg-amber-50" />
          <StatCard title="Successfully Resolved" value={complaints.filter(c => c.status === "Resolved").length} icon={<CheckCircle2 size={24} className="text-emerald-600" />} bg="bg-emerald-50" />
          
          {/* Only the Mayor gets the global Audit Flag count */}
          {userRole === 'SUPER_ADMIN' ? (
            <StatCard title="Global Audit Flags" value={auditData?.total_delayed_flags || 0} icon={<AlertOctagon size={24} className="text-rose-600" />} bg="bg-rose-50" textClass="text-rose-700" />
          ) : (
            <StatCard title="High Priority Tasks" value={complaints.filter(c => c.urgency_score >= 4).length} icon={<AlertOctagon size={24} className="text-rose-600" />} bg="bg-rose-50" textClass="text-rose-700" />
          )}
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Chart Section */}
          <div className="lg:col-span-2 bg-white p-8 rounded-3xl shadow-sm border border-slate-200">
            <div className="mb-6">
              <h2 className="text-xl font-extrabold text-slate-800">
                {userRole === 'SUPER_ADMIN' ? "Department Bottlenecks" : "Queue Volume"}
              </h2>
              <p className="text-sm text-slate-500">Live AI distribution of pending tasks</p>
            </div>
            <div className="h-[350px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 20, right: 0, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="name" stroke="#64748b" fontSize={13} tickLine={false} axisLine={false} dy={10} />
                  <YAxis stroke="#64748b" fontSize={13} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip 
                    cursor={{fill: '#f8fafc'}} 
                    contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontWeight: 'bold'}} 
                  />
                  <Bar dataKey="Pending" fill="#4f46e5" radius={[6, 6, 0, 0]} barSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Live Feed Section */}
          <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200 flex flex-col">
            <div className="mb-6 flex justify-between items-center">
              <h2 className="text-xl font-extrabold text-slate-800">Assigned Feed</h2>
              <span className="flex h-3 w-3 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
              </span>
            </div>
            
            <div className="overflow-y-auto pr-4 h-[350px] space-y-5 custom-scrollbar">
              {complaints.map((complaint) => (
                <div key={complaint.id} className={`group relative pl-4 border-l-2 transition-colors ${complaint.status === 'Resolved' ? 'border-emerald-500 opacity-60' : 'border-slate-100 hover:border-indigo-500'}`}>
                  
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold font-mono text-slate-400">{complaint.id.split('-')[1]}</span>
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md transition-colors ${complaint.urgency_score >= 4 && complaint.status !== 'Resolved' ? 'bg-red-50 text-red-600' : 'bg-slate-100 text-slate-600'}`}>
                        Urgency: {complaint.urgency_score}/5
                      </span>
                      {/* Show a resolved badge if it's done */}
                      {complaint.status === 'Resolved' && (
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md bg-emerald-100 text-emerald-700 flex items-center gap-1">
                          <CheckCircle2 size={12}/> Resolved
                        </span>
                      )}
                    </div>

                    {/* THE RESOLVE BUTTON: Only show if user is a DEPT_HEAD and ticket is Pending */}
                    {userRole === 'DEPT_HEAD' && complaint.status !== 'Resolved' && (
                      <button 
                        onClick={() => handleResolve(complaint.id)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity bg-indigo-50 text-indigo-600 hover:bg-indigo-600 hover:text-white text-[10px] font-black uppercase tracking-wider px-3 py-1.5 rounded-lg border border-indigo-100 hover:border-indigo-600 shadow-sm"
                      >
                        Mark Resolved
                      </button>
                    )}
                  </div>
                  
                  <p className={`text-sm leading-relaxed line-clamp-3 ${complaint.status === 'Resolved' ? 'text-slate-400 line-through' : 'text-slate-700'}`}>
                    {complaint.text}
                  </p>
                </div>
              ))}
              {complaints.length === 0 && (
                <p className="text-slate-400 text-sm italic text-center mt-20">Queue is currently empty...</p>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, bg, textClass = "text-slate-800" }: any) {
  return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 flex items-center gap-5 cursor-default">
      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${bg}`}>
        {icon}
      </div>
      <div>
        <h3 className="text-sm font-bold text-slate-400 mb-1">{title}</h3>
        <p className={`text-3xl font-black ${textClass}`}>{value}</p>
      </div>
    </div>
  );
}