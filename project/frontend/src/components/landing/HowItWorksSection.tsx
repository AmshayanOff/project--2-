import { AlertTriangle, Search, Navigation, CheckCircle } from "lucide-react";

const steps = [
  {
    icon: AlertTriangle,
    step: "01",
    title: "Press Emergency",
    description: "Tap the emergency button when your vehicle breaks down. Your GPS location is automatically captured.",
  },
  {
    icon: Search,
    step: "02",
    title: "Mechanics Found",
    description: "The system instantly detects nearby available mechanics and sends them your request details.",
  },
  {
    icon: Navigation,
    step: "03",
    title: "Help Is Coming",
    description: "A mechanic accepts your request and navigates to your location. Track their arrival in real-time.",
  },
  {
    icon: CheckCircle,
    step: "04",
    title: "Problem Solved",
    description: "Your vehicle is repaired, you pay securely through the app, and rate the service.",
  },
];

const HowItWorksSection = () => {
  return (
    <section className="py-20">
      <div className="container mx-auto px-4">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-4">
            How MechAlert Works
          </h2>
          <p className="text-muted-foreground text-lg">
            Getting help is simple — just four quick steps from breakdown to back on the road.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {steps.map((step, index) => (
            <div key={step.step} className="relative text-center">
              {index < steps.length - 1 && (
                <div className="hidden lg:block absolute top-12 left-[60%] w-[80%] h-[2px] bg-gradient-to-r from-accent/50 to-accent/10" />
              )}
              <div className="relative inline-flex items-center justify-center w-24 h-24 rounded-2xl bg-gradient-to-br from-primary/10 to-accent/10 mb-6">
                <step.icon className="w-10 h-10 text-primary" />
                <span className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-accent text-accent-foreground text-sm font-bold flex items-center justify-center">
                  {step.step}
                </span>
              </div>
              <h3 className="font-display text-lg font-semibold text-foreground mb-2">
                {step.title}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HowItWorksSection;
