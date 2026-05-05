import { useState, useEffect, useRef } from "react";
import { ArrowLeft, User, Mail, Calendar, Settings, Info, Bell, Wrench, Phone, Loader2, CheckCircle2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { updateProfile, uploadProfilePhoto, getApiBaseUrl } from "@/lib/api";

interface ProfileViewProps {
  user: any;
  onBack: () => void;
  onLogout: () => void;
}

const ProfileView = ({ user, onBack, onLogout }: ProfileViewProps) => {
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    name: user?.name || "",
    phone: user?.phone || "+94 ",
    birthday: user?.birthday ? user.birthday.split('T')[0] : "",
    gender: user?.gender || "",
    language: user?.language || "English"
  });
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [uploadStatus, setUploadStatus] = useState<"idle" | "uploading" | "uploaded">("idle");
  const [profilePhoto, setProfilePhoto] = useState(user?.profilePhoto || null);
  const initialDataRef = useRef(formData);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Update profile photo when user prop changes
  useEffect(() => {
    if (user?.profilePhoto) {
      setProfilePhoto(user.profilePhoto);
    }
  }, [user?.profilePhoto]);

  useEffect(() => {
    if (JSON.stringify(formData) === JSON.stringify(initialDataRef.current)) return;

    const timer = setTimeout(async () => {
      try {
        setSaveStatus("saving");
        const userId = user?.id || user?._id;
        // Only send phone if it's a valid format (+94 followed by 9 digits)
        const dataToSend = { ...formData };
        const phoneClean = dataToSend.phone.replace(/\s/g, '');
        if (!/^\+94\d{9}$/.test(phoneClean)) {
          delete dataToSend.phone;
        }
        const res = await updateProfile(userId, dataToSend);
        localStorage.setItem("mechalert_user", JSON.stringify(res.user));
        initialDataRef.current = formData;
        setSaveStatus("saved");
        setTimeout(() => setSaveStatus("idle"), 2000);
      } catch (err: any) {
        setSaveStatus("idle");
        toast({ title: "Error", description: err.message || "Failed to update profile", variant: "destructive" });
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [formData, user, toast]);

  const handleSave = async () => {
    // Manually trigger if needed
    if (saveStatus === "saving") return;
    try {
      setSaveStatus("saving");
      const userId = user?.id || user?._id;
      // Only send phone if it's a valid format (+94 followed by 9 digits)
      const dataToSend = { ...formData };
      const phoneClean = dataToSend.phone.replace(/\s/g, '');
      if (!/^\+94\d{9}$/.test(phoneClean)) {
        delete dataToSend.phone;
      }
      const res = await updateProfile(userId, dataToSend);
      localStorage.setItem("mechalert_user", JSON.stringify(res.user));
      initialDataRef.current = formData;
      setSaveStatus("saved");
      toast({ title: "Success", description: "Profile updated successfully!" });
      setTimeout(() => setSaveStatus("idle"), 2000);
    } catch (err: any) {
      setSaveStatus("idle");
      toast({ title: "Error", description: err.message || "Failed to update profile", variant: "destructive" });
    }
  };

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleFileInputClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast({ title: "Error", description: "File size must be less than 10MB", variant: "destructive" });
      return;
    }

    try {
      setUploadStatus("uploading");
      const userId = user?.id || user?._id;
      const res = await uploadProfilePhoto(userId, file);
      
      // Update profile photo in state
      setProfilePhoto(res.photoUrl);
      
      // Update user in localStorage
      localStorage.setItem("mechalert_user", JSON.stringify(res.user));
      
      setUploadStatus("uploaded");
      toast({ title: "Success", description: "Profile photo uploaded successfully!" });
      setTimeout(() => setUploadStatus("idle"), 2000);
    } catch (err: any) {
      setUploadStatus("idle");
      toast({ title: "Error", description: err.message || "Failed to upload photo", variant: "destructive" });
    }

    // Clear the input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="max-w-md mx-auto bg-transparent min-h-screen pb-24 absolute inset-0 z-50 overflow-y-auto">
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Header */}
      <div className="sticky top-0 bg-black/40 backdrop-blur-xl border-b border-white/10 px-4 py-4 flex items-center justify-between z-10 glass-3d">
        <div className="flex items-center gap-4">
          <ArrowLeft className="w-6 h-6 text-white/90 cursor-pointer hover:text-primary transition-colors" onClick={onBack} />
          <h1 className="text-xl font-bold text-white/90">Your profile</h1>
        </div>
        <Button size="sm" onClick={handleSave} disabled={saveStatus === "saving"} className="bg-primary/20 text-primary hover:bg-primary/40 border border-primary/50 rounded-full h-8 px-4 font-bold tracking-widest text-[10px] uppercase transition-all duration-300">
          {saveStatus === "saving" ? <Loader2 className="w-3 h-3 animate-spin" /> : saveStatus === "saved" ? <><CheckCircle2 className="w-3 h-3 mr-1" /> Saved</> : "Save"}
        </Button>
      </div>

      <div className="p-4 space-y-8">
        {/* Profile Picture Section */}
        <div 
          onClick={handleFileInputClick}
          className="glass-3d animate-3d-attract rounded-2xl flex items-center gap-4 p-4 border border-white/10 cursor-pointer group hover:bg-white/5 transition-all relative overflow-hidden"
        >
          <div className="w-12 h-12 rounded-full border-2 border-dashed border-white/30 flex items-center justify-center bg-transparent group-hover:border-primary transition-colors overflow-hidden">
            {profilePhoto ? (
              <img src={`${getApiBaseUrl()}${profilePhoto}`} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <User className="w-6 h-6 text-white/50 group-hover:text-primary transition-colors" />
            )}
          </div>
          <div className="flex-1">
            <p className="font-semibold text-white/90 text-[15px]">
              {profilePhoto ? "Update profile picture" : "Add profile picture"} 
              <span className="text-primary ml-1 text-xs px-1 rounded-full bg-primary/20">!</span>
            </p>
          </div>
          <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center">
            {uploadStatus === "uploading" ? (
              <Loader2 className="w-3 h-3 text-primary animate-spin" />
            ) : uploadStatus === "uploaded" ? (
              <CheckCircle2 className="w-3 h-3 text-primary" />
            ) : (
              <Upload className="w-3 h-3 text-white/50 group-hover:text-primary transition-colors" />
            )}
          </div>
        </div>

        {/* Profile Details List */}
        <div className="space-y-4 glass-3d animate-3d-attract rounded-2xl p-4" style={{ animationDelay: '0.2s' }}>
          <ProfileItem 
            icon={<User />} 
            label="Full Name" 
            value={formData.name}
            onChange={(val) => handleChange("name", val)}
          />
          <ProfileItem 
            icon={<Phone />} 
            label="Mobile" 
            value={formData.phone}
            onChange={(val) => {
              if (!val.startsWith("+94 ")) {
                if (val.startsWith("+94")) val = "+94 " + val.slice(3).trim();
                else val = "+94 " + val.replace(/^\+?9?4?\s*/, '');
              }
              handleChange("phone", val);
            }}
          />
          <ProfileItem 
            icon={<Mail />} 
            label="E-mail" 
            value={user?.email} 
            badge="Unverified" 
            readOnly
          />
          <ProfileItem 
            icon={<Calendar />} 
            label="Birthday" 
            value={formData.birthday}
            placeholder="Add your birthday"
            onChange={(val) => handleChange("birthday", val)}
            type="date"
          />
          <ProfileItem 
            icon={<User className="text-white/40" />} 
            label="Gender" 
            value={formData.gender}
            placeholder="Select your gender"
            onChange={(val) => handleChange("gender", val)}
          />
        </div>

        {/* Preferences */}
        <div className="pt-2">
          <h2 className="text-sm font-semibold text-white/40 uppercase tracking-widest mb-4 px-1">Your preferences</h2>
          <div className="space-y-4 glass-3d animate-3d-attract rounded-2xl p-4" style={{ animationDelay: '0.4s' }}>
            <ProfileItem 
              icon={<span className="font-serif font-black text-white/50">A文</span>} 
              label="Language" 
              value={formData.language}
              onChange={(val) => handleChange("language", val)}
            />
            <ProfileItem 
              icon={<Bell className="text-white/80" fill="currentColor" />} 
              label="Add emergency contact(s)" 
              value="Add emergency contact(s)" 
              isAction
              readOnly
            />
            <ProfileItem 
              icon={<Wrench />} 
              label="Additional settings" 
              value="" 
              isAction
              readOnly
            />
          </div>
        </div>

        {/* Logout Button */}
        <div className="pt-8 pb-6 px-4 animate-3d-attract" style={{ animationDelay: '0.6s' }}>
          <Button 
            variant="outline" 
            size="lg" 
            className="w-full h-14 rounded-full border border-red-500/30 text-red-400 font-bold text-[15px] hover:border-red-500 hover:bg-red-500/20 active:scale-95 transition-all glass-3d"
            onClick={onLogout}
          >
            Logout
          </Button>
        </div>
      </div>
    </div>
  );
};

