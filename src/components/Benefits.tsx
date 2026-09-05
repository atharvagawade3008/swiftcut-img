import { Zap, MousePointer2, Clock, Image as ImageIcon, Layers, Briefcase, Check } from "lucide-react";

const benefits = [
  {
    icon: MousePointer2,
    title: "One-click processing",
    desc: "Drop an image and the background is removed instantly. No sliders, no settings.",
  },
  {
    icon: Briefcase,
    title: "No Photoshop required",
    desc: "Skip expensive subscriptions and steep learning curves. Get pro results without pro tools.",
  },
  {
    icon: Zap,
    title: "Fast AI processing",
    desc: "Most images finish in seconds. Optimised pipeline, no queue waits.",
  },
  {
    icon: ImageIcon,
    title: "Transparent PNG output",
    desc: "Every export is a clean, transparent PNG ready to drop onto any background.",
  },
  {
    icon: Layers,
    title: "Simple interface",
    desc: "Designed to stay out of the way. The uploader is always the most prominent action.",
  },
  {
    icon: Clock,
    title: "Works for everything",
    desc: "Products, people, pets, logos — our AI handles common subjects with reliable accuracy.",
  },
];

export function Benefits() {
  return (
    <section id="benefits" className="py-24 bg-gradient-to-b from-transparent via-secondary/40 to-transparent">
      <div className="container-page">
        <div className="max-w-2xl mx-auto text-center mb-16">
          <p className="eyebrow mb-3">Why SnapCut AI</p>
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground">
            Built for speed, kept simple on purpose.
          </h2>
          <p className="mt-4 text-base text-muted-foreground">
            Professional quality without the professional software bloat.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {benefits.map((b) => {
            const Icon = b.icon;
            return (
              <div
                key={b.title}
                className="group relative rounded-xl border border-border/60 bg-card p-6 shadow-soft hover:shadow-lift transition-all"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary mb-4 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                  <Icon className="h-5 w-5" strokeWidth={2} />
                </div>
                <h3 className="text-base font-semibold text-foreground mb-2 flex items-center gap-2">
                  <Check className="h-4 w-4 text-success" />
                  {b.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{b.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
