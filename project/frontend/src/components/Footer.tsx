import { Link } from "react-router-dom";
import { Wrench, Mail, Phone, MapPin } from "lucide-react";

const Footer = () => {
  return (
    <footer className="bg-foreground text-background/80">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-lg bg-accent flex items-center justify-center">
                <Wrench className="w-5 h-5 text-accent-foreground" />
              </div>
              <span className="font-display text-xl font-bold text-background">
                Mech<span className="text-accent">Alert</span>
              </span>
            </div>
            <p className="text-sm text-background/60">
              Your trusted roadside assistance platform connecting drivers with nearby mechanics instantly.
            </p>
          </div>

          <div>
            <h4 className="font-display font-semibold text-background mb-4">Quick Links</h4>
            <div className="space-y-2">
              <Link to="/" className="block text-sm text-background/60 hover:text-accent transition-colors">Home</Link>
              <Link to="/about" className="block text-sm text-background/60 hover:text-accent transition-colors">About</Link>
              <Link to="/login" className="block text-sm text-background/60 hover:text-accent transition-colors">Login</Link>
              <Link to="/register" className="block text-sm text-background/60 hover:text-accent transition-colors">Register</Link>
            </div>
          </div>

          <div>
            <h4 className="font-display font-semibold text-background mb-4">For Users</h4>
            <div className="space-y-2">
              <Link to="/login?role=driver" className="block text-sm text-background/60 hover:text-accent transition-colors">Driver Dashboard</Link>
              <Link to="/login?role=mechanic" className="block text-sm text-background/60 hover:text-accent transition-colors">Mechanic Portal</Link>
              <Link to="/login?role=admin" className="block text-sm text-background/60 hover:text-accent transition-colors">Admin Panel</Link>
            </div>
          </div>

          <div>
            <h4 className="font-display font-semibold text-background mb-4">Contact</h4>
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm text-background/60">
                <MapPin className="w-4 h-4 text-accent" />
                Batticaloa, Eastern Province, Sri Lanka
              </div>
              <div className="flex items-center gap-2 text-sm text-background/60">
                <Phone className="w-4 h-4 text-accent" />
                +94 65 222 0000
              </div>
              <div className="flex items-center gap-2 text-sm text-background/60">
                <Mail className="w-4 h-4 text-accent" />
                support@mechalert.lk
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-background/10 mt-8 pt-8 text-center">
          <p className="text-sm text-background/40">
            © {new Date().getFullYear()} MechAlert. All rights reserved. Eastern University, Sri Lanka.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
