import { useMemo, useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertTriangle,
  Bell,
  MapPin,
  Clock,
  Phone,
  Star,
  User,
  LogOut,
  CheckCircle,
  Wrench,
  History,
  XCircle,
  Loader,
  CreditCard,
  Banknote,
  DollarSign,
  Navigation,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getDriverRequests, sendEmergency, submitRating, getNearbyMechanics, updateDriverRequest, cancelDriverRequest, sendDriverMessage } from "@/lib/api";
import { useLocation } from "@/hooks/use-location";
import MechanicsMap from "@/components/MechanicsMap";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import BottomNav from "@/components/BottomNav";
import AccountTab from "@/components/AccountTab";
import ProfileView from "@/components/ProfileView";

const SPECIALIZATIONS = [
  { id: "all", icon: "🌐", label: "All Services" },
  { id: "General Service", icon: "🔧", label: "General Service" },
  { id: "Engine Issues", icon: "⚙️", label: "Engine Issues" },
  { id: "Electrical", icon: "⚡", label: "Electrical" },
  { id: "Transmission", icon: "🔄", label: "Transmission" },
  { id: "Brakes", icon: "🛑", label: "Brakes" },
  { id: "Tire Change", icon: "🛞", label: "Tire Change" },
  { id: "Battery", icon: "🔋", label: "Battery" },
  { id: "Cooling System", icon: "❄️", label: "Cooling System" },
];

