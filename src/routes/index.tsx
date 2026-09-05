import { useEffect, useRef } from "react";
import { createFileRoute, useLocation } from "@tanstack/react-router";
import { ArrowDown, Sparkles, Shield, Zap, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { UploadDropzone } from "@/components/UploadDropzone";
import { HowItWorks } from "@/components/HowItWorks";
import { Benefits } from "@/components/Benefits";
import { UseCases } from "@/components/UseCases";
import { Pricing } from "@/components/Pricing";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      {
        title: "SnapCut AI — Remove Any Background in One Click",
      },
      {
        name: "description",
        content:
          "Upload an image and let AI instantly remove the background. Get a clean, transparent PNG without complicated editing software.",
      },
      {
        name: "keywords",
        content:
          "AI background remover, remove image background, transparent PNG, background remover online, photo editor",
      },
      { property: "og:title", content: "SnapCut AI — Remove Any Background in One Click" },
      {
        property: "og:description",
        content:
          "Upload an image and let AI instantly remove the background. Get a clean, transparent PNG without complicated editing software.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        name: "twitter:description",
        content: "Remove backgrounds from any image in one click with SnapCut AI.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  const location = useLocation({
    select: (l) => l.search,
  });
  const uploaderRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const s = location as { start?: unknown };
    if (s?.start && uploaderRef.current) {
      uploaderRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [location]);

  return (
    <div className="relative">
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-veil pointer-events-none" />
        <div className="absolute -top-40 -left-32 w-[42rem] h-[42rem] rounded-full bg-primary/10 blur-3xl pointer-events-none" />
        <div className="absolute -top-20 -right-40 w-[38rem] h-[38rem] rounded-full bg-brand-blue/10 blur-3xl pointer-events-none" />

        <div className="container-page relative pt-16 md:pt-24 pb-6 md:pb-10">
          <div className="max-w-3xl mx-auto text-center">
            <Badge
              variant="outline"
              className="mb-6 px-4 py-1.5 border-primary/20 bg-primary/5 text-primary backdrop-blur-sm"
            >
              <Sparkles className="h-3.5 w-3.5 mr-1.5" />
              Powered by AI — one click, no software
            </Badge>

            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight text-foreground leading-[1.05]">
              Remove Any Background{" "}
              <span className="text-gradient-brand">in One Click.</span>
            </h1>

            <p className="mt-6 text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              Upload an image and let AI instantly remove the background. Get a clean, transparent PNG
              without complicated editing software.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
              <a href="#uploader">
                <Button
                  size="lg"
                  className="bg-gradient-brand hover:opacity-90 shadow-glow text-base px-8 h-12 group"
                >
                  <Wand2 className="h-5 w-5 transition-transform group-hover:-rotate-6" />
                  Remove Background
                </Button>
              </a>
              <a href="#how-it-works">
                <Button size="lg" variant="outline" className="text-base px-8 h-12">
                  See How It Works
                  <ArrowDown className="h-4 w-4 ml-1" />
                </Button>
              </a>
            </div>

            <div className="mt-10 grid grid-cols-3 gap-4 sm:gap-8 max-w-xl mx-auto">
              <div className="flex flex-col items-center gap-1.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Zap className="h-4.5 w-4.5" />
                </div>
                <span className="text-sm font-medium text-foreground">Fast</span>
                <span className="text-xs text-muted-foreground">Seconds, not minutes</span>
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-blue/10 text-brand-blue">
                  <Shield className="h-4.5 w-4.5" />
                </div>
                <span className="text-sm font-medium text-foreground">Private</span>
                <span className="text-xs text-muted-foreground">24 hr retention</span>
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/10 text-accent">
                  <Sparkles className="h-4.5 w-4.5" />
                </div>
                <span className="text-sm font-medium text-foreground">Accurate</span>
                <span className="text-xs text-muted-foreground">AI-powered cutouts</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="uploader" ref={uploaderRef} className="container-page pb-20 md:pb-28">
        <div className="max-w-5xl mx-auto">
          <UploadDropzone autoFocus={Boolean((location as { start?: unknown })?.start)} />
        </div>
      </section>

      <HowItWorks />
      <Benefits />
      <UseCases />
      <Pricing />

      <section className="container-page py-20">
        <div className="relative overflow-hidden rounded-3xl border border-border/60 bg-card shadow-lift">
          <div className="absolute inset-0 bg-gradient-brand opacity-90" />
          <div className="absolute inset-0 bg-veil opacity-40" />
          <div className="relative p-10 md:p-16 text-center text-primary-foreground">
            <Sparkles className="h-10 w-10 mx-auto mb-5 opacity-90" />
            <h2 className="text-3xl md:text-5xl font-bold tracking-tight max-w-2xl mx-auto leading-tight">
              Your next image is already ready.
            </h2>
            <p className="mt-5 text-white/80 max-w-xl mx-auto text-base md:text-lg">
              Upload now and get a professional cutout in seconds. No account needed to try.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
              <a href="#uploader">
                <Button
                  size="lg"
                  className="bg-white text-primary hover:bg-white/90 text-base px-8 h-12 shadow-glow"
                >
                  <Wand2 className="h-5 w-5" />
                  Remove Background Now
                </Button>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