const ProfileItem = ({ icon, label, value, badge, isAction, onChange, readOnly, type = "text", placeholder }: any) => {
  return (
    <div className={`flex items-start gap-4 group px-2 p-2 rounded-xl transition-colors -mx-2 ${readOnly ? '' : 'hover:bg-white/5 focus-within:bg-white/5'}`}>
      <div className="w-6 h-6 flex items-center justify-center opacity-70 group-hover:opacity-100 group-hover:text-primary transition-colors mt-0.5 text-white/70">
        {typeof icon === "string" ? <span className="text-xl">{icon}</span> : icon}
      </div>
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <p className={`text-[13px] ${isAction ? 'text-white/70 font-semibold' : 'text-white/50 font-medium'} leading-none`}>
            {label}
          </p>
          {badge && (
            <span className="bg-red-500/80 text-white text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider backdrop-blur-sm border border-red-400/50 shadow-[0_0_10px_rgba(239,68,68,0.5)]">
              {badge}
            </span>
          )}
        </div>
        
        {isAction ? (
          <p className="mt-1.5 font-semibold text-[15px] text-white cursor-pointer">{value}</p>
        ) : readOnly ? (
          <p className="mt-1.5 font-semibold text-[15px] text-white/70">{value || "—"}</p>
        ) : (
          <input
            type={type}
            className="w-full mt-1 bg-transparent border-0 border-b border-transparent focus:border-primary focus:ring-0 text-[15px] font-semibold text-white/90 placeholder:text-white/30 p-0 focus:outline-none transition-colors rounded-none"
            value={value}
            onChange={(e) => onChange?.(e.target.value)}
            placeholder={placeholder || label}
          />
        )}
      </div>
      {(isAction || !readOnly) && (
        <div className="opacity-0 group-hover:opacity-100 transition-opacity">
          <span className="text-white/30 text-xl font-light">›</span>
        </div>
      )}
    </div>
  );
};

export default ProfileView;
