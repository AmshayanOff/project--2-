import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Users, Target, Globe, Shield } from "lucide-react";

const About = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-24 pb-20">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-3xl mx-auto mb-16 animate-slide-up">
            <h1 className="font-display text-4xl md:text-5xl font-bold text-foreground mb-6">
              About <span className="text-gradient">MechAlert</span>
            </h1>
            <p className="text-lg text-muted-foreground leading-relaxed">
              MechAlert is a GPS-based roadside assistance platform designed for the Batticaloa region of Sri Lanka. 
              It connects stranded drivers with nearby verified mechanics in real-time, reducing wait times and ensuring 
              transparent, professional service delivery.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8 mb-16">
            <div className="glass rounded-2xl p-8 space-y-4">
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <Target className="w-6 h-6 text-primary" />
              </div>
              <h3 className="font-display text-xl font-semibold text-foreground">Our Mission</h3>
              <p className="text-muted-foreground leading-relaxed">
                To eliminate the anxiety and danger of vehicle breakdowns by providing instant, reliable, and affordable 
                mechanical assistance through modern technology, especially in underserved areas of the Eastern Province.
              </p>
            </div>

            <div className="glass rounded-2xl p-8 space-y-4">
              <div className="w-12 h-12 rounded-lg bg-accent/10 flex items-center justify-center">
                <Globe className="w-6 h-6 text-accent" />
              </div>
              <h3 className="font-display text-xl font-semibold text-foreground">Our Vision</h3>
              <p className="text-muted-foreground leading-relaxed">
                To become the leading digital roadside assistance platform in Sri Lanka, expanding from Batticaloa 
                to serve drivers nationwide with a trusted network of professional mechanics.
              </p>
            </div>
          </div>

          <div className="glass rounded-2xl p-8 mb-16">
            <h3 className="font-display text-2xl font-bold text-foreground mb-6 text-center">Key Stakeholders</h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                { icon: Users, title: "Drivers", desc: "Primary users who need quick, reliable roadside help during emergencies." },
                { icon: Shield, title: "Mechanics", desc: "Verified service providers who gain more clients and organized workflow." },
                { icon: Target, title: "Administrators", desc: "System managers who ensure quality, security, and smooth operations." },
              ].map((item) => (
                <div key={item.title} className="text-center p-4">
                  <div className="w-14 h-14 rounded-full bg-accent/10 flex items-center justify-center mx-auto mb-3">
                    <item.icon className="w-7 h-7 text-accent" />
                  </div>
                  <h4 className="font-display font-semibold text-foreground mb-1">{item.title}</h4>
                  <p className="text-sm text-muted-foreground">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="text-center glass rounded-2xl p-8">
            <h3 className="font-display text-xl font-semibold text-foreground mb-2">Academic Project</h3>
            <p className="text-muted-foreground">
              Department of Business and Management Studies • Faculty of Communication and Business Studies<br />
              Trincomalee Campus • Eastern University, Sri Lanka
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default About;
