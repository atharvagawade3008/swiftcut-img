import { ShoppingBag, Instagram, Megaphone, Store, GraduationCap, Palette } from "lucide-react";
import { Card } from "@/components/ui/card";

const useCases = [
  {
    icon: ShoppingBag,
    title: "E-commerce",
    desc: "Create clean product images for online stores, marketplaces, and catalogues.",
    tint: "bg-primary/10 text-primary",
  },
  {
    icon: Instagram,
    title: "Social Media",
    desc: "Prepare profile images, thumbnails, and promotional graphics for any platform.",
    tint: "bg-accent/10 text-accent",
  },
  {
    icon: Megaphone,
    title: "Marketing",
    desc: "Create transparent visual assets for ad campaigns, landing pages, and banners.",
    tint: "bg-brand-blue/10 text-brand-blue",
  },
  {
    icon: Store,
    title: "Small Businesses",
    desc: "Professional visuals without the need for advanced design tools or agencies.",
    tint: "bg-success/10 text-success",
  },
  {
    icon: GraduationCap,
    title: "Students",
    desc: "Prepare images for presentations, posters, and academic projects on a budget.",
    tint: "bg-warning/10 text-warning",
  },
  {
    icon: Palette,
    title: "Designers",
    desc: "Speed up repetitive background-removal tasks and free up time for creative work.",
    tint: "bg-muted text-muted-foreground",
  },
];

export function UseCases() {
  return (
    <section className="container-page py-24">
      <div className="max-w-2xl mx-auto text-center mb-16">
        <p className="eyebrow mb-3">Use cases</p>
        <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground">
          For every kind of creator.
        </h2>
        <p className="mt-4 text-base text-muted-foreground">
          SnapCut AI slots into whatever workflow you already have.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {useCases.map((u) => {
          const Icon = u.icon;
          return (
            <Card
              key={u.title}
              className="p-6 bg-card/80 border-border/60 shadow-soft hover:shadow-lift hover:border-primary/20 transition-all group"
            >
              <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${u.tint} mb-5 group-hover:scale-105 transition-transform`}>
                <Icon className="h-6 w-6" strokeWidth={2} />
              </div>
              <h3 className="text-base font-semibold text-foreground mb-2">{u.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{u.desc}</p>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
