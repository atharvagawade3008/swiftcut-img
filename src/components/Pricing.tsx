import { useSuspenseQuery } from "@tanstack/react-query";
import { Check, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PLAN_COPY, formatPrice } from "@/lib/pricing";
import { listPlans } from "@/lib/processing.functions";
import { useAuth } from "@/hooks/useAuth";

export function Pricing() {
  const { user } = useAuth();
  const { data: plans } = useSuspenseQuery({
    queryKey: ["plans"],
    queryFn: () => listPlans(),
    staleTime: 1000 * 60 * 30,
  });

  const enriched =
    plans.length > 0
      ? plans
      : [
          {
            id: "free",
            name: "Free",
            description: PLAN_COPY.free.audience,
            price_amount: 0,
            currency: "INR",
            billing_interval: "month",
            monthly_credits: 5,
            features: [
              `${5} daily background removals`,
              "Standard processing",
              "Transparent PNG downloads",
              "24-hour result retention",
            ],
          },
          {
            id: "pro",
            name: "Pro",
            description: PLAN_COPY.pro.audience,
            price_amount: 49900,
            currency: "INR",
            billing_interval: "month",
            monthly_credits: 500,
            features: [
              `${500} credits per month`,
              "Priority processing queue",
              "Higher resolution support",
              "Full 24-hour result storage",
              "Everything in Free",
            ],
          },
          {
            id: "business",
            name: "Business",
            description: PLAN_COPY.business.audience,
            price_amount: 199900,
            currency: "INR",
            billing_interval: "month",
            monthly_credits: 5000,
            features: [
              `${5000} credits per month`,
              "API access",
              "Highest priority processing",
              "Business-grade usage terms",
              "Priority support",
              "Everything in Pro",
            ],
          },
        ];

  return (
    <section id="pricing" className="py-24 bg-gradient-to-b from-transparent via-secondary/40 to-transparent">
      <div className="container-page">
        <div className="max-w-2xl mx-auto text-center mb-16">
          <p className="eyebrow mb-3">Pricing</p>
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground">
            Start free. Scale when you&apos;re ready.
          </h2>
          <p className="mt-4 text-base text-muted-foreground">
            All plans give you transparent PNGs with no watermark.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {enriched.map((p) => {
            const copy = PLAN_COPY[p.id as keyof typeof PLAN_COPY];
            const highlight = copy?.highlight;
            const features = Array.isArray(p.features) ? p.features : [];
            const price = typeof p.price_amount === "number" ? p.price_amount : 0;
            return (
              <Card
                key={p.id}
                className={`relative flex flex-col bg-card shadow-soft transition-shadow hover:shadow-lift ${
                  highlight
                    ? "border-primary/30 ring-2 ring-primary/10 md:-translate-y-2 md:scale-[1.02]"
                    : "border-border/60"
                }`}
              >
                {highlight && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <Badge className="bg-gradient-brand text-primary-foreground border-0 shadow-glow px-3 py-1">
                      <Sparkles className="h-3 w-3 mr-1.5" />
                      Most popular
                    </Badge>
                  </div>
                )}
                <CardHeader>
                  <div className="flex items-baseline justify-between mb-2">
                    <h3 className="text-lg font-semibold text-foreground">{p.name}</h3>
                  </div>
                  <p className="text-sm text-muted-foreground min-h-[3rem]">{p.description}</p>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-4xl font-bold tracking-tight text-foreground">
                      {formatPrice(price, p.currency as string)}
                    </span>
                    {price > 0 && (
                      <span className="text-sm text-muted-foreground">
                        /{p.billing_interval === "year" ? "year" : "month"}
                      </span>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="flex flex-col flex-1 gap-5">
                  <ul className="space-y-3 flex-1">
                    {features.map((f: string) => (
                      <li key={f} className="flex items-start gap-3 text-sm">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary mt-0.5">
                          <Check className="h-3 w-3" strokeWidth={3} />
                        </span>
                        <span className="text-foreground/80">{f}</span>
                      </li>
                    ))}
                  </ul>
                  <Button
                    variant={highlight ? "default" : "outline"}
                    className={highlight ? "bg-gradient-brand hover:opacity-90 shadow-glow" : ""}
                    disabled={p.id === "free" && !user ? false : undefined}
                  >
                    {copy?.cta ?? "Choose plan"}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
