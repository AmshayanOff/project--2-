import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Wrench, User, Mail, Lock, Phone, Car } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { register } from "@/lib/api";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const Register = () => {
  const [searchParams] = useSearchParams();
  const initialRole = (searchParams.get("role") as "driver" | "mechanic") || "driver";
  const [role, setRole] = useState<"driver" | "mechanic">(initialRole);
  const [form, setForm] = useState({ name: "", email: "", phone: "+94 ", password: "", vehicle: "", specialization: "", workshop: "" });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const update = (field: string, value: string) => setForm({ ...form, [field]: value });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Validate required fields
      if (!form.name.trim() || !form.email.trim() || !form.password || !form.phone.trim()) {
        toast({ title: "Validation Error", description: "Please fill in all required fields" });
        setLoading(false);
        return;
      }

      if (role === "mechanic") {
        if (!form.specialization.trim()) {
          toast({ title: "Validation Error", description: "Please select a specialization" });
          setLoading(false);
          return;
        }
        if (!form.workshop.trim()) {
          toast({ title: "Validation Error", description: "Please enter your workshop name" });
          setLoading(false);
          return;
        }
      }

      if (role === "driver") {
        if (!form.vehicle.trim()) {
          toast({ title: "Validation Error", description: "Please enter your vehicle information" });
          setLoading(false);
          return;
        }
      }

      await register({
        name: form.name,
        email: form.email,
        password: form.password,
        phone: form.phone,
        role,
        vehicle: form.vehicle || undefined,
        specialization: form.specialization || undefined,
        workshop: form.workshop || undefined,
      });

      toast({ title: "Registration Successful", description: `Account created as ${role}. Redirecting to login...` });
      navigate("/login");
    } catch (error) {
      toast({ title: "Registration Failed", description: error instanceof Error ? error.message : "Unable to register" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-mesh font-display">
      <Navbar />
      <main className="pt-24 pb-20 flex items-center justify-center">
        <div className="w-full max-w-md px-4 perspective-1000">
          <div className="glass-3d rounded-[2rem] p-8 shadow-2xl animate-3d-attract">
            <div className="text-center mb-8">
              <div className="w-14 h-14 rounded-xl bg-accent flex items-center justify-center mx-auto mb-4">
                <Wrench className="w-7 h-7 text-accent-foreground" />
              </div>
              <h1 className="font-display text-2xl font-bold text-foreground">Create Account</h1>
              <p className="text-sm text-muted-foreground mt-1">Join MechAlert today</p>
            </div>

            <div className="flex gap-2 bg-white/5 border border-white/10 rounded-[1.25rem] p-1.5 mb-8 shadow-inner overflow-hidden">
              {(["driver", "mechanic"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={`flex-1 py-3 text-[10px] font-extrabold uppercase tracking-[0.2em] rounded-xl transition-all ${role === r
                    ? "bg-primary text-white shadow-lg shadow-primary/30 scale-100"
                    : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                    }`}
                >
                  {r}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Full Name</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input placeholder="John Doe" value={form.name} onChange={(e) => update("name", e.target.value)} className="pl-10" required />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input type="email" placeholder="you@example.com" value={form.email} onChange={(e) => update("email", e.target.value)} className="pl-10" required />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Phone Number</Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input type="tel" placeholder="+94 77 123 4567" value={form.phone} onChange={(e) => {
                    let val = e.target.value;
                    if (!val.startsWith("+94 ")) {
                      if (val.startsWith("+94")) val = "+94 " + val.slice(3).trim();
                      else val = "+94 " + val.replace(/^\+?9?4?\s*/, '');
                    }
                    update("phone", val);
                  }} className="pl-10" required />
                </div>
              </div>

              {role === "driver" && (
                <div className="space-y-2">
                  <Label>Vehicle Info</Label>
                  <div className="relative">
                    <Car className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input placeholder="e.g., Toyota Corolla 2018" value={form.vehicle} onChange={(e) => update("vehicle", e.target.value)} className="pl-10" />
                  </div>
                </div>
              )}

              {role === "mechanic" && (
                <>
                  <div className="space-y-2">
                    <Label>Specialization</Label>
                    <Select value={form.specialization} onValueChange={(v) => update("specialization", v)}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select expertise" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="General Service">General Service</SelectItem>
                        <SelectItem value="Engine Issues">Engine Issues</SelectItem>
                        <SelectItem value="Electrical">Electrical</SelectItem>
                        <SelectItem value="Transmission">Transmission</SelectItem>
                        <SelectItem value="Brakes">Brakes</SelectItem>
                        <SelectItem value="Tire Change">Tire Change</SelectItem>
                        <SelectItem value="Battery">Battery</SelectItem>
                        <SelectItem value="Cooling System">Cooling System</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Workshop Name</Label>
                    <Input placeholder="e.g., Quick Fix Garage" value={form.workshop} onChange={(e) => update("workshop", e.target.value)} required />
                  </div>
                </>
              )}

              <div className="space-y-2">
                <Label>Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input type="password" placeholder="••••••••" value={form.password} onChange={(e) => update("password", e.target.value)} className="pl-10" required />
                </div>
              </div>

              <Button type="submit" variant="hero" className="w-full" size="lg">
                Create Account
              </Button>
            </form>

            <p className="text-center text-sm text-muted-foreground mt-6">
              Already have an account?{" "}
              <Link to="/login" className="text-accent font-medium hover:underline">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Register;
