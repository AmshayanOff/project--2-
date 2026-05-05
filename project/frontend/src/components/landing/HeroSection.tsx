import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { AlertTriangle, MapPin, Clock, Car } from "lucide-react";
import heroImage from "@/assets/hero-illustration.jpg";

const HeroSection = () => {
  return (
    <section className="relative min-h-screen flex items-center pt-16 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5" />
      <div className="container mx-auto px-4 relative z-10">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-8 animate-slide-up">
            <div className="inline-flex items-center gap-2 bg-accent/10 text-accent px-4 py-2 rounded-full text-sm font-medium">
              <AlertTriangle className="w-4 h-4" />
              Roadside Assistance Made Easy
            </div>

            <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-bold leading-tight text-foreground">
              <span className="text-gradient">Mech Alert System</span>
            </h1>

            <p className="text-lg text-muted-foreground max-w-lg">
              MechAlert instantly connects stranded drivers with nearby verified mechanics using real-time GPS tracking. Fast, reliable, and transparent — help is just one tap away.
            </p>

            <div className="flex flex-wrap gap-4">
              <Link to="/register">
                <Button variant="hero" size="xl">
                  <AlertTriangle className="w-5 h-5" />
                  Get Started Free
                </Button>
              </Link>
              <Link to="/about">
                <Button variant="outline" size="xl">Learn More</Button>
              </Link>
            </div>

            <div className="flex flex-wrap gap-6 pt-4">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <MapPin className="w-4 h-4 text-accent" />
                GPS-based tracking
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="w-4 h-4 text-accent" />
                Average 15 min response
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Car className="w-4 h-4 text-accent" />
                24/7 availability
              </div>
            </div>
          </div>

          <div className="relative animate-fade-in">
            <div className="relative rounded-2xl overflow-hidden shadow-2xl">
              <img
                src={heroImage}
                alt="RideHail ride sharing illustration"
                className="w-full h-auto"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-foreground/20 to-transparent" />
            </div>
            <div className="absolute -bottom-4 -left-4 glass rounded-xl p-4 shadow-lg animate-slide-up">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-success flex items-center justify-center">
                  <MapPin className="w-5 h-5 text-success-foreground" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">Driver Found</p>
                  <p className="text-xs text-muted-foreground">2.3 km away • ETA 8 min</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
