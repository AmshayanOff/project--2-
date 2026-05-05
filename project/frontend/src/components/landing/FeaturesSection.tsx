import { MapPin, Bell, Shield, CreditCard, MessageSquare, Star } from "lucide-react";

const features = [
  {
    icon: MapPin,
    title: "GPS Tracking",
    description: "Automatic location detection pinpoints your exact breakdown spot and guides mechanics to you.",
  },
  {
    icon: Bell,
    title: "Instant Alerts",
    description: "One-tap emergency button sends immediate notifications to all nearby available mechanics.",
  },
  {
    icon: Shield,
    title: "Verified Mechanics",
    description: "All mechanics are verified and rated, ensuring you receive professional, trustworthy service.",
  },
  {
    icon: CreditCard,
    title: "Secure Payments",
    description: "Transparent pricing with secure digital payments — no hidden charges or cash hassles.",
  },
  {
    icon: MessageSquare,
    title: "In-App Chat",
    description: "Communicate directly with your assigned mechanic to share details about your vehicle issue.",
  },
  {
    icon: Star,
    title: "Ratings & Reviews",
    description: "Rate your experience and help maintain high service quality across the platform.",
  },
];

const FeaturesSection = () => {
  return (
    <section className="py-20 bg-card">
      <div className="container mx-auto px-4">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-4">
            Everything You Need in an Emergency
          </h2>
          <p className="text-muted-foreground text-lg">
            MechAlert is packed with features designed to get you back on the road quickly and safely.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="group p-6 rounded-xl bg-background border border-border hover:border-accent/50 hover:shadow-lg transition-all duration-300"
            >
              <div className="w-12 h-12 rounded-lg bg-accent/10 flex items-center justify-center mb-4 group-hover:bg-accent/20 transition-colors">
                <feature.icon className="w-6 h-6 text-accent" />
              </div>
              <h3 className="font-display text-lg font-semibold text-foreground mb-2">
                {feature.title}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
