import wallhackAsset from "../assets/wallhack.png.asset.json";
import webRadarAsset from "../assets/web-radar.png.asset.json";
import fullPackageAsset from "../assets/full-package.png.asset.json";
import spooferAsset from "../assets/spoofer.png.asset.json";
import customBuildAsset from "../assets/custom-build.png.asset.json";

export type Variant = { name: string; stock: string; price: string };
export type Product = {
  slug: string;
  name: string;
  description: string;
  bullets?: string[];
  basePrice: string;
  stock: string;
  variants?: Variant[];
  icon: "wallhack" | "web-radar" | "full-package" | "spoofer" | "custom-build";
};

export const productImages: Record<Product["icon"], string> = {
  wallhack: wallhackAsset.url,
  "web-radar": webRadarAsset.url,
  "full-package": fullPackageAsset.url,
  spoofer: spooferAsset.url,
  "custom-build": customBuildAsset.url,
};

export const products: Product[] = [
  {
    slug: "wallhack",
    name: "Wallhack",
    description: "VisualBOX, Skelet, Health, Ammo, Weapon, Chams.",
    basePrice: "R$600,00",
    stock: "50 In Stock",
    icon: "wallhack",
    variants: [
      { name: "2 month's", stock: "50 In Stock", price: "R$600,00" },
      { name: "3 month's", stock: "40 In Stock", price: "R$1.000,00" },
      { name: "6 month's", stock: "30 In Stock", price: "R$1.500,00" },
      { name: "1 year", stock: "15 In Stock", price: "R$2.500,00" },
      { name: "LifeTime", stock: "8 In Stock", price: "R$4.000,00" },
    ],
  },
  {
    slug: "web-radar",
    name: "Web Radar",
    description: "Real-time tactical radar with rich player data updated every 50ms.",
    bullets: [
      "Real-time display of players on the radar (updated every 50ms)",
      "Visualization of the player's gaze direction",
      "Highlighting the player with the bomb",
      "Detailed information about each player: HP and armor",
      "Primary and secondary weapons",
      "Presence of a defuse kit and a bomb",
    ],
    basePrice: "R$800,00",
    stock: "48 In Stock",
    icon: "web-radar",
    variants: [
      { name: "2 month's", stock: "48 In Stock", price: "R$800,00" },
      { name: "6 month's", stock: "26 In Stock", price: "R$1.500,00" },
      { name: "1 year", stock: "22 In Stock", price: "R$4.000,00" },
      { name: "LifeTime", stock: "14 In Stock", price: "R$5.500,00" },
    ],
  },
  {
    slug: "full-package",
    name: "Full Package",
    description: "Aimbot (assist), VisualBox (ESP), TriggerBot, RCS, StreamMode.",
    basePrice: "R$1.500,00",
    stock: "39 In Stock",
    icon: "full-package",
    variants: [
      { name: "2 month's", stock: "39 In Stock", price: "R$1.500,00" },
      { name: "6 month's", stock: "17 In Stock", price: "R$3.000,00" },
      { name: "1 year", stock: "20 In Stock", price: "R$4.500,00" },
      { name: "LifeTime", stock: "10 In Stock", price: "R$6.500,00" },
    ],
  },
  {
    slug: "spoofer",
    name: "Spoofer",
    description:
      "A program that changes your PC IDs to bypass repeated bans on FaceIT (ban evasion). Not a cheat. Bypasses hardware bans on FaceIT and other leagues.",
    basePrice: "R$300,00",
    stock: "27 In Stock",
    icon: "spoofer",
  },
  {
    slug: "custom-build",
    name: "Custom Build",
    description: "Development cheat tailored to your preferences.",
    basePrice: "R$2.500,00",
    stock: "In Stock",
    icon: "custom-build",
  },
];

export function getProduct(slug: string) {
  return products.find((p) => p.slug === slug);
}