const DriverDashboard = () => {
  const userJson = localStorage.getItem("mechalert_user");
  const user = userJson ? JSON.parse(userJson) : null;
  const driverId = user?.id || user?._id;

  const [selectedService, setSelectedService] = useState<string | null>(null);
  const [selectedMechanic, setSelectedMechanic] = useState<any>(null);
  const [issueDescription, setIssueDescription] = useState("");
  const [showRatingForm, setShowRatingForm] = useState(false);
  const [activeRequestId, setActiveRequestId] = useState<string | null>(null);
  const [selectedMechanicName, setSelectedMechanicName] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"home" | "activities" | "payments" | "notification" | "account">("home");
  const [showProfile, setShowProfile] = useState(false);
  const [notifications, setNotifications] = useState<any[]>(() => {
    if (!driverId) return [];
    const saved = localStorage.getItem("mech_notifications_" + driverId);
    return saved ? JSON.parse(saved) : [];
  });
  const [lastProcessedState, setLastProcessedState] = useState<Record<string, string>>(() => {
    const saved = localStorage.getItem("driver_processed_status_" + driverId);
    return saved ? JSON.parse(saved) : {};
  });
  const [lastMessageCounts, setLastMessageCounts] = useState<Record<string, number>>(() => {
    const saved = localStorage.getItem("driver_message_counts_" + driverId);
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
    localStorage.setItem("mech_notifications_" + driverId, JSON.stringify(updated));
    audioRef.current?.play().catch(() => {});
    
    toast({
      title: title,
      description: message,
    });
  };

  const [rating, setRating] = useState(5);
  const [ratingReview, setRatingReview] = useState("");
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<"card" | "cash" | null>(null);
  const [paymentDetails, setPaymentDetails] = useState({
    cardNo: "",
    expiry: "",
    cvv: "",
  });
  const [showTrackingDialog, setShowTrackingDialog] = useState(false);
  const [trackingRequestId, setTrackingRequestId] = useState<string | null>(null);

  const { toast } = useToast();
  const { latitude, longitude } = useLocation();
  const queryClient = useQueryClient();
  const mapSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (selectedService && mapSectionRef.current) {
      mapSectionRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [selectedService]);
  const currentCoords =
    latitude && longitude ? `${latitude.toFixed(6)},${longitude.toFixed(6)}` : null;

  const { data: requestsData, isLoading: requestsLoading } = useQuery<{ requests: any[] }>({
    queryKey: ["driverRequests", driverId],
    queryFn: () => getDriverRequests(driverId!),
    enabled: Boolean(driverId),
    refetchInterval: 5000,
  });

  useEffect(() => {
    if (requestsData?.requests && driverId) {
      const newStatusState = { ...lastProcessedState };
      const newMessageCounts = { ...lastMessageCounts };
      let anyStatusChange = false;
      let anyMessageChange = false;

      requestsData.requests.forEach((req) => {
        const prevStatus = newStatusState[req._id];
        if (prevStatus && prevStatus !== req.status) {
          let title = "Status Update";
          let message = `Request #${req._id.slice(-4)} is now ${req.status.replace("_", " ")}`;
          
          if (req.status === "accepted") {
            title = "Mechanic Dispatch";
            message = `${req.mechanicId?.name || "A mechanic"} has accepted your request. ETA: ${req.eta || "Unknown"}`;
          } else if (req.status === "on_the_way") {
            title = "Mechanic En Route";
            message = "Your mechanic is currently traveling to your location.";
          } else if (req.status === "arrived") {
            title = "Arrival Confirmed";
            message = "The mechanic has arrived at your location.";
          } else if (req.status === "quoted") {
            title = "Quote Received";
            message = `Technician has quoted Rs ${req.quotedAmount}. Please approve.`;
          } else if (req.status === "payment_accepted") {
            title = "Payment Verified";
            message = "Mechanic has confirmed receipt of funds. Mission proceeding.";
          } else if (req.status === "payment_rejected") {
            title = "PAYMENT DISPUTE";
            message = "The mechanic has rejected your payment transmission. Please contact field op.";
          } else if (req.status === "repairing") {
            title = "Repair Started";
            message = "Technician has commenced vehicle stabilization operations.";
          } else if (req.status === "payment_pending") {
            title = "Repair Complete";
            message = "Job finished! Please finalize the mission and rate.";
          } else if (req.status === "cancelled") {
            title = "Mission Aborted";
            message = `Mechanic cancelled: ${req.cancellationReason || "No reason given."}`;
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
                if (msg.role === "mechanic") {
                    addNotification("New Message from Mechanic", msg.text, "message");
                }
            });
            newMessageCounts[req._id] = currentMessages.length;
            anyMessageChange = true;
        }
      });

      if (anyStatusChange) {
          setLastProcessedState(newStatusState);
          localStorage.setItem("driver_processed_status_" + driverId, JSON.stringify(newStatusState));
      }
      if (anyMessageChange) {
          setLastMessageCounts(newMessageCounts);
          localStorage.setItem("driver_message_counts_" + driverId, JSON.stringify(newMessageCounts));
      }
    }
  }, [requestsData, driverId]);

  const unreadCount = notifications.filter(n => !n.read).length;

  const markNotificationsRead = () => {
    const updated = notifications.map(n => ({ ...n, read: true }));
    setNotifications(updated);
    localStorage.setItem("mech_notifications_" + driverId, JSON.stringify(updated));
  };

  const { data: mechanicsData, isLoading: mechanicsLoading } = useQuery<{ mechanics: any[] }>({
    queryKey: ["nearbyMechanics", driverId, currentCoords, selectedService],
    queryFn: () =>
      getNearbyMechanics(driverId!, currentCoords!, selectedService === "all" ? "" : (selectedService || "General Service")),
    enabled: Boolean(driverId && currentCoords && selectedService),
    refetchInterval: 5000,
  });

  const activeRequests = useMemo(
    () =>
      (requestsData?.requests || []).filter(
        (r) =>
          r.status !== "completed" && r.status !== "cancelled" && r.status !== "declined"
      ),
    [requestsData]
  );

  const completedRequests = useMemo(
    () =>
      (requestsData?.requests || []).filter(
        (r) => r.status === "completed" || r.status === "cancelled" || r.status === "declined"
      ),
    [requestsData]
  );

  const emergencyMutation = useMutation({
    mutationFn: (payload: {
      issue: string;
      location: string;
      requestedSpecialization: string;
      mechanicId: string;
    }) => sendEmergency(driverId!, payload),
    onSuccess: (data) => {
      toast({
        title: "Signal Sent",
        description: "Mechanic will respond soon. Please wait.",
      });
      // Send an automatic HELP message to alert all mechanics listening
      messageMutation.mutate({ 
        requestId: data.request._id, 
        text: `DRIVERS NEEDS HELP: ${issueDescription || "General Emergency Service"}` 
      });
      queryClient.invalidateQueries({ queryKey: ["driverRequests", driverId] });
      setSelectedService(null);
      setSelectedMechanic(null);
      setIssueDescription("");
    },
    onError: (err: any) => {
      toast({
        title: "Error",
        description: err?.response?.data?.message || "Failed to send request",
        variant: "destructive",
      });
    },
  });

  const ratingMutation = useMutation({
    mutationFn: ({ requestId, rating, review }: { requestId: string; rating: number; review: string }) =>
      submitRating(requestId, rating, review),
    onSuccess: () => {
      toast({ title: "Rating Submitted", description: "Thank you for your feedback!" });
      setShowRatingForm(false);
      setActiveRequestId(null);
      queryClient.invalidateQueries({ queryKey: ["driverRequests", driverId] });
    },
  });

  const paymentMutation = useMutation({
    mutationFn: ({ requestId, status, paymentMethod }: { requestId: string; status: string; paymentMethod: string }) =>
      updateDriverRequest(requestId, { status, paymentMethod }),
    onSuccess: () => {
      toast({ title: "Payment Successful", description: "Your payment has been processed." });
      setShowPaymentDialog(false);
      setSelectedPaymentMethod(null);
      queryClient.invalidateQueries({ queryKey: ["driverRequests", driverId] });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: ({ requestId, reason }: { requestId: string; reason: string }) =>
      cancelDriverRequest(requestId, reason),
    onSuccess: () => {
      toast({ title: "Request Cancelled", description: "Your request has been cancelled." });
      queryClient.invalidateQueries({ queryKey: ["driverRequests", driverId] });
    },
  });

  const messageMutation = useMutation({
    mutationFn: ({ requestId, text }: { requestId: string; text: string }) =>
        sendDriverMessage(requestId, driverId!, text),
    onSuccess: () => {
        toast({ title: "Signal Sent", description: "Your message has been broadcasted to the mechanic." });
        queryClient.invalidateQueries({ queryKey: ["driverRequests", driverId] });
    }
  });

  const handleSendMessage = (requestId: string) => {
     const text = prompt("Enter alert message to send to mechanic:");
     if (text) {
         messageMutation.mutate({ requestId, text });
     }
  };

  const handleMechanicSelect = (mechanic: any) => {
    setSelectedMechanic(mechanic);
  };

  const handleConfirmMechanic = async () => {
    if (!selectedMechanic || !currentCoords || !selectedService) {
      toast({ title: "Error Founded", description: "Missing required information", variant: "destructive" });
      return;
    }

    emergencyMutation.mutate({
      issue: issueDescription || `Emergency ${selectedService} service requested`,
      location: currentCoords,
      requestedSpecialization: selectedService === "all" ? "General Service" : selectedService,
      mechanicId: selectedMechanic._id,
    });
  };



  const handleLogout = () => {
    localStorage.removeItem("mechalert_user");
    localStorage.removeItem("mechalert_token");
    window.location.href = "/login";
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">Please log in first</div>
    );
  }

  if (!currentCoords) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader className="w-8 h-8 animate-spin mx-auto mb-4" />
          <p>Getting your location...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-mesh selection:bg-primary/20">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b bg-background/60 backdrop-blur-xl">
        <div className="container max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary rounded-2xl shadow-lg shadow-primary/20 animate-pulse-slow">
              <AlertTriangle className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-2xl font-black text-gradient">MechAlert</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm font-semibold">{user?.name}</p>
              <p className="text-xs text-muted-foreground">{user?.vehicle}</p>
            </div>
            <Button variant="ghost" size="icon" onClick={handleLogout}>
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="container max-w-7xl mx-auto px-6 py-6 pb-28">
        
        {/* Profile Overlay */}
        {showProfile && (
          <div className="fixed inset-0 z-[100] glass-3d animate-3d-attract">
            <ProfileView 
              user={user} 
              onBack={() => setShowProfile(false)} 
              onLogout={handleLogout} 
            />
          </div>
        )}

        {/* HOME MENU */}
        {activeTab === "home" && (
          <>
            {/* Service Selection Section */}
            <div className="mb-12">
          <h2 className="text-2xl font-bold mb-6">Select Service Type</h2>
          <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-9 gap-3">
            {SPECIALIZATIONS.map((service) => (
              <Card
                key={service.id}
                className={`cursor-pointer transition-all duration-500 overflow-hidden relative group ${
                  selectedService === service.id
                    ? "border-2 border-primary bg-primary/10 ring-4 ring-primary/20 scale-105 shadow-2xl z-10"
                    : "glass hover:border-primary/50 hover:scale-105"
                }`}
                onClick={() => {
                  setSelectedService(service.id);
                }}
              >
                <div className={`absolute inset-0 bg-gradient-to-br from-primary/10 to-accent/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />
                <CardContent className="pt-6 pb-6 text-center px-2 relative z-10">
                  <div className="text-4xl mb-3 drop-shadow-sm transform group-hover:scale-125 transition-transform duration-500">{service.icon}</div>
                  <p className="text-[11px] font-extrabold text-center leading-tight uppercase tracking-wider">
                    {service.label}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* In-App Map Section (Directly on Dashboard) */}
        {selectedService && (
          <div ref={mapSectionRef} className="mb-16 animate-in fade-in zoom-in-95 duration-700 pt-10">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
              <div>
                <h2 className="text-3xl font-black mb-1">
                  Nearby <span className="text-primary">{selectedService === "all" ? "Mechanics" : selectedService}</span>
                </h2>
                <p className="text-muted-foreground text-sm">Explore top-rated professionals in your immediate radius</p>
              </div>

            </div>
            
            <div className="grid lg:grid-cols-3 gap-10">
              <div className="lg:col-span-2 overflow-hidden rounded-3xl neo-shadow border-4 border-white/50 dark:border-white/10">
                {mechanicsLoading ? (
                  <Card className="h-[500px] flex items-center justify-center glass border-0">
                    <div className="text-center">
                      <Loader className="w-12 h-12 animate-spin text-primary mx-auto mb-4" />
                      <p className="font-bold tracking-widest uppercase text-xs opacity-50">Scanning Area...</p>
                    </div>
                  </Card>
                ) : mechanicsData?.mechanics && mechanicsData.mechanics.length > 0 ? (
                  <MechanicsMap
                    driverLat={latitude!}
                    driverLon={longitude!}
                    mechanics={mechanicsData.mechanics}
                    onMechanicSelect={handleMechanicSelect}
                    selectedMechanicId={selectedMechanic?._id}
                  />
                ) : (
                  <Card className="bg-yellow-50/50 dark:bg-yellow-950/20 border-yellow-200/50 h-[500px] flex items-center justify-center glass">
                    <CardContent className="text-center p-10">
                      <div className="w-20 h-20 bg-yellow-100 dark:bg-yellow-900/50 rounded-full flex items-center justify-center mx-auto mb-6">
                        <AlertTriangle className="w-10 h-10 text-yellow-500" />
                      </div>
                      <h3 className="text-xl font-bold mb-2">No In-App Mechanics</h3>
                      <p className="text-muted-foreground max-w-sm mx-auto mb-6">
                        We couldn't find any specialized mechanics currently active on our platform in this radius.
                      </p>

                    </CardContent>
                  </Card>
                )}
              </div>
              
              <div className="space-y-8">
                <Card className="glass border-0 overflow-hidden">
                  <div className="h-2 bg-gradient-to-r from-primary to-accent" />
                  <CardHeader className="pt-8 px-8">
                    <CardTitle className="text-2xl font-black">Request Help</CardTitle>
                    <CardDescription className="font-bold text-primary">
                      {selectedMechanic ? `Ready to connect with ${selectedMechanic.name}` : "Please select a mechanic on the map"}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6 px-8 pb-8">
                    <div className="space-y-2">
                      <Label htmlFor="issue-desc-inline" className="text-muted-foreground uppercase tracking-widest text-[10px] font-black">Optional Briefing</Label>
                      <Textarea
                        id="issue-desc-inline"
                        placeholder="What's the situation? (e.g. Engine stall, tire blowout)"
                        value={issueDescription}
                        onChange={(e) => setIssueDescription(e.target.value)}
                        className="min-h-[120px] bg-white/50 dark:bg-black/20 border-0 focus-visible:ring-primary rounded-2xl p-4 transition-all"
                      />
                    </div>
                    <Button
                      className="w-full h-14 rounded-2xl text-lg font-black shadow-2xl shadow-primary/30 hover:scale-[1.02] active:scale-95 transition-all"
                      onClick={handleConfirmMechanic}
                      disabled={!selectedMechanic || emergencyMutation.isPending}
                    >
                      {emergencyMutation.isPending ? "Sending Pulse..." : "Call Mechanic Now"}
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        )}
          </>
        )}

        {/* ACTIVITIES TAB: Active & Completed Requests */}
        {(activeTab === "activities" || activeTab === "home") && activeRequests.length > 0 && (
          <div className="mb-12">
            <h2 className="text-2xl font-black mb-6 uppercase tracking-tighter text-gradient">Active Missions</h2>
            <div className="grid gap-3">
              {activeRequests.map((req) => (
                <Card
                  key={req._id}
                  className={`border-l-4 shadow-sm hover:shadow-md transition-all duration-300 group ${req.status === "searching" ? "border-l-yellow-500" : "border-l-green-500"
                    }`}
                >
                  <CardContent className="p-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      {/* Left: Mission Info */}
                      <div className="flex items-center gap-4 flex-1">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center border-2 ${req.status === 'searching' ? 'bg-yellow-500/10 border-yellow-500/20 text-yellow-600' : 'bg-green-500/10 border-green-500/20 text-green-600'}`}>
                           {req.status === 'searching' ? <Loader className="w-5 h-5 animate-spin" /> : <Wrench className="w-5 h-5" />}
                        </div>
                        <div>
                          <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest leading-tight">Service Protocol</p>
                          <h3 className="font-bold text-sm">{req.requestedSpecialization}</h3>
                          <div className="flex items-center gap-3 mt-0.5">
                            <span className="flex items-center gap-1.5 text-[10px] font-bold text-muted-foreground uppercase">
                              <Clock className="w-3 h-3" /> {new Date(req.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            <span className="w-1 h-1 rounded-full bg-border" />
                            <span className="flex items-center gap-1.5 text-[10px] font-bold text-primary uppercase">
                              <User className="w-3 h-3" /> {req.mechanicId?.name || "Searching Ops..."}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Center: Status Pulse */}
                      <div className="hidden lg:flex flex-col items-center px-6 border-x border-border/50">
                         <span className="text-[9px] font-black uppercase text-muted-foreground tracking-[.2em] mb-1">Mission Pulse</span>
                         <div className="flex items-center gap-2">
                           <div className={`w-2 h-2 rounded-full animate-pulse ${req.status === 'searching' ? 'bg-yellow-500' : 'bg-green-500'}`} />
                           <span className="text-xs font-black uppercase tracking-widest">{req.status.replace("_", " ")}</span>
                         </div>
                      </div>

                      {/* Right: Quick Actions */}
                      <div className="flex items-center gap-2">
                         <Button 
                            variant="secondary" 
                            size="sm" 
                            className="h-9 px-4 rounded-xl font-black uppercase tracking-widest text-[9px] bg-secondary/50 border border-border/50"
                            onClick={() => handleSendMessage(req._id)}
                         >
                            <Bell className="w-3.5 h-3.5 mr-2" /> Signal
                         </Button>
                         
                         {["accepted", "on_the_way", "arrived", "quoted", "payment_sent", "repairing"].includes(req.status) && (
                            <Button 
                                variant="hero" 
                                size="sm" 
                                className="h-9 px-4 rounded-xl font-black uppercase tracking-widest text-[9px] shadow-lg shadow-primary/20"
                                onClick={() => { setTrackingRequestId(req._id); setShowTrackingDialog(true); }}
                            >
                                <Navigation className="w-3.5 h-3.5 mr-2" /> Track
                            </Button>
                         )}

                         {req.status === "quoted" && (
                            <Button 
                                size="sm" 
                                className="h-9 px-4 bg-success hover:bg-success/90 text-white rounded-xl font-black uppercase tracking-widest text-[9px]"
                                onClick={() => { setActiveRequestId(req._id); setShowPaymentDialog(true); }}
                            >
                                <DollarSign className="w-3.5 h-3.5 mr-2" /> Pay Rs {req.quotedAmount}
                            </Button>
                         )}

                         {req.status === "payment_pending" && (
                            <Button 
                                size="sm" 
                                className="h-9 px-4 bg-primary hover:bg-primary/90 text-white rounded-xl font-black uppercase tracking-widest text-[9px]"
                                onClick={() => { setActiveRequestId(req._id); setSelectedMechanicName(req.mechanicId?.name || ""); setShowRatingForm(true); }}
                            >
                                <CheckCircle className="w-3.5 h-3.5 mr-2" /> Finalize
                            </Button>
                         )}

                         <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-9 w-9 p-0 rounded-xl text-destructive hover:bg-destructive/10"
                            onClick={() => cancelMutation.mutate({ requestId: req._id, reason: "Cancelled by driver" })}
                         >
                            <XCircle className="w-4 h-4" />
                         </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {activeTab === "activities" && (
          <div className="space-y-10 animate-in fade-in slide-in-from-bottom-5 duration-700">
            <h2 className="text-3xl font-black text-gradient uppercase tracking-tight">Mission History</h2>
            
            {completedRequests.length === 0 ? (
              <div className="py-24 text-center glass rounded-3xl border-2 border-dashed border-border/20">
                <History className="w-12 h-12 text-muted-foreground/20 mx-auto mb-6" />
                <p className="text-muted-foreground font-black text-xs uppercase tracking-[0.3em]">No past missions recorded</p>
              </div>
            ) : (
              <div className="grid gap-6">
                {completedRequests.map((req) => (
                  <Card key={req._id} className="glass border-white/10 overflow-hidden group hover:bg-white/5 transition-all duration-500 rounded-[2rem]">
                    <CardContent className="p-8">
                      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                        <div className="flex items-center gap-6">
                          <div className={`p-4 rounded-2xl ${req.status === 'completed' ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive'}`}>
                            {req.status === 'completed' ? <CheckCircle className="w-8 h-8" /> : <XCircle className="w-8 h-8" />}
                          </div>
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                                <p className="font-black text-lg uppercase tracking-tight">{req.requestedSpecialization}</p>
                                <span className={`text-[8px] font-black px-2 py-0.5 rounded-full ${req.status === 'completed' ? 'bg-success/20 text-success' : 'bg-destructive/20 text-destructive'} uppercase tracking-widest`}>
                                    {req.status}
                                </span>
                            </div>
                            <p className="text-xs font-bold text-muted-foreground uppercase opacity-60">
                              {new Date(req.timestamp).toLocaleDateString()} • {req.mechanicId?.name || 'Unknown Mechanic'}
                            </p>
                            {req.rating && (
                                <div className="flex gap-0.5 mt-2">
                                    {[...Array(5)].map((_, i) => (
                                        <Star key={i} className={`w-3 h-3 ${i < req.rating ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground/20'}`} />
                                    ))}
                                </div>
                            )}
                          </div>
                        </div>
                        
                        <div className="w-full md:w-auto flex flex-row md:flex-col items-center md:items-end justify-between md:justify-center gap-2 md:border-l md:border-white/5 md:pl-8">
                          <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest opacity-40">Cost</p>
                          <p className="text-xl font-mono font-black">Rs {req.quotedAmount || 0}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {/* PAYMENTS TAB */}
        {activeTab === "payments" && (
          <div className="space-y-10 animate-in fade-in slide-in-from-bottom-5 duration-700">
            <h2 className="text-3xl font-black text-gradient uppercase tracking-tight">Payment Ledger</h2>
            
            {(requestsData?.requests || []).filter(r => r.quotedAmount).length === 0 ? (
              <div className="py-24 text-center glass rounded-3xl border-2 border-dashed border-border/20">
                <DollarSign className="w-12 h-12 text-muted-foreground/20 mx-auto mb-6" />
                <p className="text-muted-foreground font-black text-xs uppercase tracking-[0.3em]">No financial activity found</p>
              </div>
            ) : (
              <div className="grid gap-6">
                {(requestsData?.requests || []).filter(r => r.quotedAmount).map((req) => (
                  <Card key={req._id} className="glass border-white/10 overflow-hidden group hover:bg-white/5 transition-all duration-500 rounded-[1.5rem]">
                    <CardContent className="p-4">
                      <div className="flex justify-between items-center gap-4">
                        <div className="flex items-center gap-4">
                          <div className={`p-2.5 rounded-xl ${req.status === 'payment_accepted' || req.status === 'completed' ? 'bg-success/10 text-success' : 'bg-primary/10 text-primary'}`}>
                            <DollarSign className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="font-black text-sm uppercase tracking-tight">{req.requestedSpecialization}</p>
                            <p className="text-[9px] font-bold text-muted-foreground uppercase opacity-60">
                              {new Date(req.timestamp).toLocaleDateString()} • {req.paymentMethod || 'Manual'}
                            </p>
                          </div>
                        </div>
                        
                        <div className="text-right space-y-1">
                          <p className="text-lg font-mono font-black leading-none">Rs {req.quotedAmount}</p>
                          <div className={`text-[8px] font-black px-2.5 py-1 rounded-full inline-block uppercase tracking-widest ${
                            req.status === 'payment_accepted' || req.status === 'completed' ? 'bg-success/10 text-success' :
                            req.status === 'payment_rejected' ? 'bg-destructive/10 text-destructive' :
                            req.status === 'payment_sent' ? 'bg-yellow-500/10 text-yellow-500' :
                            'bg-muted text-muted-foreground'
                          }`}>
                            {req.status === 'payment_accepted' ? 'VERIFIED' : 
                             req.status === 'payment_sent' ? 'PENDING' : 
                             req.status === 'payment_rejected' ? 'REJECTED' : 
                             req.status.toUpperCase()}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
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
                    <h2 className="text-3xl font-black text-gradient uppercase tracking-tight">Intelligence Feed</h2>
                    <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest opacity-60">Status Broadcasts • Mission Intel</p>
                </div>
                <Button 
                    variant="outline" 
                    size="sm" 
                    className="rounded-xl font-black text-[10px] uppercase tracking-widest border-white/10"
                    onClick={() => {
                        setNotifications([]);
                        localStorage.removeItem("mech_notifications_" + driverId);
                    }}
                >
                    PURGE FEED
                </Button>
            </div>
            
            {notifications.length === 0 ? (
              <div className="py-24 text-center glass rounded-3xl border-2 border-dashed border-border/20">
                <Bell className="w-12 h-12 text-muted-foreground/20 mx-auto mb-6" />
                <p className="text-muted-foreground font-black text-xs uppercase tracking-[0.3em]">No inbound signals found</p>
              </div>
            ) : (
                <div className="space-y-4">
                    {notifications.map((n) => (
                        <div 
                            key={n.id} 
                            onClick={markNotificationsRead}
                            className={`p-4 rounded-[1.2rem] border transition-all duration-500 flex items-start gap-3.5 ${
                                n.read ? 'glass opacity-60' : 'bg-primary/10 border-primary/20 shadow-lg shadow-primary/5'
                            }`}
                        >
                            <div className={`p-2.5 rounded-full ${n.read ? 'bg-white/5' : 'bg-primary text-white animate-pulse'}`}>
                                <Bell className="w-3.5 h-3.5" />
                            </div>
                            <div className="flex-1 space-y-0.5">
                                <div className="flex items-center justify-between">
                                    <h4 className="font-black text-[10px] uppercase tracking-widest">{n.title}</h4>
                                    <span className="text-[7px] font-black opacity-40">{new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                </div>
                                <p className="text-xs font-bold text-muted-foreground leading-snug">{n.message}</p>
                            </div>
                        </div>
                    ))}
                </div>
            )}
          </div>
        )}

        {/* ACCOUNT TAB */}
        {activeTab === "account" && (
          <AccountTab 
            onProfileClick={() => setShowProfile(true)} 
            onLogout={handleLogout} 
          />
        )}
      </main>

      <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} notificationCount={unreadCount} />

      {/* Rating Dialog */}
      <Dialog open={showRatingForm} onOpenChange={setShowRatingForm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rate Your Mechanic</DialogTitle>
            <DialogDescription>
              Help us improve by rating your experience with {selectedMechanicName}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Rating</Label>
              <div className="flex gap-2 mt-2">
                {[1, 2, 3, 4, 5].map((r) => (
                  <button
                    key={r}
                    onClick={() => setRating(r)}
                    className="focus:outline-none transition-transform hover:scale-110"
                  >
                    <Star
                      className={`w-8 h-8 ${r <= rating
                          ? "fill-yellow-400 text-yellow-400"
                          : "text-gray-300"
                        }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <Label htmlFor="review">Review (Optional)</Label>
              <Textarea
                id="review"
                placeholder="Share your feedback..."
                value={ratingReview}
                onChange={(e) => setRatingReview(e.target.value)}
                className="min-h-20"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              onClick={() => {
                ratingMutation.mutate({
                  requestId: activeRequestId!,
                  rating,
                  review: ratingReview,
                });
              }}
              disabled={ratingMutation.isPending}
            >
              {ratingMutation.isPending ? "Submitting..." : "Submit Rating"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Payment Dialog */}
      <Dialog open={showPaymentDialog} onOpenChange={setShowPaymentDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black uppercase tracking-tight">Select Payment Method</DialogTitle>
            <DialogDescription className="font-bold text-muted-foreground uppercase text-[10px] tracking-widest mt-2">
              Service Fee Authorization
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-6 py-6">
            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => setSelectedPaymentMethod("card")}
                className={`p-6 rounded-3xl border-2 transition-all flex flex-col items-center gap-3 ${
                  selectedPaymentMethod === "card"
                    ? "border-primary bg-primary/10 shadow-lg"
                    : "border-white/10 hover:border-primary/50"
                }`}
              >
                <div className={`p-4 rounded-2xl ${selectedPaymentMethod === "card" ? "bg-primary text-white" : "bg-white/5"}`}>
                  <CreditCard className="w-8 h-8" />
                </div>
                <span className="font-black text-[10px] uppercase tracking-widest">Card / Online</span>
              </button>
              
              <button
                onClick={() => setSelectedPaymentMethod("cash")}
                className={`p-6 rounded-3xl border-2 transition-all flex flex-col items-center gap-3 ${
                  selectedPaymentMethod === "cash"
                    ? "border-success bg-success/10 shadow-lg"
                    : "border-white/10 hover:border-success/50"
                }`}
              >
                <div className={`p-4 rounded-2xl ${selectedPaymentMethod === "cash" ? "bg-success text-white" : "bg-white/5"}`}>
                  <Banknote className="w-8 h-8" />
                </div>
                <span className="font-black text-[10px] uppercase tracking-widest">Cash Payment</span>
              </button>
            </div>

            {selectedPaymentMethod === "card" && (
              <div className="space-y-4 animate-in fade-in slide-in-from-top-2">
                <div className="space-y-2">
                  <Label htmlFor="cardNo" className="text-[10px] font-black uppercase tracking-widest opacity-50">Card Number</Label>
                  <div className="relative">
                    <Input
                      id="cardNo"
                      placeholder="**** **** **** ****"
                      value={paymentDetails.cardNo}
                      onChange={(e) => setPaymentDetails({ ...paymentDetails, cardNo: e.target.value })}
                      className="bg-white/5 border-white/10 rounded-xl h-12 tracking-[0.2em] font-mono"
                    />
                    <CreditCard className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground opacity-50" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="expiry" className="text-[10px] font-black uppercase tracking-widest opacity-50">Expiry</Label>
                    <Input
                      id="expiry"
                      placeholder="MM/YY"
                      value={paymentDetails.expiry}
                      onChange={(e) => setPaymentDetails({ ...paymentDetails, expiry: e.target.value })}
                      className="bg-white/5 border-white/10 rounded-xl h-12"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="cvv" className="text-[10px] font-black uppercase tracking-widest opacity-50">CVV</Label>
                    <Input
                      id="cvv"
                      placeholder="***"
                      value={paymentDetails.cvv}
                      onChange={(e) => setPaymentDetails({ ...paymentDetails, cvv: e.target.value })}
                      className="bg-white/5 border-white/10 rounded-xl h-12"
                    />
                  </div>
                </div>
              </div>
            )}

            {selectedPaymentMethod === "cash" && (
              <div className="p-6 rounded-3xl bg-success/5 border border-success/10 border-dashed animate-in fade-in">
                <p className="text-sm font-bold text-success/80 text-center leading-relaxed">
                  Cash payment will be collected by the mechanic on-site after service is complete.
                </p>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              className="w-full h-14 rounded-2xl text-lg font-black uppercase tracking-tight shadow-xl transition-all hover:scale-[1.02]"
              disabled={!selectedPaymentMethod || (selectedPaymentMethod === "card" && (!paymentDetails.cardNo || !paymentDetails.expiry || !paymentDetails.cvv)) || paymentMutation.isPending}
              onClick={() => {
                paymentMutation.mutate({
                  requestId: activeRequestId!,
                  status: "payment_sent", 
                  paymentMethod: selectedPaymentMethod!,
                });
              }}
            >
              {paymentMutation.isPending ? "Processing..." : `ConfirmRs ${activeRequests.find(r => r._id === activeRequestId)?.quotedAmount || '0'}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Tracking Dialog */}
      <Dialog open={showTrackingDialog} onOpenChange={setShowTrackingDialog}>
        <DialogContent className="sm:max-w-xl p-0 overflow-hidden bg-background/95 backdrop-blur-2xl border-white/10 rounded-[2.5rem]">
          {trackingRequestId && (
            <div className="animate-in fade-in zoom-in-95 duration-500">
              <DialogHeader className="p-8 pb-4">
                <div className="flex items-center justify-between">
                  <div>
                    <DialogTitle className="text-2xl font-black uppercase tracking-tight">Live Tracking</DialogTitle>
                    <DialogDescription className="font-bold text-primary uppercase text-[10px] tracking-[0.3em] mt-1">
                      Mechanic position authorized
                    </DialogDescription>
                  </div>
                  <div className="flex items-center gap-3 bg-primary/10 px-4 py-2 rounded-2xl border border-primary/20">
                    <Loader className="w-4 h-4 text-primary animate-spin" />
                    <span className="text-[10px] font-black text-primary uppercase tracking-widest">Live Updates</span>
                  </div>
                </div>
              </DialogHeader>
              
              {(() => {
                const req = requestsData?.requests.find(r => r._id === trackingRequestId);
                if (!req) return null;
                
                return (
                  <>
                    <div className="h-[400px] w-full relative">
                      {req.mechanicLocation && (
                        <MechanicsMap
                          driverLat={latitude!}
                          driverLon={longitude!}
                          mechanics={[{
                            _id: req.mechanicId._id,
                            name: req.mechanicId.name,
                            phone: req.mechanicId.phone,
                            specialization: req.requestedSpecialization,
                            averageRating: req.mechanicId.averageRating || 5,
                            totalRatings: req.mechanicId.totalRatings || 1,
                            distance: "0.0",
                            latitude: parseFloat(req.mechanicLocation.split(',')[0]),
                            longitude: parseFloat(req.mechanicLocation.split(',')[1])
                          }]}
                          selectedMechanicId={req.mechanicId._id}
                        />
                      )}
                      {!req.mechanicLocation && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/4 backdrop-blur-md z-[100] p-12 text-center">
                          <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mb-6 animate-pulse">
                            <MapPin className="w-10 h-10 text-primary" />
                          </div>
                          <h3 className="text-xl font-bold mb-2">Awaiting Signal...</h3>
                          <p className="text-muted-foreground font-bold text-xs uppercase tracking-widest max-w-xs leading-relaxed">
                            Mechanic hasn't transmitted their GPS coordinates yet. Updates will appear here automatically.
                          </p>
                        </div>
                      )}
                    </div>
                    
                    <div className="p-8 bg-white/5 border-t border-white/10">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                        <div className="space-y-1">
                          <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest opacity-60">Status</p>
                          <p className="text-sm font-black uppercase tracking-tight text-gradient">{req.status.replace('_', ' ')}</p>
                        </div>
                        {req.eta && (
                          <div className="space-y-1">
                            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest opacity-60">ETA</p>
                            <p className="text-sm font-black uppercase tracking-tight">{req.eta}</p>
                          </div>
                        )}
                        {req.repairStartTime && (
                          <div className="space-y-1">
                            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest opacity-60">Started</p>
                            <p className="text-sm font-black uppercase tracking-tight">{new Date(req.repairStartTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
                          </div>
                        )}
                        {req.repairEndTime && (
                          <div className="space-y-1">
                            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest opacity-60">Finished</p>
                            <p className="text-sm font-black uppercase tracking-tight">{new Date(req.repairEndTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
                          </div>
                        )}
                        {!req.repairStartTime && (
                          <div className="space-y-1 text-right">
                            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest opacity-60">Last Sync</p>
                            <p className="text-sm font-black uppercase tracking-tight">{new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DriverDashboard;
