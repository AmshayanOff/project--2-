import { Home, List, Bell, User, DollarSign } from "lucide-react";

interface BottomNavProps {
  activeTab: "home" | "activities" | "payments" | "notification" | "account";
  setActiveTab: (tab: "home" | "activities" | "payments" | "notification" | "account") => void;
  notificationCount?: number;
}

const BottomNav = ({ activeTab, setActiveTab, notificationCount = 0 }: BottomNavProps) => {
  const tabs = [
    { id: "home", label: "Home", icon: Home },
    { id: "activities", label: "Activities", icon: List },
    { id: "payments", label: "Payments", icon: DollarSign },
    { id: "notification", label: "Notification", icon: Bell },
    { id: "account", label: "Account", icon: User },
  ] as const;

  return (
    <div className="fixed bottom-0 left-0 right-0 glass-3d border-t border-white/10 pb-safe pt-2 px-6 z-40 shadow-[0_-10px_40px_rgba(0,0,0,0.3)] mx-auto max-w-md w-full rounded-t-[2rem] sm:rounded-none sm:max-w-full flex justify-around items-center h-20 backdrop-blur-2xl">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        const Icon = tab.icon;
        
        return (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className="flex flex-col items-center justify-center gap-1.5 min-w-[64px] group relative"
          >
            <div className={`
              w-10 h-10 rounded-full flex items-center justify-center transition-all duration-500
              ${isActive ? "bg-primary text-white shadow-[0_0_15px_rgba(79,70,229,0.5)] scale-110" : "bg-transparent text-white/40 group-hover:bg-white/10 group-hover:text-white/90"}
            `}>
              <Icon 
                className={`w-5 h-5 transition-all duration-300 ${isActive ? "fill-current" : ""}`} 
                strokeWidth={isActive ? 2.5 : 2} 
              />
              
              {tab.id === "notification" && notificationCount > 0 && (
                <span className="absolute top-0 right-0 w-5 h-5 bg-destructive text-white text-[10px] font-black rounded-full flex items-center justify-center border-2 border-background animate-bounce shadow-lg">
                  {notificationCount > 9 ? "9+" : notificationCount}
                </span>
              )}
            </div>
            <span className={`text-[11px] font-bold tracking-wide transition-colors duration-300 ${isActive ? "text-primary drop-shadow-[0_0_5px_rgba(79,70,229,0.5)]" : "text-white/40 group-hover:text-white/90"}`}>
              {tab.label}
            </span>
          </button>
        );
      })}
    </div>
  );
};

export default BottomNav;
