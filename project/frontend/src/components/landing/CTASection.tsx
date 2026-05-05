import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Wrench, Car } from "lucide-react";

const CTASection = () => {
  return (
    <section className="py-20 bg-gradient-to-br from-primary to-primary/80 relative overflow-hidden">
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-10 left-10 w-32 h-32 rounded-full border-2 border-primary-foreground" />
        <div className="absolute bottom-10 right-10 w-48 h-48 rounded-full border-2 border-primary-foreground" />
      </div>
      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center max-w-2xl mx-auto space-y-8">
          <h2 className="font-display text-3xl md:text-4xl font-bold text-primary-foreground">
            Ready to Join MechAlert?
          </h2>
          <p className="text-primary-foreground/80 text-lg">
            Whether you're a driver who wants peace of mind or a mechanic looking to grow your business — sign up today.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/register?role=driver">
              <Button variant="accent" size="xl">
                <Car className="w-5 h-5" />
                Register as Driver
              </Button>
            </Link>
            <Link to="/register?role=mechanic">
              <Button size="xl" className="bg-primary-foreground text-primary hover:bg-primary-foreground/90 shadow-lg">
                <Wrench className="w-5 h-5" />
                Register as Mechanic
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CTASection;
