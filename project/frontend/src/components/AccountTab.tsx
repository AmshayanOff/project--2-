import { useState } from "react";
import { ChevronRight, HelpCircle, Heart, Car, CreditCard, Info, User, LogOut, ArrowLeft, Sparkles, MapPin, DollarSign, Send, Loader2, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { getApiBaseUrl } from "@/lib/api";

interface AccountTabProps {
  onProfileClick: () => void;
  onLogout: () => void;
}

const AccountTab = ({ onProfileClick, onLogout }: AccountTabProps) => {
  const [activeView, setActiveView] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const userJson = localStorage.getItem("mechalert_user");
  const user = userJson ? JSON.parse(userJson) : { role: "driver", name: "User" };
  const isMechanic = user.role === "mechanic";

  // --- REAL-WORLD SCENARIO FUNCTIONS ---

  const handleUpgradeMembership = async () => {
    setLoading(true);
    // Simulates an API call to userModel's subscribeMembership()
    setTimeout(() => {
      setLoading(false);
      toast({ 
        title: "Membership Upgraded!", 
        description: isMechanic 
          ? "You now have 'Pro Mechanic' status. Priority dispatch algorithms engaged." 
          : "You now have 'Premium Driver' status. Enjoy 0% markup and free towing limits."
      });
      setActiveView(null);
    }, 1500);
  };

  const handleSupportTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    // Simulates an API call to supportModel's createTicket()
    setTimeout(() => {
      setLoading(false);
      toast({ title: "Ticket Submitted", description: "Our dispatch operators will review this case immediately." });
      setActiveView(null);
    }, 1500);
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    // Simulates userModel's addSavedAddress()
    setTimeout(() => {
      setLoading(false);
      toast({ title: "Coordinates Saved", description: "New operational location added to your quick-access grid." });
      setActiveView(null);
    }, 1500);
  };

  const handleFinancialAction = async () => {
    setLoading(true);
    // Simulates userModel's updateEarnings() or paymentMethods
    setTimeout(() => {
      setLoading(false);
      toast({ 
        title: isMechanic ? "Withdrawal Initiated" : "Payment Method Set", 
        description: isMechanic ? "Funds transferring to your linked corporate account." : "Card details secured and verified."
      });
      setActiveView(null);
    }, 1500);
  };

  // --- SUB-VIEWS ---

  if (activeView) {
    return (
      <div className="absolute inset-0 z-50 glass-3d animate-3d-attract overflow-y-auto pb-24 text-white/90">
        <div className="sticky top-0 bg-black/40 backdrop-blur-xl border-b border-white/10 px-4 py-4 flex items-center gap-4 z-10">
          <ArrowLeft className="w-6 h-6 text-white/90 cursor-pointer hover:text-primary transition-colors" onClick={() => setActiveView(null)} />
          <h1 className="text-xl font-bold">{activeView}</h1>
        </div>

        <div className="p-6 space-y-6">
          {activeView === "Membership" && (
            <div className="text-center space-y-6">
              <div className="w-24 h-24 mx-auto bg-gradient-to-br from-primary to-accent rounded-full flex items-center justify-center neo-shadow">
                <Sparkles className="w-12 h-12 text-white" />
              </div>
              <h2 className="text-2xl font-black uppercase tracking-widest">{isMechanic ? "Pro Tier" : "Premium Tier"}</h2>
              <p className="text-white/60 text-sm">
                {isMechanic 
                  ? "Gain priority in dispatch routing, advanced analytics on local breakdown hotspots, and zero platform fees on emergency calls."
                  : "Get 24/7 priority emergency response, zero surge pricing during storms, and up to 50 miles of free towing per month."}
              </p>
              <Button onClick={handleUpgradeMembership} disabled={loading} className="w-full h-14 rounded-2xl text-lg font-black uppercase tracking-widest shadow-xl shadow-primary/20">
                {loading ? <Loader2 className="w-6 h-6 animate-spin mx-auto" /> : `Upgrade to ${isMechanic ? "Pro" : "Premium"}`}
              </Button>
            </div>
          )}

          {activeView === "Help and Support" && (
            <form onSubmit={handleSupportTicket} className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-white/50 uppercase tracking-widest">Case Subject</label>
                <Input required placeholder="E.g. Payment Issue, App Bug" className="bg-white/5 border-white/10" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-white/50 uppercase tracking-widest">Incident Details</label>
                <textarea required placeholder="Describe what happened..." className="w-full h-32 bg-white/5 border border-white/10 rounded-xl p-4 focus-visible:ring-primary outline-none" />
              </div>
              <Button type="submit" disabled={loading} className="w-full h-14 rounded-xl font-bold uppercase tracking-widest">
                {loading ? <Loader2 className="w-6 h-6 animate-spin mx-auto" /> : <><Send className="w-4 h-4 mr-2" /> Submit Ticket</>}
              </Button>
            </form>
          )}

          {activeView === "Saved Addresses" && (
            <div className="space-y-6">
              {!isMechanic && (
                 <div className="glass p-4 rounded-xl border border-white/10 flex items-center justify-between">
                   <div className="flex items-center gap-3">
                     <MapPin className="text-primary w-5 h-5" />
                     <div>
                       <p className="font-bold">Home</p>
                       <p className="text-xs text-white/50">123 Horizon Ave, Sector 4</p>
                     </div>
                   </div>
                   <CheckCircle2 className="w-5 h-5 text-success" />
                 </div>
              )}
              <form onSubmit={handleSaveAddress} className="space-y-4 pt-6 border-t border-white/10">
                <h3 className="font-bold uppercase tracking-widest text-sm text-primary mb-4">Add New Sector Record</h3>
                <Input required placeholder="Label (e.g. Work, Garage)" className="bg-white/5 border-white/10" />
                <Input required placeholder="Full Address" className="bg-white/5 border-white/10" />
                <Button type="submit" disabled={loading} variant="outline" className="w-full h-12 rounded-xl font-bold uppercase tracking-widest hover:bg-white/5">
                  {loading ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : "Save Coordinate"}
                </Button>
              </form>
            </div>
          )}

          {activeView === "Earn with MechAlert" && (
            <div className="text-center space-y-6 border border-white/10 bg-gradient-to-br from-white/5 to-transparent p-6 rounded-3xl">
              <Car className="w-16 h-16 mx-auto text-accent" />
              <h2 className="text-2xl font-black uppercase tracking-widest">Referral Grid</h2>
              <p className="text-white/60 text-sm">
                {isMechanic 
                  ? "Refer other certified mechanics to our network. Earn a 5% commission line on their first 10 successful dispatches."
                  : "Give your friends peace of mind. Share your unique code and both get LKR 20 credited to your emergency funds."}
              </p>
              <div className="bg-black/50 p-4 rounded-xl font-mono text-2xl tracking-[0.5em] text-primary font-black border border-white/5">
                {user?.name?.substring(0,3).toUpperCase()}99X
              </div>
              <Button onClick={() => toast({ title: "Copied!", description: "Referral code copied to clipboard." })} className="w-full h-12 rounded-xl font-bold uppercase tracking-widest">
                Copy Network Link
              </Button>
            </div>
          )}

          {activeView === "Payment" && (
            <div className="space-y-6">
              <div className="glass p-6 rounded-2xl border-l-4 border-l-primary flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-white/50 uppercase tracking-widest">{isMechanic ? "Current Balance" : "Credit Available"}</p>
                  <p className="text-3xl font-black font-mono mt-1">LKR {isMechanic ? "4,250.00" : "0.00"}</p>
                </div>
                <DollarSign className="w-10 h-10 text-primary opacity-50" />
              </div>
              <Button onClick={handleFinancialAction} disabled={loading} className="w-full h-14 rounded-xl text-lg font-black uppercase tracking-widest bg-white/10 hover:bg-white/20 text-white border border-white/20">
                {loading ? <Loader2 className="w-6 h-6 animate-spin mx-auto" /> : isMechanic ? "Withdraw Funds" : "Add Credit Card"}
              </Button>
            </div>
          )}

          {activeView === "About Us" && (
            <div className="text-center space-y-4 opacity-80">
              <Info className="w-12 h-12 mx-auto text-white/50" />
              <h2 className="text-xl font-black uppercase tracking-widest">MechAlert v2.5</h2>
              <p className="text-sm">Developed for instant vehicular crises response. Our algorithms connect stranded drivers with specialized mechanics at lightning speed.</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- MAIN MENU RENDER ---

  return (
    <div className="max-w-md mx-auto bg-transparent min-h-[calc(100vh-140px)] pb-24 text-white/90 relative">
      <div className="p-4 space-y-3">
        {/* Profile Details Overlay Activator */}
        <div 
          onClick={onProfileClick}
          className="glass-3d animate-3d-attract rounded-2xl p-4 flex items-center justify-between cursor-pointer hover:bg-white/10 active:scale-[0.98] transition-all"
        >
          <div className="flex items-center gap-4">
             <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center border border-primary/30 overflow-hidden">
               {user?.profilePhoto ? (
                 <img src={`${getApiBaseUrl()}${user.profilePhoto}`} alt="Profile" className="w-full h-full object-cover" />
               ) : (
                 <User className="w-5 h-5 text-primary" />
               )}
             </div>
             <div>
               <p className="font-bold text-white/90 text-[15px]">Profile Details</p>
               <p className="text-[10px] text-white/50 uppercase tracking-widest">{user?.role} Account</p>
             </div>
          </div>
          <ChevronRight className="w-5 h-5 text-white/50" />
        </div>

        {/* Dynamic Menu Items */}
        <div className="glass-3d animate-3d-attract rounded-2xl p-4 flex flex-col space-y-4 mt-4" style={{ animationDelay: '0.2s' }}>
          <MenuItem icon={<User className="w-5 h-5" />} label="Membership" onClick={() => setActiveView("Membership")} />
          <MenuItem icon={<HelpCircle className="w-5 h-5" />} label="Help and Support" onClick={() => setActiveView("Help and Support")} />
          <MenuItem icon={<Heart className="w-5 h-5" />} label="Saved Addresses" badge="New" onClick={() => setActiveView("Saved Addresses")} />
          <MenuItem icon={<Car className="w-5 h-5" />} label="Earn with MechAlert" onClick={() => setActiveView("Earn with MechAlert")} />
          <MenuItem icon={<CreditCard className="w-5 h-5" />} label="Payment" onClick={() => setActiveView("Payment")} />
          <MenuItem icon={<Info className="w-5 h-5" />} label="About Us" onClick={() => setActiveView("About Us")} />
        </div>

        {/* Logout */}
        <div 
          onClick={onLogout}
          className="glass-3d animate-3d-attract rounded-2xl p-4 flex items-center gap-4 cursor-pointer hover:bg-red-500/20 hover:border-red-500/50 text-red-400 active:scale-[0.98] transition-all mt-4" style={{ animationDelay: '0.4s' }}
        >
          <LogOut className="w-5 h-5" />
          <span className="font-bold text-[15px]">Log Out</span>
        </div>
      </div>

      <div className="mt-8 text-center text-white/40 text-sm flex items-center justify-center gap-2">
        Made in <span className="text-xl opacity-80">🇱🇰</span> with <span className="text-red-500 opacity-80">❤️</span>
      </div>
    </div>
  );
};

const MenuItem = ({ icon, label, badge, onClick }: { icon: React.ReactNode, label: string, badge?: string, onClick: () => void }) => (
  <div onClick={onClick} className="flex items-center justify-between py-2 cursor-pointer group active:scale-[0.98] transition-all">
    <div className="flex items-center gap-4 text-white/70 group-hover:text-primary transition-colors">
      {icon}
      <span className="font-semibold text-[15px]">{label}</span>
    </div>
    <div className="flex items-center gap-3">
      {badge && (
        <span className="bg-red-500/80 text-white text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider backdrop-blur-sm border border-red-400/50 shadow-[0_0_10px_rgba(239,68,68,0.5)]">
          {badge}
        </span>
      )}
      <ChevronRight className="w-5 h-5 text-white/30 group-hover:text-primary transition-colors" />
    </div>
  </div>
);

export default AccountTab;
