import type { FeatureItem } from "@/components/landing/data";
import { Card, CardContent } from "@/components/ui/card";

type FeatureCardProps = {
  feature: FeatureItem;
};

export function FeatureCard({ feature }: FeatureCardProps) {
  const Icon = feature.icon;
  return (
    <Card className="border-border/80 transition hover:shadow-md">
      <CardContent className="p-5">
        <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="h-5 w-5" />
        </div>
        <h3 className="text-base font-semibold">{feature.title}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{feature.description}</p>
      </CardContent>
    </Card>
  );
}
