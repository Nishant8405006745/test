import { useMemo, useState, type FormEvent } from "react";
import { ArrowRight, CheckCircle2, Facebook, Instagram, Lightbulb, Linkedin, MessageCircle, Package, Truck, Youtube } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { FeatureCard } from "@/components/landing/FeatureCard";
import { ProductCard } from "@/components/landing/ProductCard";
import { SectionHeading } from "@/components/landing/SectionHeading";
import { features, productCategories, products, testimonials, type ProductCategory } from "@/components/landing/data";
import { HyglowLogo } from "@/components/HyglowLogo";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const processSteps = [
  { title: "Choose your lighting product", icon: Lightbulb },
  { title: "Place your order", icon: Package },
  { title: "Fast delivery to your location", icon: Truck },
  { title: "Easy installation and usage", icon: CheckCircle2 },
];

export default function LandingPage() {
  const [category, setCategory] = useState<ProductCategory>("All");
  const [email, setEmail] = useState("");

  const filteredProducts = useMemo(
    () => (category === "All" ? products : products.filter((p) => p.category === category)),
    [category]
  );

  function handleNewsletter(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      toast.error("Enter a valid email address");
      return;
    }
    toast.success("Thanks for subscribing to HyGlow updates!");
    setEmail("");
  }

  return (
    <div id="home" className="min-h-screen bg-background text-foreground">
      <LandingNavbar />

      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_20%_20%,hsl(var(--primary)/0.12),transparent_50%),radial-gradient(circle_at_80%_10%,hsl(var(--primary)/0.15),transparent_35%)]" />
        <div className="mx-auto grid max-w-7xl gap-10 px-4 pb-20 pt-16 sm:px-6 lg:grid-cols-2 lg:items-center lg:pt-24">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Premium Lighting Solutions</p>
            <h1 className="mt-4 text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              Brighten Your World with HyGlow
            </h1>
            <p className="mt-4 max-w-xl text-base text-muted-foreground sm:text-lg">
              High-quality, energy-efficient lighting solutions for homes, offices, and industries.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button asChild size="lg">
                <a href="#products">Shop Now</a>
              </Button>
              <Button asChild size="lg" variant="outline">
                <a href="#features">Explore Products</a>
              </Button>
            </div>
          </div>
          <Card className="overflow-hidden border-border/70 shadow-xl">
            <img
              src="https://images.unsplash.com/photo-1485627941502-d2e6429a8af0?auto=format&fit=crop&w=1200&q=80"
              alt="Glowing bulbs and modern lighting setup"
              className="h-full w-full object-cover"
            />
          </Card>
        </div>
      </section>

      <section id="about" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <SectionHeading
          eyebrow="About HyGlow"
          title="Trusted lighting brand for modern spaces"
          description="HyGlow focuses on innovation, premium build quality, and energy efficiency to serve residential and commercial lighting needs."
        />
      </section>

      <section id="products" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <SectionHeading eyebrow="Products" title="Lighting for every use case" />
        <div className="mt-8 flex flex-wrap justify-center gap-2">
          {productCategories.map((c) => (
            <Button key={c} size="sm" variant={category === c ? "default" : "outline"} onClick={() => setCategory(c)}>
              {c}
            </Button>
          ))}
        </div>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((item) => (
            <ProductCard key={item.id} item={item} />
          ))}
        </div>
      </section>

      <section id="features" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <SectionHeading eyebrow="Features" title="Why customers choose HyGlow" />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <FeatureCard key={feature.title} feature={feature} />
          ))}
        </div>
      </section>

      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <SectionHeading eyebrow="How It Works" title="Get started in four simple steps" />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {processSteps.map((step, i) => {
            const Icon = step.icon;
            return (
              <Card key={step.title} className="border-border/80">
                <CardContent className="p-5">
                  <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-primary">Step {i + 1}</p>
                  <p className="mt-1 text-sm font-medium">{step.title}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      <section id="testimonials" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <SectionHeading eyebrow="Testimonials" title="What customers say" />
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {testimonials.map((quote) => (
            <Card key={quote} className="border-border/80">
              <CardContent className="p-6">
                <p className="text-base font-medium">"{quote}"</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <Card className="overflow-hidden border-border/70 bg-gradient-to-br from-primary/15 via-background to-background">
          <CardContent className="flex flex-col items-start justify-between gap-6 p-8 lg:flex-row lg:items-center">
            <div>
              <h3 className="text-2xl font-semibold tracking-tight sm:text-3xl">Upgrade Your Lighting Today with HyGlow</h3>
              <p className="mt-2 text-sm text-muted-foreground">Bring premium lighting performance to your space in minutes.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg">
                <a href="#products">Shop Now</a>
              </Button>
              <Button asChild size="lg" variant="outline">
                <a href="#footer">Contact Us <ArrowRight className="h-4 w-4" /></a>
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>

      <footer id="footer" className="border-t border-border/70 bg-muted/30">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <HyglowLogo variant="large" className="justify-start" />
            <p className="mt-3 text-sm text-muted-foreground">
              Electric lighting company manufacturing modern, efficient bulbs and lighting solutions.
            </p>
          </div>
          <div>
            <h5 className="text-sm font-semibold">Quick Links</h5>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li><a href="#home">Home</a></li>
              <li><a href="#products">Products</a></li>
              <li><a href="#about">About</a></li>
              <li><a href="#footer">Contact</a></li>
            </ul>
          </div>
          <div>
            <h5 className="text-sm font-semibold">Contact</h5>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li><a href="mailto:hello@hyglow.com">hello@hyglow.com</a></li>
              <li><a href="tel:+18005551234">+1 (800) 555-1234</a></li>
              <li>Mon - Sat, 9:00 AM - 7:00 PM</li>
            </ul>
          </div>
          <div>
            <h5 className="text-sm font-semibold">Newsletter</h5>
            <p className="mt-3 text-sm text-muted-foreground">Get product updates and offers from HyGlow.</p>
            <form className="mt-3 flex gap-2" onSubmit={handleNewsletter}>
              <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
              <Button type="submit" size="sm">Join</Button>
            </form>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {[
                { href: "https://www.facebook.com", label: "Facebook", icon: Facebook },
                { href: "https://wa.me/18005551234", label: "WhatsApp", icon: MessageCircle },
                { href: "https://www.linkedin.com", label: "LinkedIn", icon: Linkedin },
                { href: "https://www.instagram.com", label: "Instagram", icon: Instagram },
                { href: "https://www.youtube.com", label: "YouTube", icon: Youtube },
              ].map(({ href, label, icon: Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:text-foreground"
                  title={label}
                  aria-label={label}
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>
        </div>
        <div className="border-t border-border/70 py-4 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} HyGlow. All rights reserved.
          <span className="ml-3">
            <Link to="/app/dashboard" className="underline underline-offset-4">Open App</Link>
          </span>
        </div>
      </footer>
    </div>
  );
}
