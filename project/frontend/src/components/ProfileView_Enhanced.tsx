import { useState, useEffect, useRef } from "react";
import { ArrowLeft, User, Mail, Calendar, Settings, Info, Bell, Wrench, Phone, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { updateProfile } from "@/lib/api";
import { validateName, validatePhone, formatPhone, validateBirthday, validateGender } from "@/utils/validation";

interface ProfileViewProps {
  user: any;
  onBack: () => void;
  onLogout: () => void;
}

interface FormData {
  name: string;
  phone: string;
  birthday: string;
  gender: string;
  language: string;
}

interface FieldErrors {
  [key: string]: string;
}

const ProfileView = ({ user, onBack, onLogout }: ProfileViewProps) => {
  const { toast } = useToast();
  const [formData, setFormData] = useState<FormData>({
    name: user?.name || "",
    phone: user?.phone || "+94 ",
    birthday: user?.birthday ? user.birthday.split('T')[0] : "",
    gender: user?.gender || "",
    language: user?.language || "English"
  });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [isDirty, setIsDirty] = useState(false);
  const initialDataRef = useRef(formData);
  const saveTimeoutRef = useRef<NodeJS.Timeout>();

  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, []);

  // Validate all fields
  const validateForm = (): { valid: boolean; errors: FieldErrors } => {
    const errors: FieldErrors = {};

    const nameValidation = validateName(formData.name);
    if (!nameValidation.valid) errors.name = nameValidation.error || "";

    const phoneValidation = validatePhone(formData.phone);
    if (!phoneValidation.valid) errors.phone = phoneValidation.error || "";

    const birthdayValidation = validateBirthday(formData.birthday);
    if (!birthdayValidation.valid) errors.birthday = birthdayValidation.error || "";

    const genderValidation = validateGender(formData.gender);
    if (!genderValidation.valid) errors.gender = genderValidation.error || "";

    return {
      valid: Object.keys(errors).length === 0,
      errors
    };
  };

  // Auto-save with validation
  useEffect(() => {
    if (JSON.stringify(formData) === JSON.stringify(initialDataRef.current)) {
      setIsDirty(false);
      return;
    }

    setIsDirty(true);

    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);

    saveTimeoutRef.current = setTimeout(async () => {
      const { valid, errors } = validateForm();

      if (!valid) {
        setFieldErrors(errors);
        setSaveStatus("error");
        toast({ 
          title: "Validation Error", 
          description: Object.values(errors)[0], 
          variant: "destructive" 
        });
        return;
      }

      try {
        setSaveStatus("saving");
        setFieldErrors({});
        const userId = user?.id || user?._id;
        const res = await updateProfile(userId, formData);
        localStorage.setItem("mechalert_user", JSON.stringify(res.user));
        initialDataRef.current = formData;
        setSaveStatus("saved");
        setIsDirty(false);
        setTimeout(() => setSaveStatus("idle"), 2000);
      } catch (err: any) {
        setSaveStatus("error");
        const errorMessage = err.message || "Failed to update profile";
        setFieldErrors({ form: errorMessage });
        toast({ 
          title: "Error", 
          description: errorMessage, 
          variant: "destructive" 
        });
      }
    }, 1500);
  }, [formData, user, toast]);

  const handleChange = (field: keyof FormData, value: string) => {
    let processedValue = value;

    // Special handling for phone
    if (field === "phone") {
      processedValue = formatPhone(value);
    }

    setFormData(prev => ({ ...prev, [field]: processedValue }));
    // Clear field error on change
    if (fieldErrors[field]) {
      setFieldErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const handleManualSave = async () => {
    if (saveStatus === "saving") return;

    const { valid, errors } = validateForm();

    if (!valid) {
      setFieldErrors(errors);
      setSaveStatus("error");
      toast({ 
        title: "Validation Error", 
        description: Object.values(errors)[0], 
        variant: "destructive" 
      });
      return;
    }

    try {
      setSaveStatus("saving");
      setFieldErrors({});
      const userId = user?.id || user?._id;
      const res = await updateProfile(userId, formData);
      localStorage.setItem("mechalert_user", JSON.stringify(res.user));
      initialDataRef.current = formData;
      setSaveStatus("saved");
      setIsDirty(false);
      toast({ title: "Success", description: "Profile updated successfully!" });
      setTimeout(() => setSaveStatus("idle"), 2000);
    } catch (err: any) {
      setSaveStatus("error");
      const errorMessage = err.message || "Failed to update profile";
      setFieldErrors({ form: errorMessage });
      toast({ 
        title: "Error", 
        description: errorMessage, 
        variant: "destructive" 
      });
    }
  };

  return (
    <div className="max-w-md mx-auto bg-transparent min-h-screen pb-24 absolute inset-0 z-50 overflow-y-auto">
      {/* Header */}
      <div className="sticky top-0 bg-black/40 backdrop-blur-xl border-b border-white/10 px-4 py-4 flex items-center justify-between z-10 glass-3d">
        <div className="flex items-center gap-4">
          <ArrowLeft className="w-6 h-6 text-white/90 cursor-pointer hover:text-primary transition-colors" onClick={onBack} />
          <h1 className="text-xl font-bold text-white/90">Your profile</h1>
        </div>
        <Button 
          size="sm" 
          onClick={handleManualSave} 
          disabled={saveStatus === "saving" || !isDirty}
          className={`rounded-full h-8 px-4 font-bold tracking-widest text-[10px] uppercase transition-all duration-300 ${
            saveStatus === "error" 
              ? "bg-destructive/20 text-destructive hover:bg-destructive/40 border border-destructive/50"
              : "bg-primary/20 text-primary hover:bg-primary/40 border border-primary/50"
          }`}
        >
          {saveStatus === "saving" && <Loader2 className="w-3 h-3 animate-spin" />}
          {saveStatus === "saved" && <CheckCircle2 className="w-3 h-3 mr-1" />}
          {saveStatus === "error" && <AlertCircle className="w-3 h-3 mr-1" />}
          <span>
            {saveStatus === "saving" ? "Saving..." : saveStatus === "saved" ? "Saved" : saveStatus === "error" ? "Error" : "Save"}
          </span>
        </Button>
      </div>

      {/* Form Error Alert */}
      {fieldErrors.form && (
        <div className="m-4 p-4 bg-destructive/10 border border-destructive/30 rounded-xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-destructive text-sm">{fieldErrors.form}</p>
          </div>
        </div>
      )}

      <div className="p-4 space-y-8">
        {/* Profile Picture Section */}
        <div className="glass-3d animate-3d-attract rounded-2xl flex items-center gap-4 p-4 border border-white/10 cursor-pointer group hover:bg-white/5 transition-all">
          <div className="w-12 h-12 rounded-full border-2 border-dashed border-white/30 flex items-center justify-center bg-transparent group-hover:border-primary transition-colors">
            <User className="w-6 h-6 text-white/50 group-hover:text-primary transition-colors" />
          </div>
          <div className="flex-1">
            <p className="font-semibold text-white/90 text-[15px]">Add profile picture <span className="text-primary ml-1 text-xs px-1 rounded-full bg-primary/20">!</span></p>
          </div>
        </div>

        {/* Profile Details List */}
        <div className="space-y-4 glass-3d animate-3d-attract rounded-2xl p-4" style={{ animationDelay: '0.2s' }}>
          <FormField 
            icon={<User />} 
            label="Full Name" 
            value={formData.name}
            error={fieldErrors.name}
            onChange={(val) => handleChange("name", val)}
            placeholder="Your full name"
            required
          />
          <FormField 
            icon={<Phone />} 
            label="Mobile" 
            value={formData.phone}
            error={fieldErrors.phone}
            onChange={(val) => handleChange("phone", val)}
            placeholder="+94 77 123 4567"
            required
          />
          <FormField 
            icon={<Mail />} 
            label="E-mail" 
            value={user?.email} 
            badge="Unverified" 
            readOnly
            helperText="Email cannot be changed"
          />
          <FormField 
            icon={<Calendar />} 
            label="Birthday" 
            value={formData.birthday}
            error={fieldErrors.birthday}
            onChange={(val) => handleChange("birthday", val)}
            placeholder="YYYY-MM-DD"
            type="date"
            helperText="Must be 16+ years old"
          />
          <FormField 
            icon={<User className="text-white/40" />} 
            label="Gender" 
            value={formData.gender}
            error={fieldErrors.gender}
            onChange={(val) => handleChange("gender", val)}
            type="select"
            options={["Male", "Female", "Other", "Prefer not to say"]}
          />
        </div>

        {/* Preferences */}
        <div className="pt-2">
          <h2 className="text-sm font-semibold text-white/40 uppercase tracking-widest mb-4 px-1">Your preferences</h2>
          <div className="space-y-4 glass-3d animate-3d-attract rounded-2xl p-4" style={{ animationDelay: '0.4s' }}>
            <FormField 
              icon={<span className="font-serif font-black text-white/50">A文</span>} 
              label="Language" 
              value={formData.language}
              onChange={(val) => handleChange("language", val)}
              type="select"
              options={["English", "සිංහල", "தமிழ்"]}
            />
            <FormField 
              icon={<Bell className="text-white/80" fill="currentColor" />} 
              label="Emergency contacts" 
              value="Coming soon" 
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

interface FormFieldProps {
  icon: React.ReactNode;
  label: string;
  value?: string;
  badge?: string;
  isAction?: boolean;
  onChange?: (val: string) => void;
  readOnly?: boolean;
  type?: string;
  placeholder?: string;
  error?: string;
  helperText?: string;
  options?: string[];
  required?: boolean;
}

const FormField = ({ 
  icon, 
  label, 
  value, 
  badge, 
  isAction, 
  onChange, 
  readOnly, 
  type = "text", 
  placeholder,
  error,
  helperText,
  options,
  required 
}: FormFieldProps) => {
  return (
    <div className={`space-y-2 group px-2 -mx-2 rounded-xl transition-colors ${readOnly ? '' : 'hover:bg-white/5 focus-within:bg-white/5'}`}>
      <div className="flex items-center gap-4">
        <div className="w-6 h-6 flex items-center justify-center opacity-70 group-hover:opacity-100 group-hover:text-primary transition-colors text-white/70">
          {typeof icon === "string" ? <span className="text-xl">{icon}</span> : icon}
        </div>
        <div className="flex-1 flex items-center gap-2">
          <p className={`text-[13px] ${isAction ? 'text-white/70 font-semibold' : 'text-white/50 font-medium'} leading-none`}>
            {label}
            {required && <span className="text-destructive">*</span>}
          </p>
          {badge && (
            <span className="bg-red-500/80 text-white text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider border border-red-400/50">
              {badge}
            </span>
          )}
        </div>
      </div>
      
      {type === "select" && options && !readOnly ? (
        <select
          value={value || ""}
          onChange={(e) => onChange?.(e.target.value)}
          className={`w-full bg-white/5 border rounded-lg px-3 py-2 text-white/90 placeholder:text-white/30 focus:outline-none focus:ring-1 transition-all ${
            error ? 'border-destructive/50 focus:ring-destructive' : 'border-white/10 focus:ring-primary'
          }`}
        >
          <option value="">Select {label.toLowerCase()}</option>
          {options.map(opt => (
            <option key={opt} value={opt} className="bg-slate-900">{opt}</option>
          ))}
        </select>
      ) : (
        <Input
          type={type}
          value={value || ""}
          onChange={(e) => onChange?.(e.target.value)}
          placeholder={placeholder}
          readOnly={readOnly}
          disabled={readOnly}
          className={`bg-white/5 text-white/90 placeholder:text-white/30 focus-visible:ring-1 transition-all ${
            error ? 'border-destructive/50 focus-visible:ring-destructive' : 'border-white/10 focus-visible:ring-primary'
          } ${readOnly ? 'opacity-50 cursor-not-allowed' : ''}`}
        />
      )}
      
      {error && (
        <div className="flex items-center gap-2 text-destructive text-xs">
          <AlertCircle className="w-3 h-3" />
          <span>{error}</span>
        </div>
      )}
      
      {helperText && !error && (
        <p className="text-xs text-white/40">{helperText}</p>
      )}
    </div>
  );
};

export default ProfileView;
