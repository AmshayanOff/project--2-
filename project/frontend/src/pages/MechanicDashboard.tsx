import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Wrench, LogOut, Bell, MapPin, Clock, User, Phone,
  CheckCircle, XCircle, Navigation, Star, ToggleLeft, ToggleRight, DollarSign,
  AlertTriangle, CreditCard, Banknote, Calendar, Loader, History
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getMechanicRequests, updateMechanicRequest, setMechanicAvailability, sendMechanicMessage } from "@/lib/api";
import { useLocation } from "@/hooks/use-location";
import GoogleMap from "@/components/GoogleMap";
import ProfileView from "@/components/ProfileView";
import BottomNav from "@/components/BottomNav";
import AccountTab from "@/components/AccountTab";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

const MechanicDashboard = () => {
  const userJson = localStorage.getItem("mechalert_user");
  const user = userJson ? JSON.parse(userJson) : null;
  const mechanicId = user?.id || user?._id;

  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { latitude, longitude } = useLocation();

  const { data: requestsData, isLoading: requestsLoading } = useQuery<{ requests: any[] }>({
    queryKey: ["mechanicRequests", mechanicId],
    queryFn: () => getMechanicRequests(mechanicId!),
    enabled: Boolean(mechanicId),
    refetchInterval: 5000,
  });

  const requests: any[] = requestsData?.requests || [];

  const [isAvailable, setIsAvailable] = useState(user?.available ?? true);
  const [quotedAmount, setQuotedAmount] = useState<string>("");
  const [showProfile, setShowProfile] = useState(false);
  const [activeTab, setActiveTab] = useState<"home" | "activities" | "payments" | "notification" | "account">("home");
  const [showETADialog, setShowETADialog] = useState(false);
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
  const [etaValue, setEtaValue] = useState("15-20 mins");
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [notifications, setNotifications] = useState<any[]>(() => {
    const saved = localStorage.getItem("mech_notifications_" + mechanicId);
    return saved ? JSON.parse(saved) : [];
  });
  const [lastProcessedState, setLastProcessedState] = useState<Record<string, string>>(() => {
    const saved = localStorage.getItem("mech_processed_status_" + mechanicId);
    return saved ? JSON.parse(saved) : {};
  });
  const [lastMessageCounts, setLastMessageCounts] = useState<Record<string, number>>(() => {
    const saved = localStorage.getItem("mech_message_counts_" + mechanicId);
    return saved ? JSON.parse(saved) : {};
  });
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    audioRef.current = new Audio("https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3");
  }, []);

  const addNotification = (title: string, message: string, type: string) => {
    const newNotif = {
      id: Date.now().toString(),
      title,
      message,
      type,
      timestamp: new Date().toISOString(),
      read: false,
    };
    const updated = [newNotif, ...notifications].slice(0, 50);
    setNotifications(updated);
    localStorage.setItem("mech_notifications_" + mechanicId, JSON.stringify(updated));
    audioRef.current?.play().catch(() => {});
    
    toast({
      title: title,
      description: message,
    });
  };

  useEffect(() => {
    if (requests && requests.length > 0 && mechanicId) {
      const newStatusState = { ...lastProcessedState };
      const newMessageCounts = { ...lastMessageCounts };
      let anyStatusChange = false;
      let anyMessageChange = false;

      requests.forEach((req: any) => {
        const prevStatus = newStatusState[req._id];
        
        if (!prevStatus && req.status === "searching") {
            addNotification("New Emergency Signal", `A driver needs ${req.requestedSpecialization} near your location.`, "new");
        }

        if (prevStatus && prevStatus !== req.status) {
          let title = "";
          let message = "";
          
          if (req.status === "payment_sent") {
            title = "Payment Authorization Received";
            message = `Driver ${req.driverId?.name || ""} has transmitted Rs ${req.quotedAmount}. Immediate action required in Ledger.`;
          } else if (req.status === "completed") {
            title = "Mission Success / Rating Logged";
            message = `Driver has confirmed repair success. Excellence Rating: ${req.rating || 5} Stars. Mission complete.`;
          } else if (req.status === "cancelled") {
            title = "ABORT SIGNAL RECEIVED";
            message = `Driver has terminated the mission request: ${req.cancellationReason || "No reason specified."}`;
          }

          if (title) {
            addNotification(title, message, req.status);
          }
        }
        
        if (newStatusState[req._id] !== req.status) {
            newStatusState[req._id] = req.status;
            anyStatusChange = true;
        }

        // Notification for NEW messages
        const prevCount = newMessageCounts[req._id] || 0;
        const currentMessages = req.messages || [];
        if (currentMessages.length > prevCount) {
            const newMessages = currentMessages.slice(prevCount);
            newMessages.forEach((msg: any) => {
                if (msg.role === "driver") {
                    addNotification("New Message from Driver", msg.text, "message");
                }
            });
            newMessageCounts[req._id] = currentMessages.length;
            anyMessageChange = true;
        }
      });

      if (anyStatusChange) {
          setLastProcessedState(newStatusState);
          localStorage.setItem("mech_processed_status_" + mechanicId, JSON.stringify(newStatusState));
      }
      if (anyMessageChange) {
          setLastMessageCounts(newMessageCounts);
          localStorage.setItem("mech_message_counts_" + mechanicId, JSON.stringify(newMessageCounts));
      }
    }
  }, [requests, mechanicId]);

  const unreadCount = notifications.filter(n => !n.read).length;

  const markNotificationsRead = () => {
    const updated = notifications.map(n => ({ ...n, read: true }));
    setNotifications(updated);
    localStorage.setItem("mech_notifications_" + mechanicId, JSON.stringify(updated));
  };

  const messageMutation = useMutation({
    mutationFn: ({ requestId, text }: { requestId: string; text: string }) =>
        sendMechanicMessage(mechanicId!, requestId, text),
    onSuccess: () => {
        toast({ title: "Signal Sent", description: "Your message has been broadcasted to the driver." });
        queryClient.invalidateQueries({ queryKey: ["mechanicRequests", mechanicId] });
    }
  });

  const handleSendMessage = (requestId: string) => {
     const text = prompt("Enter alert message to send to driver:");
     if (text) {
         messageMutation.mutate({ requestId, text });
     }
  };

  const availabilityMutation = useMutation({
    mutationFn: (available: boolean) => setMechanicAvailability(mechanicId!, available),
    onSuccess: (_, available) => {
      setIsAvailable(available);
      const userObj = JSON.parse(localStorage.getItem("mechalert_user") || "{}");
      userObj.available = available;
      localStorage.setItem("mechalert_user", JSON.stringify(userObj));
      toast({ title: available ? "System Online" : "System Offline", description: "GPS tracking updated." });
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ requestId, status, quotedAmount, mechanicLocation, eta, reason }: { requestId: string; status: string; quotedAmount?: number; mechanicLocation?: string; eta?: string; reason?: string }) =>
      updateMechanicRequest(mechanicId!, requestId, status, quotedAmount, mechanicLocation, eta, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["mechanicRequests", mechanicId] });
      setShowETADialog(false);
      setShowCancelDialog(false);
    },
  });

  const toggleAvailability = () => {
    availabilityMutation.mutate(!isAvailable);
  };

  const mechanicLocation = latitude && longitude ? `${latitude.toFixed(6)},${longitude.toFixed(6)}` : undefined;

  const updateStatus = (id: string, status: string, amount?: number, eta?: string, reason?: string) => {
    updateStatusMutation.mutate({ requestId: id, status, quotedAmount: amount, mechanicLocation, eta, reason });
    if (status === "accepted") toast({ title: "Inbound Dispatch", description: `Intercepting signal. ETA: ${eta}` });
    if (status === "arrived") toast({ title: "On Scene", description: "Commencing diagnosis." });
    if (status === "quoted") toast({ title: "Quote Broadcasted", description: `Financial request of Rs ${amount} sent.` });
    if (status === "repairing") toast({ title: "Operation Underway", description: "Repairing vehicle systems." });
    if (status === "payment_pending") toast({ title: "Repair Finished", description: "Waiting for driver confirmation." });
    if (status === "completed") toast({ title: "Objective Cleared", description: "Service record finalized." });
    if (status === "cancelled") toast({ title: "Mission Aborted", description: "Request cancelled.", variant: "destructive" });
  };

  const handleLogout = () => {
    localStorage.removeItem("mechalert_user");
    localStorage.removeItem("mechalert_token");
    window.location.href = "/login";
  };

  const pendingCount = requests.filter((r) => r.status === "searching").length;
  const prevPendingCount = useRef(pendingCount);

  useEffect(() => {
    if (pendingCount > prevPendingCount.current && isAvailable) {
      toast({
        title: "INCOMING ALERT!",
        description: `${pendingCount} new emergency signal(s) nearby.`,
        className: "bg-emergency text-emergency-foreground font-black",
      });
      const audio = new Audio("https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3");
      audio.play().catch(() => { });
    }
    prevPendingCount.current = pendingCount;
  }, [pendingCount, isAvailable]);

  const totalJobsToday = requests
    .filter(r => r.status === 'completed' && new Date(r.timestamp).toDateString() === new Date().toDateString()).length;

  const totalEarningsToday = requests
    .filter(r => (r.status === 'completed' || r.status === 'payment_accepted' || r.status === 'repairing') && new Date(r.timestamp).toDateString() === new Date().toDateString())
    .reduce((acc, r) => acc + (r.payment || r.quotedAmount || 0), 0);

  return (
    <div className="min-h-screen bg-mesh selection:bg-primary/20 font-display">
      <header className="glass border-b border-white/10 px-8 py-4 flex items-center justify-between sticky top-0 z-50 backdrop-blur-3xl">
        <div className="flex items-center gap-4 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-xl shadow-primary/20 group-hover:rotate-12 transition-all duration-700">
            <Wrench className="w-5 h-5 text-white animate-float" />
          </div>
          <span className="font-display font-extrabold text-xl tracking-tighter text-gradient leading-none uppercase">U_Ops</span>
        </div>
        <div className="flex items-center gap-6">
          <div className="hidden md:flex items-center gap-3 px-4 py-2 rounded-full bg-white/5 border border-white/10">
            <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
            <span className="text-[8px] font-extrabold uppercase tracking-[0.3em] text-success/70">Uplink: Active</span>
          </div>
          <div className="relative cursor-pointer group p-2 rounded-xl hover:bg-white/5 transition-all">
            <Bell className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
            {pendingCount > 0 && (
              <span className="absolute top-1 right-1 w-5 h-5 rounded-full bg-emergency text-white text-[9px] flex items-center justify-center font-extrabold ring-2 ring-background">
                {pendingCount}
              </span>
            )}
          </div>
          <Button variant="ghost" size="icon" onClick={handleLogout} className="rounded-xl w-10 h-10 hover:bg-destructive/10 hover:text-destructive group transition-all">
            <LogOut className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-6 py-12 max-w-7xl animate-in fade-in slide-in-from-bottom-5 duration-700 relative">
        {showProfile && (
          <div className="fixed inset-0 z-[100] glass-3d animate-3d-attract">
            <ProfileView 
              user={user} 
              onBack={() => setShowProfile(false)} 
              onLogout={handleLogout} 
            />
          </div>
        )}
        <div className="glass rounded-[3rem] p-10 mb-12 relative overflow-hidden group hover:shadow-primary/5 transition-all duration-700">
          <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full -mr-48 -mt-48 blur-3xl group-hover:scale-110 transition-transform duration-1000" />
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-10 relative z-10">
            <div className="flex items-center gap-8">
              <div className="relative">
                <div className="absolute -inset-4 bg-gradient-to-r from-primary to-accent rounded-full blur-xl opacity-20 animate-pulse" />
                <div 
                  className="cursor-pointer w-24 h-24 rounded-[2rem] bg-gradient-to-br from-white/10 to-white/5 flex items-center justify-center border border-white/20 shadow-2xl relative z-10 group-hover:rotate-6 transition-transform duration-500"
                  onClick={() => setActiveTab("account")}
                >
                  <User className="w-12 h-12 text-primary" />
                </div>
              </div>
              <div className="space-y-2">
                <h1 className="font-display text-4xl font-black tracking-tighter text-foreground uppercase leading-none group-hover:translate-x-1 transition-transform">{user?.name}</h1>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-xs font-black text-muted-foreground uppercase tracking-[0.2em]">{user?.workshop}</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-primary/40" />
                  <span className="text-xs font-black text-primary uppercase tracking-[0.2em]">{user?.specialization}</span>
                </div>
                <div className="flex items-center gap-4 mt-4">
                  <div className="flex items-center gap-1.5 bg-warning/10 px-4 py-1.5 rounded-2xl border border-warning/10">
                    <Star className="w-3 h-3 text-warning fill-warning" />
                    <span className="text-xs font-black text-warning">
                      {(user?.averageRating || 0).toFixed(1)}
                    </span>
                  </div>
                  <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest pl-2 border-l border-white/10">{user?.totalRatings || 0} FIELD RATINGS</span>
                </div>
              </div>
            </div>

            <div className="flex items-center pr-6 border-t md:border-t-0 md:border-l border-white/10 pt-10 md:pt-0 md:pl-12">
              <div className="text-center group/avail">
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.4em] mb-4 group-hover/avail:text-primary transition-colors">Availability Channel</p>
                <button onClick={toggleAvailability} className="flex flex-col items-center gap-2 transition-all active:scale-95 group/toggle">
                  {isAvailable ?
                    <ToggleRight className="w-20 h-20 text-success drop-shadow-[0_0_15px_rgba(20,184,166,0.3)]" /> :
                    <ToggleLeft className="w-20 h-20 text-muted-foreground opacity-30" />
                  }
                  <span className={`text-[10px] font-black uppercase tracking-[0.2em] ${isAvailable ? "text-success" : "text-muted-foreground opacity-50"}`}>
                    {isAvailable ? "SIGNAL BROADCASTING" : "SIGNAL MASKED"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {activeTab === "home" && (
          <>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {[
            { label: "Resolved", value: totalJobsToday.toString(), icon: Wrench, color: "text-primary", bg: "bg-primary/10" },
            { label: "Earnings", value: `Rs ${totalEarningsToday}`, icon: DollarSign, color: "text-success", bg: "bg-success/10" },
            { label: "Efficiency", value: (user?.averageRating || 0).toFixed(1), icon: Star, color: "text-warning", bg: "bg-warning/10" },
            { label: "Radius", value: "25KM", icon: MapPin, color: "text-accent", bg: "bg-accent/10" },
          ].map((stat) => (
            <div key={stat.label} className="glass rounded-[2rem] p-8 border-white/10 hover:border-primary/20 transition-all hover:bg-white/5 group/stat neo-shadow hover:translate-y-[-4px]">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-6 shadow-lg ${stat.bg} ${stat.color} group-hover/stat:rotate-12 transition-transform duration-700`}>
                <stat.icon className="w-6 h-6" />
              </div>
              <p className="font-display text-2xl font-extrabold text-foreground tracking-tight leading-none mb-2 group-hover/stat:scale-105 transition-transform origin-left">{stat.value}</p>
              <p className="text-[8px] font-extrabold text-muted-foreground uppercase tracking-[0.3em] group-hover/stat:text-primary transition-colors leading-none">{stat.label}</p>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between mb-10">
          <div className="space-y-1">
            <h2 className="font-display text-3xl font-black text-foreground tracking-tighter uppercase leading-none">Emergency Transmissions</h2>
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Global Dispatch Monitoring</p>
          </div>
          <Badge className="bg-white/5 text-muted-foreground border-white/10 font-black px-6 py-2 rounded-2xl text-[10px] tracking-[0.2em]">{requests.length} SIGNALS FOUND</Badge>
        </div>

        <div className="space-y-6">
          {requests.length === 0 ? (
            <div className="py-24 text-center glass rounded-3xl border-2 border-dashed border-border/20 bg-secondary/5">
              <AlertTriangle className="w-12 h-12 text-muted-foreground/20 mx-auto mb-6 animate-pulse" />
              <p className="text-muted-foreground font-black text-xs uppercase tracking-[.3em] animate-pulse">Scanning nearby encrypted frequencies...</p>
            </div>
          ) : requests.map((req) => (
            <div key={req._id} className={`glass rounded-[1.5rem] p-0 overflow-hidden transition-all duration-500 neo-shadow border-2 ${req.status === "searching" ? "border-primary/40 animate-in zoom-in-95" : "border-white/10"} group/req hover:bg-white/5`}>
              <div className="p-5">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-4">
                  <div className="space-y-3 flex-1">
                    <div className="flex items-center gap-4">
                      <p className="font-black text-xl uppercase tracking-tighter leading-none group-hover/req:translate-x-1 transition-transform">{req.driverId?.name || "ENCRYPTED SIGNAL"}</p>
                      <Badge className={`px-4 py-1.5 text-[9px] tracking-widest rounded-xl ring-2 ring-white/5 ${req.status === 'searching' ? 'bg-emergency text-white animate-pulse' : 'bg-primary text-white'}`}>
                        {req.status.toUpperCase()}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <span className="text-[9px] bg-primary/10 text-primary px-3 py-1 rounded-lg font-black uppercase tracking-widest border border-primary/20">
                        DIV: {req.requestedSpecialization}
                      </span>
                      <span className="text-[9px] bg-white/5 text-muted-foreground px-3 py-1 rounded-lg font-black uppercase tracking-widest border border-white/10 italic opacity-70">
                        UNIT: {req.driverId?.vehicle}
                      </span>
                    </div>
                  </div>
                  <div className="lg:text-right bg-white/5 p-3 rounded-xl border border-white/10 lg:w-36 shadow-inner">
                    <p className="text-[8px] text-primary uppercase font-black tracking-widest mb-1 leading-none">Alert Time</p>
                    <p className="text-lg font-mono font-black tracking-tighter text-foreground leading-none">{new Date(req.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                  </div>
                </div>
                <p className="text-xs font-bold text-foreground/80 leading-snug italic border-l-2 border-primary/40 pl-4 py-1.5 bg-white/5 rounded-r-lg mb-4">"{req.issue}"</p>

                <div className="flex flex-wrap gap-6 text-[9px] text-muted-foreground/70 mb-5 border-t border-white/10 pt-4 uppercase font-black tracking-widest">
                  <span className="flex items-center gap-2.5 group/coord cursor-default">
                    <div className="w-6 h-6 rounded-md bg-primary/10 flex items-center justify-center group-hover/coord:scale-110 transition-transform">
                      <MapPin className="w-3.5 h-3.5 text-primary" />
                    </div>
                    LOC: <span className="text-foreground tracking-widest text-[9px]">{req.location.slice(0, 15)}...</span>
                  </span>
                  <span className="flex items-center gap-2.5 group/phone cursor-default">
                    <div className="w-6 h-6 rounded-md bg-success/10 flex items-center justify-center group-hover/phone:scale-110 transition-transform">
                      <Phone className="w-3.5 h-3.5 text-success" />
                    </div>
                    PH: <span className="text-foreground tracking-widest">+{req.driverId?.phone}</span>
                  </span>
                </div>

                {req.status === "searching" && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Button variant="hero" className="h-18 text-xl font-black uppercase tracking-tight shadow-xl shadow-primary/20 hover:scale-[1.01] active:scale-[0.99] transition-all" onClick={() => {
                        setSelectedRequestId(req._id);
                        setShowETADialog(true);
                    }}>
                      <CheckCircle className="w-6 h-6 mr-4" /> INTERCEPT ALERT
                    </Button>
                    <Button variant="outline" className="h-18 border-2 font-black uppercase tracking-[.2em] text-muted-foreground hover:text-destructive hover:bg-destructive/5 transition-all" onClick={() => updateStatus(req._id, "declined")}>
                      <XCircle className="w-6 h-6 mr-4" /> REJECT SIGNAL
                    </Button>
                  </div>
                )}

                {["accepted", "on_the_way", "arrived", "quoted", "payment_sent", "payment_accepted", "payment_rejected", "repairing", "payment_pending"].includes(req.status) && (
                  <div className="space-y-6 animate-in fade-in duration-700">
                    <div className="rounded-[1.5rem] overflow-hidden h-[160px] bg-secondary border border-border shadow-inner relative group">
                      <GoogleMap latitude={Number(req.location.split(",")[0])} longitude={Number(req.location.split(",")[1])} />
                    </div>

                    <div className="flex flex-col gap-6">
                      <div className="flex flex-wrap gap-4">
                        {req.status === "accepted" && (
                          <>
                          <Button variant="hero" className="h-12 px-6 shadow-lg uppercase font-black text-xs" onClick={() => updateStatus(req._id, "on_the_way")}>
                            <Navigation className="w-4 h-4 mr-2" /> INITIATE TRANSIT
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="h-12 flex-1 rounded-xl font-bold uppercase tracking-widest text-[9px] border-white/10"
                            onClick={() => handleSendMessage(req._id)}
                        >
                            <Bell className="w-3 h-3 mr-2" /> Alert Driver
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="h-12 flex-1 rounded-xl font-bold uppercase tracking-widest text-[9px] border-white/10 text-destructive hover:bg-destructive/10"
                          onClick={() => {
                            setSelectedRequestId(req._id);
                            setShowCancelDialog(true);
                          }}
                        >
                          <XCircle className="w-3 h-3 mr-2" /> Abort
                        </Button>
                          </>
                        )}
                        {req.status === "on_the_way" && (
                          <Button variant="hero" className="h-12 px-8 bg-success hover:bg-success/90 shadow-lg shadow-success/10 uppercase font-black text-sm" onClick={() => updateStatus(req._id, "arrived")}>
                            <MapPin className="w-4 h-4 mr-2" /> CONFIRM ARRIVAL
                          </Button>
                        )}
                      </div>

                      {req.status === "arrived" && (
                        <div className="w-full flex flex-col md:flex-row items-center gap-4 p-5 bg-primary/5 rounded-[1.5rem] border border-primary/10 border-dashed animate-in slide-in-from-bottom-5">
                          <div className="flex-1 space-y-3">
                            <div className="space-y-0.5">
                              <p className="text-[9px] font-black uppercase text-primary tracking-widest">Field Diagnosis Complete</p>
                              <p className="text-xs font-bold text-muted-foreground uppercase">Commence vehicle stabilization operations.</p>
                            </div>
                            <div className="flex items-center gap-3">
                              <div className="relative">
                                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                                <Input
                                  type="number"
                                  placeholder="0.00"
                                  className="pl-8 h-10 w-28 font-bold text-sm"
                                  value={quotedAmount}
                                  onChange={(e) => setQuotedAmount(e.target.value)}
                                />
                              </div>
                              <Button variant="outline" className="h-10 border text-[10px] uppercase font-black px-4" onClick={() => {
                                if (!quotedAmount) return toast({ title: "Quote Required", description: "Set a price before broadcast." });
                                updateStatus(req._id, "quoted", Number(quotedAmount));
                                setQuotedAmount("");
                              }}>
                                Broadcast Quote
                              </Button>
                            </div>
                          </div>
                        </div>
                      )}

                      {req.status === "quoted" && (
                        <div className="w-full flex items-center justify-between p-5 bg-warning/5 rounded-[1.5rem] border border-warning/10 border-dashed animate-pulse">
                          <div className="space-y-0.5">
                            <p className="text-[9px] font-black uppercase text-warning tracking-widest">Quote Pending Approval</p>
                            <p className="text-xs font-bold text-muted-foreground uppercase">Waiting for driver to authorize Rs {req.quotedAmount}</p>
                          </div>
                          <Clock className="w-5 h-5 text-warning opacity-50" />
                        </div>
                      )}

                      {req.status === "payment_sent" && (
                        <div className="w-full flex flex-col items-center justify-center p-6 bg-success/5 rounded-[1.5rem] border border-success/20 border-dashed animate-in zoom-in-95">
                          <div className="text-center space-y-3">
                            <div className="w-12 h-12 bg-success/20 rounded-full flex items-center justify-center mx-auto">
                                <DollarSign className="w-6 h-6 text-success" />
                            </div>
                            <h3 className="text-sm font-black text-foreground uppercase tracking-tight">Payment Initiated!</h3>
                            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest max-w-xs">Authorized Rs {req.quotedAmount} via {req.paymentMethod}. Verify in ledger.</p>
                            <Button 
                                variant="hero" 
                                size="sm"
                                className="mt-2 h-9 px-6 bg-success shadow-md shadow-success/20 text-[10px] items-center"
                                onClick={() => setActiveTab("payments")}
                            >
                                VIEW LEDGER
                            </Button>
                          </div>
                        </div>
                      )}

                      {req.status === "payment_accepted" && (
                        <div className="w-full flex items-center justify-between p-5 bg-success/5 rounded-[1.5rem] border border-success/10 border-dashed">
                          <div className="space-y-0.5">
                            <p className="text-[9px] font-black uppercase text-success tracking-widest">Payment Secured</p>
                            <p className="text-xs font-bold text-muted-foreground uppercase">Authorization complete. Ready for operation.</p>
                          </div>
                          <Button 
                            variant="hero" 
                            size="sm"
                            className="h-10 px-6 shadow-md uppercase font-black text-[10px]"
                            onClick={() => updateStatus(req._id, "repairing")}
                          >
                            <Wrench className="w-3.5 h-3.5 mr-2" /> Start Repair
                          </Button>
                        </div>
                      )}

                      {req.status === "payment_rejected" && (
                        <div className="w-full flex items-center justify-between p-8 bg-destructive/5 rounded-[2rem] border-2 border-destructive/10 border-dashed">
                          <div className="space-y-1">
                            <p className="text-[10px] font-black uppercase text-destructive tracking-[.3em]">Payment Disputed</p>
                            <p className="text-sm font-bold text-muted-foreground uppercase">Wait for driver to rectify transaction or contact field op.</p>
                          </div>
                          <XCircle className="w-8 h-8 text-destructive opacity-50" />
                        </div>
                      )}

                      {req.status === "repairing" && (
                        <Button variant="hero" className="h-14 w-full text-sm bg-success hover:bg-success/90 shadow-lg shadow-success/20 font-black uppercase tracking-widest animate-pulse" onClick={() => updateStatus(req._id, "payment_pending")}>
                          <CheckCircle className="w-5 h-5 mr-3" /> FINISH REPAIR & LOG
                        </Button>
                      )}

                      {req.status === "payment_pending" && (
                        <div className="w-full flex items-center justify-between p-5 bg-primary/5 rounded-[1.5rem] border border-primary/10 border-dashed">
                          <div className="space-y-0.5">
                            <p className="text-[9px] font-black uppercase text-primary tracking-widest">Repair Completed</p>
                            <p className="text-xs font-bold text-muted-foreground uppercase">Waiting for driver confirmation.</p>
                          </div>
                          <Loader className="w-4 h-4 text-primary animate-spin" />
                        </div>
                      )}
                      <div className="flex flex-wrap gap-4 mt-6 pt-6 border-t border-white/5">
                        <Button 
                            variant="outline" 
                            size="sm" 
                            className="flex-1 rounded-xl font-bold uppercase tracking-widest text-[9px] border-white/10"
                            onClick={() => handleSendMessage(req._id)}
                        >
                            <Bell className="w-3 h-3 mr-2" /> Alert Driver
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
          </>
        )}

        {activeTab === "payments" && (
          <div className="space-y-10 animate-in fade-in slide-in-from-bottom-5 duration-700">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <h2 className="font-display text-3xl font-black text-foreground tracking-tighter uppercase leading-none text-gradient">Financial Ledger</h2>
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Awaiting Authorization • Secure Settlements</p>
              </div>
              <div className="glass px-6 py-2 rounded-2xl border border-white/10 flex items-center gap-3">
                <span className="w-2 h-2 rounded-full bg-warning animate-pulse" />
                <span className="text-[10px] font-black uppercase text-warning tracking-widest">Live Ledger</span>
              </div>
            </div>

            {requests.filter(r => r.status === "payment_sent").length === 0 && requests.filter(r => ["payment_accepted", "repairing", "completed"].includes(r.status)).length === 0 ? (
              <div className="py-32 text-center glass rounded-[3rem] border-2 border-dashed border-white/5 relative overflow-hidden group">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-accent/5 opacity-0 group-hover:opacity-100 transition-opacity duration-1000" />
                <DollarSign className="w-20 h-20 text-muted-foreground/10 mx-auto mb-6 group-hover:rotate-12 transition-transform duration-700" />
                <p className="text-muted-foreground font-black text-[10px] uppercase tracking-[.4em] relative z-10">No financial activity on network</p>
              </div>
            ) : (
              <div className="space-y-12">
                {/* PENDING SETTLEMENTS */}
                {requests.filter(r => r.status === "payment_sent").length > 0 && (
                  <div className="space-y-6">
                    <h3 className="text-[10px] font-black uppercase text-warning tracking-[.4em] pl-6">Live Transmissions</h3>
                    <div className="grid gap-6">
                      {requests.filter(r => r.status === "payment_sent").map((req) => (
                        <div key={req._id} className="glass rounded-[3rem] p-10 border border-white/10 neo-shadow relative group overflow-hidden">
                          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full -mr-32 -mt-32 blur-3xl group-hover:scale-110 transition-transform duration-1000" />
                          <div className="flex flex-col lg:flex-row items-center justify-between gap-10 relative z-10">
                            <div className="flex items-center gap-8">
                              <div className="w-20 h-20 rounded-[2rem] bg-success/10 flex items-center justify-center border border-success/20 shadow-xl group-hover:scale-110 transition-transform duration-500 text-success">
                                <DollarSign className="w-10 h-10" />
                              </div>
                              <div className="space-y-2">
                                <p className="text-[10px] font-black text-primary uppercase tracking-[.3em]">Pending Settlement</p>
                                <h3 className="text-3xl font-black text-foreground tracking-tighter uppercase leading-none">{req.driverId?.name}</h3>
                                <div className="flex items-center gap-4 text-xs font-bold text-muted-foreground uppercase tracking-widest">
                                  <span>{req.requestedSpecialization}</span>
                                  <span className="w-1.5 h-1.5 rounded-full bg-white/20" />
                                  <span>{req.paymentMethod}</span>
                                </div>
                              </div>
                            </div>
                            
                            <div className="flex flex-col items-center lg:items-end gap-6 text-center lg:text-right">
                              <div className="space-y-1">
                                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[.3em] opacity-60">Authorize Amount</p>
                                <p className="text-4xl font-mono font-black text-foreground tracking-tighter">Rs {req.quotedAmount}</p>
                              </div>
                              <div className="flex items-center gap-4">
                                <Button 
                                  className="bg-success hover:bg-success/90 text-white font-black uppercase text-[10px] tracking-widest px-8 h-12 rounded-2xl shadow-xl shadow-success/20 transition-all hover:scale-105 active:scale-95"
                                  onClick={() => {
                                    updateStatus(req._id, "payment_accepted");
                                    toast({ title: "Payment Verified", description: "The amount has been logged in your earnings ledger." });
                                  }}
                                >
                                  <CheckCircle className="w-4 h-4 mr-3" /> Verify Transm.
                                </Button>
                                <Button 
                                  variant="outline"
                                  className="border-2 border-destructive/20 text-destructive hover:bg-destructive hover:text-white font-black uppercase text-[10px] tracking-widest px-8 h-12 rounded-2xl transition-all hover:scale-105 active:scale-95"
                                  onClick={() => {
                                    updateStatus(req._id, "payment_rejected");
                                    toast({ title: "Inbound Rejected", description: "Signal rejected. Driver has been notified.", variant: "destructive" });
                                  }}
                                >
                                  <XCircle className="w-4 h-4 mr-3" /> Reject Signal
                                </Button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* VERIFIED SETTLEMENTS */}
                {requests.filter(r => ["payment_accepted", "repairing", "completed"].includes(r.status)).length > 0 && (
                  <div className="space-y-6">
                    <h3 className="text-[10px] font-black uppercase text-success tracking-[.4em] pl-6">Verified Ledger</h3>
                    <div className="grid gap-4">
                      {requests.filter(r => ["payment_accepted", "repairing", "completed"].includes(r.status)).map((req) => (
                        <div key={req._id} className="glass rounded-[2rem] p-6 border border-white/5 neo-shadow group/ledger hover:bg-white/5 transition-all">
                          <div className="flex items-center justify-between gap-6">
                            <div className="flex items-center gap-6">
                              <div className="w-12 h-12 rounded-xl bg-success/10 flex items-center justify-center border border-success/20 text-success group-hover/ledger:rotate-12 transition-transform">
                                <DollarSign className="w-6 h-6" />
                              </div>
                              <div>
                                <p className="font-black text-foreground uppercase tracking-tight">{req.driverId?.name || "ENCRYPTED SIGNAL"}</p>
                                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest opacity-60">
                                  {req.requestedSpecialization} • {new Date(req.timestamp).toLocaleDateString()}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="font-mono font-black text-xl text-foreground leading-none mb-2">Rs {req.payment || req.quotedAmount}</p>
                              <span className="text-[8px] font-black uppercase px-3 py-1 bg-success/10 text-success rounded-full border border-success/20 tracking-[.2em]">VERIFIED</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ACTIVITIES TAB: Currently merged with home, but explicit if needed */}
        {activeTab === "activities" && (
          <div className="space-y-10 animate-in fade-in slide-in-from-bottom-5 duration-700">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <h2 className="font-display text-3xl font-black text-foreground tracking-tighter uppercase leading-none text-gradient">Mission Archive</h2>
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Historical Data • Operation Logs</p>
              </div>
              <div className="glass px-6 py-2 rounded-2xl border border-white/10 flex items-center gap-3">
                <History className="w-4 h-4 text-primary" />
                <span className="text-[10px] font-black uppercase text-primary tracking-widest">Legacy Logs</span>
              </div>
            </div>

            {requests.filter(r => ["completed", "cancelled", "declined"].includes(r.status)).length === 0 ? (
              <div className="py-32 text-center glass rounded-[3rem] border-2 border-dashed border-white/5">
                <History className="w-16 h-16 text-muted-foreground/10 mx-auto mb-6" />
                <p className="text-muted-foreground font-black text-[10px] uppercase tracking-[.4em]">Archive is currently empty</p>
              </div>
            ) : (
              <div className="grid gap-6">
                {requests.filter(r => ["completed", "cancelled", "declined"].includes(r.status)).map((req) => (
                  <div key={req._id} className="glass rounded-[3rem] p-8 border border-white/5 neo-shadow group hover:bg-white/5 transition-all">
                    <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-8">
                       <div className="flex items-center gap-6">
                          <div className={`w-16 h-16 rounded-2xl flex items-center justify-center border border-white/10 ${req.status === 'completed' ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive'}`}>
                            {req.status === 'completed' ? <CheckCircle className="w-8 h-8" /> : <XCircle className="w-8 h-8" />}
                          </div>
                          <div>
                            <div className="flex items-center gap-3 mb-1">
                                <h4 className="text-xl font-black uppercase tracking-tight">{req.driverId?.name || "REDACTED"}</h4>
                                <span className={`text-[8px] font-black px-3 py-1 rounded-full uppercase tracking-widest border border-white/5 ${req.status === 'completed' ? 'bg-success/5 text-success' : 'bg-destructive/5 text-destructive'}`}>
                                    {req.status}
                                </span>
                            </div>
                            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest opacity-60">
                                {req.requestedSpecialization} • {new Date(req.timestamp).toLocaleDateString()}
                            </p>
                            {req.rating && (
                                <div className="flex items-center gap-1 mt-3">
                                    {[...Array(5)].map((_, i) => (
                                        <Star key={i} className={`w-3 h-3 ${i < req.rating ? 'fill-yellow-400 text-yellow-400' : 'text-white/5'}`} />
                                    ))}
                                    <span className="text-[10px] font-black text-yellow-400 ml-2">{req.rating}.0 Rating Received</span>
                                </div>
                            )}
                          </div>
                       </div>

                       <div className="w-full lg:w-auto grid grid-cols-2 lg:flex items-center gap-8 lg:pl-8 lg:border-l lg:border-white/5">
                            <div className="space-y-1">
                                <p className="text-[8px] font-black text-muted-foreground uppercase tracking-widest opacity-40">Settlement</p>
                                <p className="text-xl font-mono font-black">Rs {req.payment || req.quotedAmount || 0}</p>
                            </div>
                            <p className="text-[10px] font-bold text-muted-foreground/60 leading-tight uppercase max-w-[150px]">
                                {req.status === 'cancelled' ? `Reason: ${req.cancellationReason || 'No reason specified'}` : 'Mission successful'}
                            </p>
                       </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* NOTIFICATION TAB */}
        {activeTab === "notification" && (
          <div className="space-y-10 animate-in fade-in slide-in-from-bottom-5 duration-700">
            <div className="flex items-center justify-between">
                <div className="space-y-1">
                    <h2 className="text-3xl font-black text-gradient uppercase tracking-tight">Signal Feed</h2>
                    <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest opacity-60">System Broadcasts • Driver Interaction</p>
                </div>
                <Button 
                    variant="outline" 
                    size="sm" 
                    className="rounded-xl font-black text-[10px] uppercase tracking-widest border-white/10"
                    onClick={() => {
                        setNotifications([]);
                        localStorage.removeItem("mech_notifications_" + mechanicId);
                    }}
                >
                    CLEAR LOGS
                </Button>
            </div>
            
            {notifications.length === 0 ? (
              <div className="py-24 text-center glass rounded-3xl border-2 border-dashed border-border/20">
                <Bell className="w-12 h-12 text-muted-foreground/20 mx-auto mb-6" />
                <p className="text-muted-foreground font-black text-xs uppercase tracking-[0.3em]">Frequency is silent</p>
              </div>
            ) : (
                <div className="space-y-4">
                    {notifications.map((n) => (
                        <div 
                            key={n.id} 
                            onClick={markNotificationsRead}
                            className={`p-6 rounded-[2rem] border transition-all duration-500 flex items-start gap-5 ${
                                n.read ? 'glass opacity-60' : 'bg-warning/10 border-warning/20 shadow-lg shadow-warning/5'
                            }`}
                        >
                            <div className={`p-3 rounded-full ${n.read ? 'bg-white/5' : 'bg-warning text-white animate-pulse'}`}>
                                <Bell className="w-4 h-4" />
                            </div>
                            <div className="flex-1 space-y-1">
                                <div className="flex items-center justify-between">
                                    <h4 className="font-black text-xs uppercase tracking-widest">{n.title}</h4>
                                    <span className="text-[8px] font-black opacity-40">{new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                </div>
                                <p className="text-sm font-bold text-muted-foreground leading-snug">{n.message}</p>
                            </div>
                        </div>
                    ))}
                </div>
            )}
          </div>
        )}

        {/* ACCOUNT TAB */}
        {activeTab === "account" && (
          <div className="animate-in fade-in slide-in-from-bottom-5 duration-700">
            <AccountTab 
              onProfileClick={() => setShowProfile(true)} 
              onLogout={handleLogout} 
            />
          </div>
        )}
      </main>

      <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} notificationCount={unreadCount} />
      
      {/* ETA Dialog */}
      <Dialog open={showETADialog} onOpenChange={setShowETADialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black uppercase tracking-tight">Intercept Alert</DialogTitle>
            <DialogDescription className="font-bold text-primary">
              Estimate your arrival time to the driver.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6 pt-4">
            <div className="space-y-4">
              <Label className="uppercase tracking-[0.2em] font-black text-[10px] text-muted-foreground">Estimated Time of Arrival</Label>
              <div className="grid grid-cols-2 gap-3">
                {["5-10 mins", "15-20 mins", "30-40 mins", "1 hour+"].map((val) => (
                  <Button
                    key={val}
                    variant={etaValue === val ? "hero" : "outline"}
                    className={`h-12 text-[10px] uppercase font-black tracking-widest ${etaValue === val ? "bg-primary shadow-lg shadow-primary/20" : ""}`}
                    onClick={() => setEtaValue(val)}
                  >
                    {val}
                  </Button>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter className="mt-8">
            <Button
              className="w-full h-14 bg-success hover:bg-success/90 text-white font-black uppercase text-xs tracking-[.2em] shadow-xl shadow-success/20 rounded-2xl transition-all"
              onClick={() => {
                if (selectedRequestId) updateStatus(selectedRequestId, "accepted", undefined, etaValue);
              }}
              disabled={updateStatusMutation.isPending}
            >
              {updateStatusMutation.isPending ? "Confirming..." : "Confirm & Dispatch"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancellation Dialog */}
      <Dialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black uppercase tracking-tight text-destructive">Abort Mission</DialogTitle>
            <DialogDescription className="font-bold text-muted-foreground">
              Please provide a reason for cancelling this request.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6 pt-4">
            <div className="space-y-4">
              <Label className="uppercase tracking-[0.2em] font-black text-[10px] text-muted-foreground">Reason for cancellation</Label>
              <Textarea 
                placeholder="e.g. Traffic jam, emergency at workshop, etc."
                className="min-h-[100px] bg-white/5 border-white/10 rounded-2xl"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter className="mt-8">
            <Button
              variant="outline"
              className="w-full h-14 border-2 hover:bg-destructive hover:text-white font-black uppercase text-xs tracking-[.2em] rounded-2xl transition-all"
              onClick={() => {
                 if (selectedRequestId) updateStatus(selectedRequestId, "cancelled", undefined, undefined, cancelReason);
              }}
              disabled={updateStatusMutation.isPending || !cancelReason}
            >
              {updateStatusMutation.isPending ? "Aborting..." : "Abort Signal"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

const Badge = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <span className={`px-4 py-1.5 rounded-full text-[10px] font-black tracking-widest inline-flex items-center border border-border/20 ${className}`}>
    {children}
  </span>
);

export default MechanicDashboard;
