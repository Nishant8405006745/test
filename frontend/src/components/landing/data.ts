import type { LucideIcon } from "lucide-react";
import { BadgeCheck, Coins, Leaf, Lightbulb, Palette, TimerReset } from "lucide-react";

export type ProductCategory =
  | "All"
  | "LED Bulbs"
  | "Smart Bulbs"
  | "Filament Bulbs"
  | "Halogen Bulbs"
  | "CFL Bulbs"
  | "Flood Bulbs"
  | "Emergency Bulbs";

export type ProductItem = {
  id: string;
  name: string;
  category: ProductCategory;
  description: string;
  price: string;
  image: string;
};

export type FeatureItem = {
  title: string;
  description: string;
  icon: LucideIcon;
};

export const productCategories: ProductCategory[] = [
  "All",
  "LED Bulbs",
  "Smart Bulbs",
  "Filament Bulbs",
  "Halogen Bulbs",
  "CFL Bulbs",
  "Flood Bulbs",
  "Emergency Bulbs",
];

export const products: ProductItem[] = [
  {
    id: "p-led-a60",
    name: "A60 LED Bulb 12W",
    category: "LED Bulbs",
    description: "High-lumen everyday bulb with soft-white output and low power usage.",
    price: "$6.99",
    image: "https://images.unsplash.com/photo-1543076447-215ad9ba6923?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "p-smart-rgb",
    name: "HyGlow Smart RGB",
    category: "Smart Bulbs",
    description: "App-controlled bulb with scenes, scheduling, and voice-assistant support.",
    price: "$19.99",
    image: "https://images.unsplash.com/photo-1550985543-f1ea836fcadb?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "p-filament-vintage",
    name: "Vintage Filament ST64",
    category: "Filament Bulbs",
    description: "Warm amber filament glow for decorative fixtures and premium interiors.",
    price: "$12.50",
    image: "https://images.unsplash.com/photo-1521207418485-99c705420785?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "p-halogen-gu10",
    name: "Halogen GU10 Spot",
    category: "Halogen Bulbs",
    description: "Focused beam bulb ideal for showcase lighting and task-oriented zones.",
    price: "$8.90",
    image: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "p-cfl-spiral-20",
    name: "Spiral CFL 20W",
    category: "CFL Bulbs",
    description: "Balanced efficiency and brightness for daily home and office use.",
    price: "$5.40",
    image: "https://images.unsplash.com/photo-1511919884226-fd3cad34687c?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "p-flood-br40",
    name: "BR40 Flood Bulb",
    category: "Flood Bulbs",
    description: "Wide-angle high-output bulb designed for halls and retail ceilings.",
    price: "$15.20",
    image: "https://images.unsplash.com/photo-1507477338202-487281e6c27e?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "p-emergency-recharge",
    name: "Emergency Recharge Bulb",
    category: "Emergency Bulbs",
    description: "Built-in battery backup that keeps light on during power cuts.",
    price: "$17.99",
    image: "https://images.unsplash.com/photo-1509221965065-58d1a4f80ab3?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "p-led-candle",
    name: "LED Candle Bulb E14",
    category: "LED Bulbs",
    description: "Compact decorative bulb for chandeliers with efficient energy draw.",
    price: "$7.30",
    image: "https://images.unsplash.com/photo-1557683311-eac922347aa1?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "p-smart-wifi-warm",
    name: "Smart WiFi Warm/Cool",
    category: "Smart Bulbs",
    description: "Tune white temperatures and automate schedules from mobile app.",
    price: "$21.00",
    image: "https://images.unsplash.com/photo-1484704849700-f032a568e944?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "p-filament-globe-g95",
    name: "Filament Globe G95",
    category: "Filament Bulbs",
    description: "Retro globe bulb for cafes, lounges, and statement interior lighting.",
    price: "$13.80",
    image: "https://images.unsplash.com/photo-1512774941159-0d6fdf2b5f40?auto=format&fit=crop&w=900&q=80",
  },
];

export const features: FeatureItem[] = [
  {
    title: "Energy Efficient",
    description: "Optimized components reduce electricity bills without compromising brightness.",
    icon: Lightbulb,
  },
  {
    title: "Long Lasting",
    description: "Built with robust drivers and premium materials for dependable life cycles.",
    icon: TimerReset,
  },
  {
    title: "Eco-Friendly",
    description: "Designed with lower heat output and sustainable manufacturing standards.",
    icon: Leaf,
  },
  {
    title: "Affordable Pricing",
    description: "Reliable lighting solutions at competitive price points for every budget.",
    icon: Coins,
  },
  {
    title: "Wide Range of Designs",
    description: "From practical utility bulbs to premium decor pieces for every environment.",
    icon: Palette,
  },
  {
    title: "Trusted Quality",
    description: "Every model is tested for safety, performance, and consistent illumination.",
    icon: BadgeCheck,
  },
];

export const testimonials = [
  "Amazing brightness and quality!",
  "Best bulbs I’ve used so far.",
  "Energy saving and durable.",
];
