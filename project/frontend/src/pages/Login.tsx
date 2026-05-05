import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Wrench, Mail, Lock, Eye, EyeOff } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { login } from "@/lib/api";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<"driver" | "mechanic" | "admin">("driver");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const result = await login({ email, password, role });
      localStorage.setItem("mechalert_token", result.token);
      localStorage.setItem("mechalert_user", JSON.stringify(result.user));

      toast({ title: "Login Successful", description: `Welcome back, ${result.user.name || role}!` });

      if (role === "driver") navigate("/driver-dashboard");
      else if (role === "mechanic") navigate("/mechanic-dashboard");
      else navigate("/admin");
    } catch (error) {
      toast({ title: "Login Failed", description: error instanceof Error ? error.message : "Unknown error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-mesh font-display">
      <Navbar />
      <main className="pt-24 pb-20 flex items-center justify-center min-h-screen">
        <div className="w-full max-w-md px-4 perspective-1000">
          <div className="glass-3d rounded-[2rem] p-8 shadow-2xl animate-3d-attract">
            <div className="text-center mb-8">
              <div className="w-14 h-14 rounded-xl bg-accent flex items-center justify-center mx-auto mb-4">
                <Wrench className="w-7 h-7 text-accent-foreground" />
              </div>
              <h1 className="font-display text-2xl font-bold text-foreground">Welcome Back</h1>
              <p className="text-sm text-muted-foreground mt-1">Sign in to your MechAlert account</p>
            </div>

            <div className="flex gap-2 bg-blue/5 border border-white/10 rounded-[1.25rem] p-1.5 mb-8 shadow-inner overflow-hidden">
              {(["driver", "mechanic", "admin"] as const).map((r) => (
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

            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10 pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <Button type="submit" variant="hero" className="w-full" size="lg" disabled={loading}>
                {loading ? "Signing In..." : "Sign In"}
              </Button>
            </form>

            <p className="text-center text-sm text-muted-foreground mt-6">
              Don't have an account? <Link to="/register" className="text-accent font-medium hover:underline">Register here</Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Login;
