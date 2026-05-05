import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Menu, X, Wrench } from "lucide-react";

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 glass">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-lg bg-accent flex items-center justify-center">
              <Wrench className="w-5 h-5 text-accent-foreground" />
            </div>
            <span className="font-display text-xl font-bold text-foreground">
              Mech<span className="text-accent">Alert</span>
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-6">
            <Link to="/" className={`text-sm font-medium transition-colors ${isActive("/") ? "text-accent" : "text-muted-foreground hover:text-foreground"}`}>
              Home
            </Link>
            <Link to="/about" className={`text-sm font-medium transition-colors ${isActive("/about") ? "text-accent" : "text-muted-foreground hover:text-foreground"}`}>
              About
            </Link>
            <Link to="/login" className={`text-sm font-medium transition-colors ${isActive("/login") ? "text-accent" : "text-muted-foreground hover:text-foreground"}`}>
              Login
            </Link>
            <Link to="/register">
              <Button variant="accent" size="sm">Get Started</Button>
            </Link>
          </div>

          <button className="md:hidden text-foreground" onClick={() => setIsOpen(!isOpen)}>
            {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {isOpen && (
          <div className="md:hidden pb-4 animate-slide-up">
            <div className="flex flex-col gap-3">
              <Link to="/" className="text-sm font-medium text-muted-foreground hover:text-foreground px-2 py-1" onClick={() => setIsOpen(false)}>Home</Link>
              <Link to="/about" className="text-sm font-medium text-muted-foreground hover:text-foreground px-2 py-1" onClick={() => setIsOpen(false)}>About</Link>
              <Link to="/login" className="text-sm font-medium text-muted-foreground hover:text-foreground px-2 py-1" onClick={() => setIsOpen(false)}>Login</Link>
              <Link to="/register" onClick={() => setIsOpen(false)}>
                <Button variant="accent" size="sm" className="w-full">Get Started</Button>
              </Link>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
