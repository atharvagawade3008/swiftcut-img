import { Upload, Sparkles, Download } from "lucide-react";
import { Card } from "@/components/ui/card";

const steps = [
  {
    num: "01",
    title: "Upload",
    description: "Choose an image or drag it into SnapCut AI.",
    icon: Upload,
    accent: "from-primary/15 to-primary/0",
  },
  {
    num: "02",
    title: "AI Removes the Background",
    description: "Our AI detects the subject and removes the background automatically.",
    icon: Sparkles,
    accent: "from-accent/15 to-accent/0",
  },
  {
    num: "03",
    title: "Download",
    description: "Download your transparent PNG and use it anywhere.",
    icon: Download,
    accent: "from-brand-blue/15 to-brand-blue/0",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="container-page py-24">
      <div className="max-w-2xl mx-auto text-center mb-16">
        <p className="eyebrow mb-3">Simple workflow</p>
        <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground">
          Three steps. Zero complexity.
        </h2>
        <p className="mt-4 text-base text-muted-foreground">
          The entire workflow fits inside a single page. No accounts required to try it out.
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-6 relative">
        <div className="hidden md:block absolute top-[52px] left-[16%] right-[16%] h-px bg-gradient-to-r from-transparent via-border to-transparent" />

        {steps.map((step) => {
          const Icon = step.icon;
          return (
            <Card
              key={step.num}
              className="relative p-8 bg-card/80 border-border/60 shadow-soft hover:shadow-lift transition-shadow"
            >
              <div className={`absolute inset-0 rounded-xl bg-gradient-to-b ${step.accent} opacity-60 pointer-events-none`} />
              <div className="relative">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-brand shadow-glow">
                    <Icon className="h-6 w-6 text-white" strokeWidth={2} />
                  </div>
                  <span className="text-sm font-semibold text-muted-foreground/50">{step.num}</span>
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">{step.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{step.description}</p>
              </div>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
