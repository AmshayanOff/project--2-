import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Wrench, LogOut, Users, Car, AlertTriangle, CreditCard, Star,
  Search, MoreVertical, CheckCircle, XCircle, Clock, TrendingUp
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getAdminOverview, getAdminUsers, getAdminRequests, updateAdminUserStatus, getAdminPayments } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import BottomNav from "@/components/BottomNav";
import AccountTab from "@/components/AccountTab";
import ProfileView from "@/components/ProfileView";
import AdminRatingsView from "@/components/AdminRatingsView";

type Tab = "overview" | "users" | "requests" | "payments" | "ratings";

const AdminDashboard = () => {
  const [tab, setTab] = useState<Tab>("overview");
  const [search, setSearch] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [globalTab, setGlobalTab] = useState<"home" | "activities" | "payments" | "notification" | "account">("home");
  const [showProfile, setShowProfile] = useState(false);
  const userJson = localStorage.getItem("mechalert_user");
  const user = userJson ? JSON.parse(userJson) : null;

  const { data: overview, isLoading: loadingOverview } = useQuery<any>({
    queryKey: ["adminOverview"],
    queryFn: getAdminOverview,
  });

  const { data: userData, isLoading: loadingUsers } = useQuery<{ users: any[] }>({
    queryKey: ["adminUsers"],
    queryFn: () => getAdminUsers(),
  });

  const { data: requestData, isLoading: loadingRequests } = useQuery<{ requests: any[] }>({
    queryKey: ["adminRequests"],
    queryFn: getAdminRequests,
  });

  const { data: paymentData, isLoading: loadingPayments } = useQuery<{ payments: any[] }>({
    queryKey: ["adminPayments"],
    queryFn: getAdminPayments,
  });

  const { data: ratingsData, isLoading: loadingRatings } = useQuery<any>({
    queryKey: ["adminRatings"],
    queryFn: async () => {
      const token = localStorage.getItem("mechalert_token");
      const [ratingsRes, statsRes] = await Promise.all([
        fetch("http://localhost:4000/api/admin/ratings", {
          headers: { Authorization: `Bearer ${token}` }
        }),
        fetch("http://localhost:4000/api/admin/ratings/stats", {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);
      const ratings = await ratingsRes.json();
      const stats = await statsRes.json();
      return { ...ratings, ...stats };
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ userId, status }: { userId: string; status: string }) => updateAdminUserStatus(userId, status),
    onSuccess: () => {
      toast({ title: "Updated", description: "User status has been updated." });
      queryClient.invalidateQueries({ queryKey: ["adminUsers"] });
      queryClient.invalidateQueries({ queryKey: ["adminOverview"] });
    },
  });

  const stats = [
    { label: "Total Users", value: overview?.totalUsers || "0", icon: Users, change: "+0%" },
    { label: "Active Mechanics", value: overview?.activeMechanics || "0", icon: Wrench, change: "+0%" },
    { label: "Requests Today", value: overview?.requestsToday || "0", icon: AlertTriangle, change: "+0%" },
    { label: "Revenue", value: `Rs ${overview?.revenue?.toLocaleString() || "0"}`, icon: CreditCard, change: "+0%" },
  ];

  const filteredUsers = (userData?.users || []).filter(
    (u) =>
      u.name?.toLowerCase().includes(search.toLowerCase()) ||
      u.email?.toLowerCase().includes(search.toLowerCase()) ||
      u.role?.toLowerCase().includes(search.toLowerCase()) ||
      u.specialization?.toLowerCase().includes(search.toLowerCase())
  );

  const handleLogout = () => {
    localStorage.removeItem("mechalert_user");
    localStorage.removeItem("mechalert_token");
    window.location.href = "/login";
  };

  const updateStatus = (userId: string, currentStatus: string) => {
    const next = currentStatus === "active" ? "suspended" : "active";
    statusMutation.mutate({ userId, status: next });
  };

  return (
    <div className="min-h-screen bg-mesh selection:bg-primary/20 font-display">
      <header className="glass border-b border-white/10 px-8 py-4 flex items-center justify-between sticky top-0 z-50 backdrop-blur-3xl">
        <div className="flex items-center gap-4 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-xl shadow-primary/20 group-hover:rotate-12 transition-all duration-700">
            <Wrench className="w-5 h-5 text-white animate-float" />
          </div>
          <span className="font-display font-extrabold text-xl tracking-tighter text-gradient uppercase">C_Core</span>
        </div>
        <div className="flex items-center gap-6">
          <div className="hidden md:flex items-center gap-3 px-4 py-2 rounded-full bg-white/5 border border-white/10">
            <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
            <span className="text-[8px] font-extrabold uppercase tracking-[0.3em] text-success/70">SECURED</span>
          </div>
          <Button variant="ghost" size="icon" onClick={handleLogout} className="rounded-xl w-10 h-10 hover:bg-destructive/10 hover:text-destructive group transition-all">
            <LogOut className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-6 py-10 max-w-7xl animate-in fade-in slide-in-from-bottom-5 duration-700 pb-28">
        {showProfile && (
          <div className="fixed inset-0 z-[100] glass-3d animate-3d-attract">
            <ProfileView 
              user={user} 
              onBack={() => setShowProfile(false)} 
              onLogout={handleLogout} 
            />
          </div>
        )}

        {globalTab === "home" && (
          <>
        {/* Tabs */}
        <div className="flex gap-2 bg-white/5 border border-white/10 rounded-[1.5rem] p-1.5 mb-10 overflow-x-auto scrollbar-hide shadow-inner">
          {(["overview", "users", "requests", "payments", "ratings"] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-8 py-3 text-[9px] font-extrabold uppercase tracking-[0.3em] rounded-2xl transition-all whitespace-nowrap flex items-center gap-2 ${tab === t ? "bg-primary text-white shadow-xl shadow-primary/20" : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                }`}
            >
              {t === "ratings" && <Star className="w-4 h-4" />}
              {t}
            </button>
          ))}
        </div>

        {/* Overview */}
        {tab === "overview" && (
          <div className="space-y-8">
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {stats.map((stat) => (
                <div key={stat.label} className="glass rounded-[2rem] p-8 neo-shadow hover:scale-[1.02] transition-all group border-white/10 shadow-xl">
                  <div className="flex items-center justify-between mb-6">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center group-hover:rotate-12 transition-transform shadow-lg shadow-primary/5">
                      <stat.icon className="w-6 h-6 text-primary" />
                    </div>
                    <span className="text-[8px] font-extrabold text-success tracking-[0.1em] bg-success/10 px-2 py-0.5 rounded-full">{stat.change}</span>
                  </div>
                  <p className="font-display text-2xl font-extrabold text-foreground tracking-tight leading-none mb-2">{stat.value}</p>
                  <p className="text-[8px] font-extrabold text-muted-foreground uppercase tracking-[0.3em] leading-none opacity-60 group-hover:text-primary transition-colors">{stat.label}</p>
                </div>
              ))}
            </div>

            <div className="glass rounded-xl p-6">
              <h3 className="font-display text-lg font-semibold text-foreground mb-4">Recent System Log</h3>
              <div className="space-y-3">
                {overview?.recentActivity?.length > 0 ? (
                  overview.recentActivity.map((activity: any, i: number) => (
                    <div key={i} className="flex items-center gap-3 py-2 border-b border-border last:border-0">
                      <p className="text-sm text-foreground flex-1">{activity.text}</p>
                      <span className="text-xs text-muted-foreground">{activity.time}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">No recent activity recorded.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Users */}
        {tab === "users" && (
          <div className="space-y-8">
            <div className="relative max-w-md group">
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground group-focus-within:text-primary transition-colors" />
              <Input placeholder="Scan personnel ledger..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-14 h-16 bg-white/5 border-white/10 rounded-2xl text-base font-bold placeholder:font-black placeholder:uppercase placeholder:text-[10px] placeholder:tracking-widest" />
            </div>
            <div className="glass rounded-[2.5rem] overflow-hidden neo-shadow">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/10 bg-white/5 text-left">
                      <th className="p-6 font-black text-[10px] uppercase tracking-widest text-primary">Operational Name</th>
                      <th className="p-6 font-black text-[10px] uppercase tracking-widest text-primary">Designation</th>
                      <th className="p-6 font-black text-[10px] uppercase tracking-widest text-primary">Division</th>
                      <th className="p-6 font-black text-[10px] uppercase tracking-widest text-primary">Uplink Address</th>
                      <th className="p-6 font-black text-[10px] uppercase tracking-widest text-primary">Clearance</th>
                      <th className="p-6 font-black text-[10px] uppercase tracking-widest text-primary text-right">Overrides</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.length === 0 ? (
                      <tr><td colSpan={6} className="p-20 text-center font-black uppercase text-xs tracking-widest opacity-30">No matching personnel in ledger.</td></tr>
                    ) : filteredUsers.map((user) => (
                      <tr key={user._id} className="border-b border-white/5 last:border-0 hover:bg-white/5 transition-colors group/row">
                        <td className="p-6 font-bold text-foreground text-base tracking-tight">{user.name}</td>
                        <td className="p-6">
                          <span className="text-[10px] font-black uppercase px-3 py-1 bg-secondary rounded-full border border-white/10">{user.role}</span>
                        </td>
                        <td className="p-6 transition-colors font-bold text-muted-foreground">{user.specialization || "—"}</td>
                        <td className="p-6 text-muted-foreground font-mono text-xs">{user.email}</td>
                        <td className="p-6">
                          <span className={`text-[10px] font-black px-4 py-1.5 rounded-full capitalize tracking-widest ${user.status === "active" ? "bg-success/10 text-success shadow-[0_0_15px_rgba(20,184,166,0.1)]" : "bg-destructive/10 text-destructive"
                            }`}>
                            {user.status || "active"}
                          </span>
                        </td>
                        <td className="p-6 text-right">
                          <Button
                            variant="hero"
                            size="sm"
                            className={`rounded-xl h-10 px-6 text-[10px] font-black uppercase tracking-widest transition-all ${user.status === "active" ? "bg-destructive/10 text-destructive border-destructive/20 hover:bg-destructive hover:text-white" : "bg-success/10 text-success border-success/20 hover:bg-success hover:text-white"}`}
                            onClick={() => updateStatus(user._id, user.status || "active")}
                            disabled={statusMutation.isPending}
                          >
                            {user.status === "active" ? "Suspend" : "Activate"}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Requests */}
        {tab === "requests" && (
          <div className="space-y-8">
            <div className="glass rounded-[2.5rem] overflow-hidden neo-shadow">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/10 bg-white/5 text-left">
                      <th className="p-6 font-black text-[10px] uppercase tracking-widest text-primary">Signal ID</th>
                      <th className="p-6 font-black text-[10px] uppercase tracking-widest text-primary">Status Protocol</th>
                      <th className="p-6 font-black text-[10px] uppercase tracking-widest text-primary">Technical Issue</th>
                      <th className="p-6 font-black text-[10px] uppercase tracking-widest text-primary text-right">Estimate Ledger</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(requestData?.requests || []).length === 0 ? (
                      <tr><td colSpan={4} className="p-20 text-center font-black uppercase text-xs tracking-widest opacity-30">No active or historical signals recorded.</td></tr>
                    ) : requestData?.requests.map((req) => (
                      <tr key={req._id} className="border-b border-white/5 last:border-0 hover:bg-white/5 transition-colors group/row">
                        <td className="p-6 font-mono text-xs font-black tracking-widest">{req._id.slice(-8).toUpperCase()}</td>
                        <td className="p-6">
                          <span className={`text-[10px] font-black px-4 py-1.5 rounded-full capitalize tracking-widest ${req.status === "completed" ? "bg-success/10 text-success" :
                              req.status === "cancelled" ? "bg-destructive/10 text-destructive" :
                                "bg-primary/20 text-primary animate-pulse"
                            }`}>
                            {req.status}
                          </span>
                        </td>
                        <td className="p-6 text-foreground font-bold tracking-tight">{req.issue}</td>
                        <td className="p-6 font-black text-right text-base">Rs {(req.quotedAmount || 0).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Payments */}
        {tab === "payments" && (
          <div className="space-y-8">
            <div className="grid sm:grid-cols-2 gap-6">
              <div className="glass rounded-[2rem] p-8 border-l-8 border-success neo-shadow relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-success/5 rounded-full -mr-16 -mt-16 group-hover:scale-110 transition-transform" />
                <p className="text-[10px] font-black uppercase text-success tracking-widest mb-3">Total System Settlement</p>
                <p className="text-4xl font-black text-foreground tracking-tighter">Rs {overview?.revenue?.toLocaleString() || "0"}</p>
              </div>
              <div className="glass rounded-[2rem] p-8 border-l-8 border-primary neo-shadow relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mt-16 group-hover:scale-110 transition-transform" />
                <p className="text-[10px] font-black uppercase text-primary tracking-widest mb-3">Processed Transmissions</p>
                <p className="text-4xl font-black text-foreground tracking-tighter">{(paymentData?.payments || []).length}</p>
              </div>
            </div>
            <div className="glass rounded-[2.5rem] overflow-hidden neo-shadow mb-10">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/10 bg-white/5 text-left">
                      <th className="p-6 font-black text-[10px] uppercase tracking-widest text-primary">Tx ID</th>
                      <th className="p-6 font-black text-[10px] uppercase tracking-widest text-primary">Origin (Driver)</th>
                      <th className="p-6 font-black text-[10px] uppercase tracking-widest text-primary">Destination (Tech)</th>
                      <th className="p-6 font-black text-[10px] uppercase tracking-widest text-primary">Settlement</th>
                      <th className="p-6 font-black text-[10px] uppercase tracking-widest text-primary text-right">Verification</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(paymentData?.payments || []).length === 0 ? (
                      <tr><td colSpan={5} className="p-20 text-center font-black uppercase text-xs tracking-widest opacity-30">No financial records detected on network.</td></tr>
                    ) : paymentData?.payments.map((p) => (
                      <tr key={p.requestId} className="border-b border-white/5 last:border-0 hover:bg-white/5 transition-colors group/row">
                        <td className="p-6 font-mono text-xs font-black tracking-widest text-muted-foreground">{p.requestId.slice(-8).toUpperCase()}</td>
                        <td className="p-6 font-bold">{p.driverId?.name || "Global Signal"}</td>
                        <td className="p-6 font-bold">{p.mechanicId?.name || "Unit Dispatch"}</td>
                        <td className="p-6 font-black text-base text-foreground">Rs {p.amount.toLocaleString()}</td>
                        <td className="p-6 text-right">
                          <span className="text-[10px] font-black uppercase text-success bg-success/10 px-4 py-1.5 rounded-full border border-success/10 shadow-[0_0_15px_rgba(20,184,166,0.1)]">
                            VERIFIED
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Ratings */}
        {tab === "ratings" && (
          <div className="space-y-8">
            {loadingRatings ? (
              <div className="text-center py-20">
                <p className="text-muted-foreground animate-pulse">Loading ratings...</p>
              </div>
            ) : (
              <AdminRatingsView 
                ratings={ratingsData?.ratings || []} 
                stats={ratingsData?.stats}
                isLoading={loadingRatings}
              />
            )}
          </div>
        )}
          </>
        )}

        {globalTab === "activities" && (
          <div className="py-12 text-center">
            <h2 className="font-display text-3xl font-black text-foreground tracking-tighter uppercase mb-4">Activity Logs</h2>
            <div className="glass p-8 rounded-2xl max-w-2xl mx-auto neo-shadow">
              <p className="text-muted-foreground">Admin activity logs and system audits will appear here.</p>
            </div>
          </div>
        )}

        {globalTab === "notification" && (
          <div className="py-12 text-center glass p-8 rounded-2xl max-w-2xl mx-auto neo-shadow">
            <Clock className="w-16 h-16 text-muted-foreground mx-auto mb-4 animate-bounce" />
            <h3 className="text-xl font-bold mb-2">No new alerts</h3>
            <p className="text-muted-foreground">System is operating normally.</p>
          </div>
        )}

        {globalTab === "account" && (
          <div className="animate-in fade-in slide-in-from-bottom-5 duration-700">
            <AccountTab 
              onProfileClick={() => setShowProfile(true)} 
              onLogout={handleLogout} 
            />
          </div>
        )}

      </main>

      <BottomNav activeTab={globalTab} setActiveTab={setGlobalTab} />
    </div>
  );
};

export default AdminDashboard;
