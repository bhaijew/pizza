"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import SoleWhatLogo from "@/components/SoleWhatLogo";
import {
  Sparkles,
  ArrowRight,
  Laptop,
  ChefHat,
  Bike,
  Store,
  Layers,
  Phone,
  MessageSquare,
  Copy,
  Check,
  Flame,
  UtensilsCrossed,
  ShoppingBag,
  ExternalLink,
  ShieldCheck,
  Zap,
  Globe,
  Printer,
  ChevronRight,
  TrendingUp,
  Receipt,
  QrCode,
  Lock,
  Smartphone,
  CheckCircle2,
  Menu as MenuIcon,
  X as CloseIcon,
  Users,
  Building2,
  BarChart3,
  SlidersHorizontal,
  Clock,
  Send,
  FileText,
} from "lucide-react";

function PlayIcon({ size = 16, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" stroke="none" className={className}>
      <polygon points="6 3 20 12 6 21 6 3" />
    </svg>
  );
}

function StarIcon({ size = 16, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
}

function PackageIcon({ size = 16, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="m7.5 4.27 9 5.15" />
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
      <path d="m3.3 7 8.7 5 8.7-5" />
      <path d="M12 22V12" />
    </svg>
  );
}

// ─── Menu Showcase Sample Data ──────────────────────────────────────
const MENU_CATEGORIES = [
  { id: "pizza", label: "Pizzas", emoji: "🍕" },
  { id: "burger", label: "Burgers", emoji: "🍔" },
  { id: "drinks", label: "Drinks", emoji: "🥤" },
  { id: "deals", label: "Deals", emoji: "🔥" },
  { id: "sides", label: "Sides", emoji: "🍟" },
];

const MENU_PRODUCTS: Record<
  string,
  Array<{
    id: number;
    name: string;
    price: string;
    desc: string;
    image: string;
    badge?: string;
  }>
> = {
  pizza: [
    {
      id: 1,
      name: "Margherita Pizza",
      price: "Rs. 1,099",
      desc: "Rich Italian tomato sauce, 100% pure mozzarella & fresh basil.",
      image: "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=800&auto=format&fit=crop&q=80",
      badge: "Classic",
    },
    {
      id: 2,
      name: "Pepperoni Passion",
      price: "Rs. 1,499",
      desc: "Loaded with crispy beef pepperoni & double molten mozzarella cheese.",
      image: "https://images.unsplash.com/photo-1628840042765-356cda07504e?w=800&auto=format&fit=crop&q=80",
      badge: "Bestseller",
    },
    {
      id: 3,
      name: "BBQ Smoky Chicken",
      price: "Rs. 1,699",
      desc: "Grilled spicy chicken, sweet smoky BBQ drizzle, onions & green pepper.",
      image: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800&auto=format&fit=crop&q=80",
      badge: "Chef Special",
    },
    {
      id: 4,
      name: "Crown Crust Supreme",
      price: "Rs. 1,899",
      desc: "Golden stuffed cheese pockets crust topped with tikka chunks & olives.",
      image: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=800&auto=format&fit=crop&q=80",
      badge: "Popular",
    },
  ],
  burger: [
    {
      id: 5,
      name: "Crispy Zinger Supreme",
      price: "Rs. 599",
      desc: "Double-breaded crunchy chicken fillet with spicy garlic mayo & lettuce.",
      image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800&auto=format&fit=crop&q=80",
      badge: "Crispy",
    },
    {
      id: 6,
      name: "Double Smash Beef Burger",
      price: "Rs. 899",
      desc: "Two juicy grilled beef patties, cheddar slice & caramelized onions.",
      image: "https://images.unsplash.com/photo-1586190848861-99aa4a171e90?w=800&auto=format&fit=crop&q=80",
      badge: "Juicy",
    },
    {
      id: 7,
      name: "Jalapeno Fire Burger",
      price: "Rs. 749",
      desc: "Fiery Mexican jalapenos, pepper jack cheese & signature spicy chipotle.",
      image: "https://images.unsplash.com/photo-1550547660-d9450f859349?w=800&auto=format&fit=crop&q=80",
      badge: "Spicy",
    },
    {
      id: 8,
      name: "Grilled Chicken Club",
      price: "Rs. 699",
      desc: "Tender herb-marinated chicken breast, melted Swiss & smoky aioli.",
      image: "https://images.unsplash.com/photo-1520072959219-c595dc870360?w=800&auto=format&fit=crop&q=80",
      badge: "Healthy",
    },
  ],
  drinks: [
    {
      id: 9,
      name: "Mint Margarita Chiller",
      price: "Rs. 250",
      desc: "Crushed fresh garden mint, tangy lemon lime & chilled soda ice.",
      image: "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=800&auto=format&fit=crop&q=80",
      badge: "Refreshing",
    },
    {
      id: 10,
      name: "Belgian Chocolate Shake",
      price: "Rs. 450",
      desc: "Rich dark cocoa ganache blended with creamy vanilla ice cream.",
      image: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=800&auto=format&fit=crop&q=80",
      badge: "Thick",
    },
    {
      id: 11,
      name: "Fresh Peach Iced Tea",
      price: "Rs. 290",
      desc: "Cold brewed Ceylon black tea with natural sweet peach nectar.",
      image: "https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=800&auto=format&fit=crop&q=80",
      badge: "Chilled",
    },
    {
      id: 12,
      name: "Chilled Soft Drinks (1.5L)",
      price: "Rs. 220",
      desc: "Ice-cold Coca Cola, Sprite, or Fanta jumbo bottles.",
      image: "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=800&auto=format&fit=crop&q=80",
      badge: "Jumbo",
    },
  ],
  deals: [
    {
      id: 13,
      name: "Triple Pizza Feast Combo",
      price: "Rs. 3,100",
      desc: "3 Medium Pizzas of your choice + 1.5 Liter chilled drink.",
      image: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=800&auto=format&fit=crop&q=80",
      badge: "Save 30%",
    },
    {
      id: 14,
      name: "Family Box Extravaganza",
      price: "Rs. 3,700",
      desc: "2 Large Pizzas, 6 Crispy Wings, 1 Loaded Fries + 1.5L drink.",
      image: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800&auto=format&fit=crop&q=80",
      badge: "Mega Combo",
    },
    {
      id: 15,
      name: "Midnight Burger Deal",
      price: "Rs. 1,450",
      desc: "2 Zinger Burgers, 2 Fries, 2 Dips & 2 Cold Drinks.",
      image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800&auto=format&fit=crop&q=80",
      badge: "Late Night",
    },
    {
      id: 16,
      name: "Kids Buddy Meal",
      price: "Rs. 699",
      desc: "1 Mini Burger, 4 Golden Nuggets, Regular Fries & Juice Box.",
      image: "https://images.unsplash.com/photo-1550547660-d9450f859349?w=800&auto=format&fit=crop&q=80",
      badge: "Kids Special",
    },
  ],
  sides: [
    {
      id: 17,
      name: "Loaded Cheesy Garlic Fries",
      price: "Rs. 450",
      desc: "Golden crispy fries smothered in mozzarella cheese sauce & herbs.",
      image: "https://images.unsplash.com/photo-1585109649139-366815a0d713?w=800&auto=format&fit=crop&q=80",
      badge: "Cheesy",
    },
    {
      id: 18,
      name: "Buffalo Hot Wings (8 Pcs)",
      price: "Rs. 550",
      desc: "Tossed in fiery tangy Louisiana hot sauce served with ranch.",
      image: "https://images.unsplash.com/photo-1567620832903-9fc6debc209f?w=800&auto=format&fit=crop&q=80",
      badge: "Hot & Spicy",
    },
    {
      id: 19,
      name: "Crispy Mozzarella Sticks",
      price: "Rs. 499",
      desc: "6 golden crusted cheese sticks with savory herb marinara dip.",
      image: "https://images.unsplash.com/photo-1531749668029-2db88e4276c7?w=800&auto=format&fit=crop&q=80",
      badge: "Cheese Pull",
    },
    {
      id: 20,
      name: "Chicken Broast Piece",
      price: "Rs. 250",
      desc: "Golden pressure-fried crispy chicken served with garlic mayo.",
      image: "https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=800&auto=format&fit=crop&q=80",
      badge: "Crispy",
    },
  ],
};

// ─── Engine Feature Module Tabs ─────────────────────────────────────
const ENGINE_TABS = [
  { id: "pos", label: "POS", icon: Laptop },
  { id: "delivery", label: "Delivery", icon: Bike },
  { id: "kds", label: "Kitchen Display", icon: ChefHat },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "inventory", label: "Inventory", icon: PackageIcon },
  { id: "branches", label: "Multi-Branch", icon: Building2 },
];

export default function HomePage() {
  const phoneNumber = "0302-5260958";
  const rawPhone = "03025260958";
  const whatsappUrl = `https://wa.me/923025260958?text=${encodeURIComponent(
    "Salam Syed Zeeshan Haider, I am interested in SoleWhat Cloud POS, WhatsApp Automation & Multi-Store Ordering System."
  )}`;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeMenuCat, setActiveMenuCat] = useState("pizza");
  const [activeEngineTab, setActiveEngineTab] = useState("pos");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [demoVideoOpen, setDemoVideoOpen] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);

  useEffect(() => {
    document.title = "SoleWhat — Universal Cloud POS, WhatsApp AI & Ordering OS";
  }, []);

  const handleAddToCartToast = (itemName: string) => {
    setToastMessage(`Added "${itemName}" to interactive counter demo!`);
    setTimeout(() => setToastMessage(null), 2500);
  };

  const handleSubscribeNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail) return;
    setNewsletterSubscribed(true);
    setTimeout(() => {
      setNewsletterEmail("");
      setNewsletterSubscribed(false);
    }, 3500);
  };

  return (
    <div className="min-h-screen bg-[#fafafc] text-slate-900 font-sans antialiased selection:bg-orange-500 selection:text-white">
      {/* ─── Schema.org Structured Data for SEO ─── */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "SoftwareApplication",
                "name": "SoleWhat",
                "applicationCategory": "BusinessApplication",
                "operatingSystem": "Web, Windows, Android, iOS",
                "url": "https://www.solewhat.store",
                "description":
                  "SoleWhat is the modern all-in-one restaurant and retail POS platform with automated WhatsApp AI ordering, KDS, thermal receipt printing, and multi-branch management.",
                "offers": {
                  "@type": "Offer",
                  "price": "0",
                  "priceCurrency": "PKR",
                },
              },
            ],
          }),
        }}
      />

      {/* ─── TOAST NOTIFICATION ─── */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs sm:text-sm font-bold px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 border border-slate-700 animate-in fade-in slide-in-from-bottom-4 duration-200">
          <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ─── VIDEO / DEMO POPUP MODAL ─── */}
      {demoVideoOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="relative w-full max-w-2xl bg-slate-900 rounded-2xl overflow-hidden shadow-2xl border border-slate-800">
            <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-950/60">
              <div className="flex items-center gap-2">
                <SoleWhatLogo size={24} variant="shield" showGlow={false} />
                <span className="text-white text-sm font-bold">SoleWhat POS &amp; WhatsApp AI Demo</span>
              </div>
              <button
                type="button"
                onClick={() => setDemoVideoOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
              >
                <CloseIcon size={18} />
              </button>
            </div>
            <div className="p-6 sm:p-8 space-y-5 text-center">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-orange-500 to-amber-500 flex items-center justify-center mx-auto text-white shadow-lg shadow-orange-500/25">
                <PlayIcon size={28} className="translate-x-0.5" />
              </div>
              <div>
                <h3 className="text-xl font-black text-white">Experience SoleWhat Live in 2 Minutes</h3>
                <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto mt-1.5 leading-relaxed">
                  Launch the live customer menu, counter POS terminal, or WhatsApp AI bot simulator directly inside your browser without installing anything.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <Link
                  href="/menu2?shop=demo"
                  target="_blank"
                  className="p-3.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 text-left transition no-underline group"
                >
                  <div className="text-xs font-bold text-orange-400 flex items-center justify-between">
                    <span>1. Customer Menu 2.0</span>
                    <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
                  </div>
                  <p className="text-[11px] text-slate-300 mt-0.5">Explore mobile ordering with VIP membership card</p>
                </Link>
                <Link
                  href="/admin/login"
                  target="_blank"
                  className="p-3.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 text-left transition no-underline group"
                >
                  <div className="text-xs font-bold text-emerald-400 flex items-center justify-between">
                    <span>2. Branch Admin &amp; POS</span>
                    <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
                  </div>
                  <p className="text-[11px] text-slate-300 mt-0.5">Counter order entry &amp; thermal receipt printing</p>
                </Link>
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setDemoVideoOpen(false)}
                  className="px-6 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs shadow-md transition"
                >
                  Close &amp; Continue Browsing
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── TOP NAVBAR ─── */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
          {/* Brand Logo Lockup */}
          <Link href="/" className="flex items-center gap-2.5 no-underline group">
            <SoleWhatLogo size={36} variant="shield" showGlow={false} />
            <div className="flex items-center gap-1.5">
              <span className="font-black text-2xl tracking-tight text-slate-900 group-hover:text-orange-600 transition-colors">
                Sole<span className="text-orange-500">What</span>
              </span>
              <span className="bg-gradient-to-r from-orange-500 to-amber-500 text-white text-[10px] font-black px-1.5 py-0.5 rounded-[4px] tracking-wider uppercase shadow-xs">
                OS
              </span>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden lg:flex items-center gap-7 text-xs font-bold text-slate-600">
            <Link href="/" className="text-orange-600 font-extrabold hover:text-orange-600 transition">
              Home
            </Link>
            <a href="#whatsapp-features" className="hover:text-orange-600 transition">
              Products
            </a>
            <a href="#counter-kitchen" className="hover:text-orange-600 transition">
              Solutions
            </a>
            <a href="#test-modules" className="hover:text-orange-600 transition">
              Pricing
            </a>
            <a href="#features-engine" className="hover:text-orange-600 transition">
              Resources
            </a>
          </nav>

          {/* Desktop Right Actions */}
          <div className="hidden sm:flex items-center gap-3">
            <Link
              href="/admin/login"
              className="text-xs font-bold text-slate-700 hover:text-orange-600 px-3 py-2 rounded-lg transition"
            >
              Sign In
            </Link>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-xs font-black shadow-md shadow-orange-500/25 hover:shadow-lg hover:shadow-orange-500/35 transition-all no-underline"
            >
              <span>Get Started</span>
              <ArrowRight size={14} />
            </a>
          </div>

          {/* Mobile Menu Hamburger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100 transition"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <CloseIcon size={22} /> : <MenuIcon size={22} />}
          </button>
        </div>

        {/* Mobile Slide-down Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-b border-slate-200 bg-white px-4 pt-3 pb-6 space-y-3 shadow-xl animate-in slide-in-from-top-3 duration-200">
            <nav className="flex flex-col gap-2 text-sm font-bold text-slate-700">
              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg text-orange-600 bg-orange-50"
              >
                Home
              </Link>
              <a
                href="#whatsapp-features"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-slate-100"
              >
                Products &amp; WhatsApp AI
              </a>
              <a
                href="#counter-kitchen"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-slate-100"
              >
                Menu &amp; Counter Solution
              </a>
              <a
                href="#features-engine"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-slate-100"
              >
                Core Engine
              </a>
              <a
                href="#test-modules"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-slate-100"
              >
                Live Interactive Demos
              </a>
            </nav>
            <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
              <Link
                href="/admin/login"
                className="w-full text-center py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700"
              >
                Sign In to Console
              </Link>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full text-center py-2.5 rounded-xl bg-orange-500 text-white text-xs font-black shadow-md shadow-orange-500/20"
              >
                Get Started on WhatsApp ↗
              </a>
            </div>
          </div>
        )}
      </header>

      {/* ─── HERO SECTION: UNIVERSAL CLOUD POS & WHATSAPP AI ─── */}
      <section className="relative overflow-hidden pt-8 sm:pt-14 pb-16 lg:pb-24">
        {/* Soft Ambient Radial Glow */}
        <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-gradient-to-br from-orange-400/15 via-amber-300/10 to-transparent rounded-full blur-3xl pointer-events-none -z-10" />
        <div className="absolute -top-12 left-0 w-80 h-80 bg-orange-500/10 rounded-full blur-3xl pointer-events-none -z-10" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left 6 Cols: Value Prop & CTA */}
            <div className="lg:col-span-6 space-y-6 text-left">
              {/* Pill Badge */}
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-orange-50 border border-orange-200/80 text-orange-700 text-xs font-black uppercase tracking-wider shadow-2xs">
                <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
                <span>Next-Gen Restaurant OS</span>
              </div>

              {/* Headline matching mockup */}
              <h1 className="text-3xl sm:text-5xl lg:text-5xl xl:text-6xl font-black text-slate-900 tracking-tight leading-[1.12]">
                Universal Cloud POS, <br />
                WhatsApp AI &amp; Ordering OS <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500">
                  For High-Growth Restaurants
                </span>
              </h1>

              {/* Subtitle */}
              <p className="text-sm sm:text-base text-slate-600 max-w-xl leading-relaxed">
                Run your restaurants, pizzerias, fast-food counters, and cafes with ultra-fast offline POS, automatic ESC/POS thermal printing, WhatsApp AI order-taking, and live branch operations.
              </p>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setDemoVideoOpen(true)}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-orange-500 via-orange-600 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-sm font-black shadow-lg shadow-orange-500/30 hover:shadow-xl hover:shadow-orange-500/40 hover:-translate-y-0.5 transition-all cursor-pointer"
                >
                  <PlayIcon size={16} className="fill-white" />
                  <span>Watch Demo</span>
                </button>

                <a
                  href="#whatsapp-features"
                  className="inline-flex items-center gap-1.5 px-6 py-3.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 hover:text-slate-900 text-sm font-extrabold shadow-xs transition-all no-underline"
                >
                  <span>Explore Features</span>
                  <ArrowRight size={15} />
                </a>
              </div>

              {/* Trust Badges matching mockup */}
              <div className="pt-3 flex flex-wrap items-center gap-4 sm:gap-6 text-xs font-bold text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={15} className="text-emerald-500" />
                  <span>No Setup Fee</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={15} className="text-emerald-500" />
                  <span>24/7 Support</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={15} className="text-emerald-500" />
                  <span>Secure &amp; Reliable</span>
                </span>
              </div>
            </div>

            {/* Right 6 Cols: Modern POS Terminal Device Mockup with Floating Badges */}
            <div className="lg:col-span-6 relative">
              <div className="relative mx-auto max-w-lg lg:max-w-none">
                {/* Floating Badge 1 (WhatsApp AI Ordering - Top Left/Right) */}
                <div className="absolute -top-4 sm:-top-6 right-2 sm:right-6 z-20 bg-white/95 backdrop-blur-md px-3.5 py-2.5 rounded-2xl shadow-xl border border-slate-200/80 flex items-center gap-2.5 animate-bounce duration-1000">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500 text-white flex items-center justify-center font-black shadow-md shadow-emerald-500/30">
                    <MessageSquare size={16} />
                  </div>
                  <div>
                    <div className="text-[11px] font-black text-slate-900 leading-tight">WhatsApp AI</div>
                    <div className="text-[9px] font-bold text-emerald-600">Auto Order Taking</div>
                  </div>
                </div>

                {/* Floating Badge 2 (Offline POS - Bottom Right) */}
                <div className="absolute -bottom-4 sm:-bottom-5 right-4 sm:right-10 z-20 bg-white/95 backdrop-blur-md px-3.5 py-2 rounded-2xl shadow-xl border border-slate-200/80 flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-orange-500/10 text-orange-600 flex items-center justify-center font-black">
                    <ShieldCheck size={16} />
                  </div>
                  <div>
                    <div className="text-[11px] font-black text-slate-900 leading-tight">Offline POS</div>
                    <div className="text-[9px] font-bold text-slate-500">Works Always &bull; 0 Delay</div>
                  </div>
                </div>

                {/* Main POS Terminal Hardware Image */}
                <div className="relative rounded-3xl overflow-hidden p-2 sm:p-4 bg-gradient-to-b from-orange-50/50 to-white/20 border border-orange-100/60 shadow-2xl">
                  <Image
                    src="/images/pos-terminal-showcase.png"
                    alt="Modern POS Terminal Dashboard Hardware with Touch Screen"
                    width={800}
                    height={533}
                    priority
                    className="w-full h-auto object-contain drop-shadow-[0_20px_40px_rgba(0,0,0,0.12)] hover:scale-[1.02] transition-transform duration-500"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── SECTION 2: WHY CHOOSE SOLEWHAT? (WHATSAPP SALES COUNTER) ─── */}
      <section id="whatsapp-features" className="py-16 sm:py-24 bg-white border-y border-slate-200/80 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Section Header */}
          <div className="text-center max-w-3xl mx-auto space-y-3 mb-14">
            <span className="text-[11px] font-black uppercase tracking-widest text-orange-600 bg-orange-50 px-3 py-1 rounded-full border border-orange-200/60">
              Why Choose SoleWhat?
            </span>
            <h2 className="text-2xl sm:text-4xl lg:text-4xl font-black text-slate-900 tracking-tight leading-tight">
              Turn WhatsApp Into Your <br className="hidden sm:block" />
              Highest-Grossing Sales Counter
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Meet more customers, take orders instantly, and grow your business with powerful tools built for restaurants and cafes.
            </p>
          </div>

          {/* 6 Feature Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Card 1: 24/7 AI Order Taking */}
            <div className="p-6 sm:p-7 rounded-2xl bg-white border border-slate-200/80 hover:border-orange-500/40 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group space-y-4">
              <div className="w-12 h-12 rounded-xl bg-orange-500/10 text-orange-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                <MessageSquare size={24} />
              </div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 group-hover:text-orange-600 transition-colors">
                24/7 AI Order-Taking Assistant
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Let customers place food orders on WhatsApp anytime with AI-powered conversational support, menu recommendations, and address capture.
              </p>
              <div className="pt-1">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-black text-orange-600 hover:text-orange-700 no-underline"
                >
                  <span>Learn More</span>
                  <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
                </a>
              </div>
            </div>

            {/* Card 2: Live WhatsApp Receipts */}
            <div className="p-6 sm:p-7 rounded-2xl bg-white border border-slate-200/80 hover:border-orange-500/40 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group space-y-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Receipt size={24} />
              </div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 group-hover:text-orange-600 transition-colors">
                Live WhatsApp Receipt &amp; Tracking
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Customers receive instant digital order receipts and real-time live cooking &amp; dispatch tracking links right on WhatsApp.
              </p>
              <div className="pt-1">
                <a
                  href="#counter-kitchen"
                  className="inline-flex items-center gap-1.5 text-xs font-black text-orange-600 hover:text-orange-700 no-underline"
                >
                  <span>Learn More</span>
                  <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
                </a>
              </div>
            </div>

            {/* Card 3: Automated Rider WhatsApp Alerts */}
            <div className="p-6 sm:p-7 rounded-2xl bg-white border border-slate-200/80 hover:border-orange-500/40 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group space-y-4">
              <div className="w-12 h-12 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Bike size={24} />
              </div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 group-hover:text-orange-600 transition-colors">
                Automated Rider WhatsApp Alerts
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Notify delivery riders instantly with customer map address, phone number, and COD cash amount as soon as food is bagged.
              </p>
              <div className="pt-1">
                <a
                  href="#test-modules"
                  className="inline-flex items-center gap-1.5 text-xs font-black text-orange-600 hover:text-orange-700 no-underline"
                >
                  <span>Learn More</span>
                  <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
                </a>
              </div>
            </div>

            {/* Card 4: Reach More Customers */}
            <div className="p-6 sm:p-7 rounded-2xl bg-white border border-slate-200/80 hover:border-orange-500/40 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group space-y-4">
              <div className="w-12 h-12 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Zap size={24} />
              </div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 group-hover:text-orange-600 transition-colors">
                Reach More Customers
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Promote weekend deals, special promos, and win-back inactive past buyers with automated safe WhatsApp broadcasts.
              </p>
              <div className="pt-1">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-black text-orange-600 hover:text-orange-700 no-underline"
                >
                  <span>Learn More</span>
                  <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
                </a>
              </div>
            </div>

            {/* Card 5: 1-Click WhatsApp or Web Ordering */}
            <div className="p-6 sm:p-7 rounded-2xl bg-white border border-slate-200/80 hover:border-orange-500/40 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group space-y-4">
              <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Smartphone size={24} />
              </div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 group-hover:text-orange-600 transition-colors">
                1-Click WhatsApp or Web Ordering
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Let customers order from anywhere with QR codes, Instagram bios, or website links with real-time kitchen dispatch.
              </p>
              <div className="pt-1">
                <Link
                  href="/menu2?shop=demo"
                  className="inline-flex items-center gap-1.5 text-xs font-black text-orange-600 hover:text-orange-700 no-underline"
                >
                  <span>Learn More</span>
                  <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            </div>

            {/* Card 6: Fast Food, Pizza & More */}
            <div className="p-6 sm:p-7 rounded-2xl bg-white border border-slate-200/80 hover:border-orange-500/40 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group space-y-4">
              <div className="w-12 h-12 rounded-xl bg-red-500/10 text-red-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                <UtensilsCrossed size={24} />
              </div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 group-hover:text-orange-600 transition-colors">
                Fast Food, Pizza &amp; More
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Configure crust sizes, dips, beverage pairings, and buy-1-get-1-free membership club packages with zero hassle.
              </p>
              <div className="pt-1">
                <a
                  href="#counter-kitchen"
                  className="inline-flex items-center gap-1.5 text-xs font-black text-orange-600 hover:text-orange-700 no-underline"
                >
                  <span>Learn More</span>
                  <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── SECTION 3: EVERYTHING YOUR COUNTER & KITCHEN NEED (LIVE MENU SHOWCASE) ─── */}
      <section id="counter-kitchen" className="py-16 sm:py-24 bg-[#fafafc] relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Section Header */}
          <div className="text-center max-w-3xl mx-auto space-y-3 mb-10">
            <span className="text-[11px] font-black uppercase tracking-widest text-orange-600 bg-orange-50 px-3 py-1 rounded-full border border-orange-200/60">
              Our Menu
            </span>
            <h2 className="text-2xl sm:text-4xl lg:text-4xl font-black text-slate-900 tracking-tight leading-tight">
              Everything Your Counter &amp; <br className="hidden sm:block" />
              Kitchen Need
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              A complete restaurant management solution with modern UI and lightning-fast POS order taking.
            </p>
          </div>

          {/* Category Chips Bar */}
          <div className="flex items-center justify-center gap-2 overflow-x-auto pb-4 no-scrollbar mb-8">
            {MENU_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveMenuCat(cat.id)}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-extrabold transition-all cursor-pointer shrink-0 shadow-2xs ${
                  activeMenuCat === cat.id
                    ? "bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md shadow-orange-500/25 scale-105"
                    : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200"
                }`}
              >
                <span>{cat.emoji}</span>
                <span>{cat.label}</span>
              </button>
            ))}
          </div>

          {/* Dynamic Products Grid + 20% OFF Deal Banner */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5 items-stretch">
            {/* 4 Product Cards */}
            {(MENU_PRODUCTS[activeMenuCat] || MENU_PRODUCTS.pizza).map((item) => (
              <div
                key={item.id}
                className="rounded-2xl overflow-hidden bg-white border border-slate-200/80 shadow-xs hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between group"
              >
                <div className="relative h-44 w-full overflow-hidden bg-slate-100">
                  {item.badge && (
                    <span className="absolute top-2.5 left-2.5 z-10 px-2 py-0.5 rounded-md bg-black/75 backdrop-blur-xs text-white text-[10px] font-black uppercase tracking-wider">
                      {item.badge}
                    </span>
                  )}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                </div>

                <div className="p-4 flex flex-col flex-1 justify-between space-y-3">
                  <div>
                    <h4 className="text-sm font-black text-slate-900 group-hover:text-orange-600 transition-colors line-clamp-1">
                      {item.name}
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <span className="text-sm font-black text-slate-900">{item.price}</span>
                    <button
                      type="button"
                      onClick={() => handleAddToCartToast(item.name)}
                      className="px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-black shadow-xs hover:scale-105 transition-all cursor-pointer"
                    >
                      Add +
                    </button>
                  </div>
                </div>
              </div>
            ))}

            {/* 5th Column: Special Deal 20% OFF Banner matching mockup */}
            <div className="rounded-2xl overflow-hidden relative text-white p-5 flex flex-col justify-between shadow-xl border border-orange-500/40 bg-gradient-to-br from-neutral-950 via-neutral-900 to-orange-950 group">
              {/* Background Pizza Art */}
              <div
                className="absolute inset-0 bg-cover bg-center opacity-35 mix-blend-luminosity scale-105 group-hover:scale-110 transition-transform duration-700 pointer-events-none"
                style={{
                  backgroundImage:
                    "url('https://images.unsplash.com/photo-1513104890138-7c749659a591?w=800&auto=format&fit=crop&q=80')",
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent pointer-events-none" />

              <div className="relative z-10 space-y-2">
                <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-orange-400 bg-orange-500/20 px-2 py-0.5 rounded-md border border-orange-500/30">
                  <Flame size={12} />
                  <span>Special Deal</span>
                </span>
                <h3 className="text-lg sm:text-xl font-black text-white leading-tight">
                  Get 20% OFF On All Pizzas
                </h3>
                <p className="text-[11px] text-white/80 leading-relaxed">
                  Stone-baked crusts, extra molten cheese, and complimentary dip sauces.
                </p>
              </div>

              <div className="relative z-10 pt-4">
                <Link
                  href="/menu2?shop=demo"
                  className="w-full text-center py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-xs font-black shadow-md block no-underline hover:scale-105 transition-all"
                >
                  Order Now &rarr;
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── SECTION 4: ONE ENGINE, COUNTLESS POSSIBILITIES (DASHBOARD PREVIEW) ─── */}
      <section id="features-engine" className="py-16 sm:py-24 bg-white border-y border-slate-200/80 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Section Header */}
          <div className="text-center max-w-3xl mx-auto space-y-3 mb-12">
            <span className="text-[11px] font-black uppercase tracking-widest text-orange-600 bg-orange-50 px-3 py-1 rounded-full border border-orange-200/60">
              Powerful Engine
            </span>
            <h2 className="text-2xl sm:text-4xl lg:text-4xl font-black text-slate-900 tracking-tight leading-tight">
              One Engine, Countless Possibilities
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              1 comprehensive restaurant management platform for all your business needs without any friction.
            </p>
          </div>

          {/* Module Selector Pills */}
          <div className="flex items-center justify-center gap-2 overflow-x-auto pb-4 no-scrollbar mb-10">
            {ENGINE_TABS.map((tab) => {
              const TabIcon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveEngineTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer shrink-0 ${
                    activeEngineTab === tab.id
                      ? "bg-slate-900 text-white shadow-md scale-105"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  <TabIcon size={14} className={activeEngineTab === tab.id ? "text-orange-400" : ""} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Engine Visual Layout (Left bullets + Right Interactive Dashboard Mockup) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left 4 Cols: Bullets & Action */}
            <div className="lg:col-span-4 space-y-6">
              <div className="space-y-3.5">
                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-orange-500/10 text-orange-600 flex items-center justify-center shrink-0 mt-0.5 font-bold text-xs">
                    ✓
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-slate-900">Super-Fast POS Interface</h4>
                    <p className="text-xs text-slate-500 mt-0.5">Instant item punch with zero lag &bull; 0.5s barcode lookup</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-orange-500/10 text-orange-600 flex items-center justify-center shrink-0 mt-0.5 font-bold text-xs">
                    ✓
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-slate-900">Manage Orders &amp; Tables</h4>
                    <p className="text-xs text-slate-500 mt-0.5">Dine-in table splits, takeaway &amp; doorstep delivery routing</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-orange-500/10 text-orange-600 flex items-center justify-center shrink-0 mt-0.5 font-bold text-xs">
                    ✓
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-slate-900">Track Sales in Real Time</h4>
                    <p className="text-xs text-slate-500 mt-0.5">Live gross revenue, net cash register &amp; shift closings</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-orange-500/10 text-orange-600 flex items-center justify-center shrink-0 mt-0.5 font-bold text-xs">
                    ✓
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-slate-900">Print Bills &amp; Receipts</h4>
                    <p className="text-xs text-slate-500 mt-0.5">Raw ESC/POS USB silent printing for 80mm &amp; 58mm rolls</p>
                  </div>
                </div>
              </div>

              <div>
                <a
                  href="/api/download-pos"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black shadow-lg transition-all no-underline"
                >
                  <Laptop size={15} className="text-orange-400" />
                  <span>Download Desktop POS (.exe)</span>
                </a>
              </div>
            </div>

            {/* Right 8 Cols: Interactive Sleek Dashboard Window */}
            <div className="lg:col-span-8">
              <div className="rounded-2xl border border-slate-200/90 bg-white shadow-2xl overflow-hidden">
                {/* Window Title Bar */}
                <div className="px-4 py-3 bg-slate-950 text-white flex items-center justify-between border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-red-500" />
                    <span className="w-3 h-3 rounded-full bg-amber-500" />
                    <span className="w-3 h-3 rounded-full bg-emerald-500" />
                    <span className="text-xs font-bold text-slate-400 ml-2">SoleWhat HQ Cloud Console &bull; Live Active</span>
                  </div>
                  <span className="text-[10px] font-black text-emerald-400 bg-emerald-500/20 px-2 py-0.5 rounded border border-emerald-500/30">
                    REALTIME SYNC ✓
                  </span>
                </div>

                {/* Dashboard Inner Body */}
                <div className="p-5 sm:p-6 space-y-5 bg-[#fafafc]">
                  {/* Top 3 KPI Cards matching mockup */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs space-y-1">
                      <span className="text-[11px] font-bold text-slate-500 uppercase">Total Orders</span>
                      <div className="text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2">
                        <span>1,248</span>
                        <span className="text-[11px] font-black text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
                          +14%
                        </span>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs space-y-1">
                      <span className="text-[11px] font-bold text-slate-500 uppercase">Total Sales</span>
                      <div className="text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2">
                        <span>Rs. 142,780</span>
                        <span className="text-[11px] font-black text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
                          +21%
                        </span>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs space-y-1">
                      <span className="text-[11px] font-bold text-slate-500 uppercase">Today&apos;s Revenue</span>
                      <div className="text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2">
                        <span>Rs. 48,240</span>
                        <span className="text-[11px] font-black text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
                          +18%
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Sparkline Sales Trend Chart + Recent Orders split */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                    {/* Glowing Sales Trend SVG */}
                    <div className="md:col-span-7 p-4 rounded-xl bg-white border border-slate-200 shadow-2xs space-y-2">
                      <div className="flex items-center justify-between text-xs font-extrabold text-slate-700">
                        <span>Sales Overview (Peak Hours)</span>
                        <span className="text-orange-600">Live Trend</span>
                      </div>
                      <div className="h-28 w-full flex items-end">
                        <svg viewBox="0 0 400 100" className="w-full h-full overflow-visible">
                          <defs>
                            <linearGradient id="gradOrange" x1="0%" y1="0%" x2="0%" y2="100%">
                              <stop offset="0%" stopColor="#f97316" stopOpacity="0.4" />
                              <stop offset="100%" stopColor="#f97316" stopOpacity="0.0" />
                            </linearGradient>
                          </defs>
                          <path
                            d="M0,80 Q50,30 100,50 T200,20 T300,45 T400,10 L400,100 L0,100 Z"
                            fill="url(#gradOrange)"
                          />
                          <path
                            d="M0,80 Q50,30 100,50 T200,20 T300,45 T400,10"
                            fill="none"
                            stroke="#ea580c"
                            strokeWidth="3.5"
                            strokeLinecap="round"
                          />
                          <circle cx="200" cy="20" r="5" fill="#ea580c" />
                          <circle cx="400" cy="10" r="5" fill="#10b981" />
                        </svg>
                      </div>
                    </div>

                    {/* Recent Orders List */}
                    <div className="md:col-span-5 p-4 rounded-xl bg-white border border-slate-200 shadow-2xs space-y-2.5">
                      <div className="text-xs font-black text-slate-800">Recent Live Orders</div>
                      <div className="space-y-2 text-xs">
                        <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-100">
                          <span className="font-extrabold text-slate-800">#1248 Pizza Crown</span>
                          <span className="font-black text-emerald-600">Rs. 1,899</span>
                        </div>
                        <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-100">
                          <span className="font-extrabold text-slate-800">#1247 Double Smash</span>
                          <span className="font-black text-emerald-600">Rs. 899</span>
                        </div>
                        <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-100">
                          <span className="font-extrabold text-slate-800">#1246 Loaded Fries</span>
                          <span className="font-black text-emerald-600">Rs. 450</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── SECTION 5: TEST EVERY MODULE DIRECTLY IN YOUR BROWSER ─── */}
      <section id="test-modules" className="py-16 sm:py-24 bg-[#fafafc] relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Section Header */}
          <div className="text-center max-w-3xl mx-auto space-y-3 mb-14">
            <span className="text-[11px] font-black uppercase tracking-widest text-orange-600 bg-orange-50 px-3 py-1 rounded-full border border-orange-200/60">
              Fully Integrated Modules
            </span>
            <h2 className="text-2xl sm:text-4xl lg:text-4xl font-black text-slate-900 tracking-tight leading-tight">
              Test Every Module Directly in <br className="hidden sm:block" />
              Your Browser
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Try the customer interface, dashboard, and more &mdash; all in one platform.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Left 7 Cols: 6 Interactive Launch Cards matching mockup */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Card 1: Customer Ordering */}
              <Link
                href="/menu2?shop=demo"
                target="_blank"
                className="p-5 rounded-2xl bg-white border border-slate-200/90 hover:border-orange-500/40 hover:shadow-lg transition-all no-underline group space-y-2.5"
              >
                <div className="w-10 h-10 rounded-xl bg-orange-500/10 text-orange-600 flex items-center justify-center font-bold">
                  <Smartphone size={20} />
                </div>
                <h4 className="text-sm font-black text-slate-900 group-hover:text-orange-600 transition-colors">
                  Customer Ordering
                </h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Order online via WhatsApp or mobile browser with table QR.
                </p>
                <div className="text-xs font-black text-orange-600 flex items-center gap-1 pt-1">
                  <span>Try Now</span>
                  <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>

              {/* Card 2: Admin Panel */}
              <Link
                href="/admin/login"
                target="_blank"
                className="p-5 rounded-2xl bg-white border border-slate-200/90 hover:border-orange-500/40 hover:shadow-lg transition-all no-underline group space-y-2.5"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold">
                  <SlidersHorizontal size={20} />
                </div>
                <h4 className="text-sm font-black text-slate-900 group-hover:text-orange-600 transition-colors">
                  Admin Panel
                </h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Manage menu, toppings, daily expenses &amp; cash closings.
                </p>
                <div className="text-xs font-black text-orange-600 flex items-center gap-1 pt-1">
                  <span>Try Now</span>
                  <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>

              {/* Card 3: Live Kitchen Display */}
              <Link
                href="/kitchen"
                target="_blank"
                className="p-5 rounded-2xl bg-white border border-slate-200/90 hover:border-orange-500/40 hover:shadow-lg transition-all no-underline group space-y-2.5"
              >
                <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center font-bold">
                  <ChefHat size={20} />
                </div>
                <h4 className="text-sm font-black text-slate-900 group-hover:text-orange-600 transition-colors">
                  Live Kitchen Display
                </h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Real-time chef KDS board with audio chimes &amp; ticket timers.
                </p>
                <div className="text-xs font-black text-orange-600 flex items-center gap-1 pt-1">
                  <span>Try Now</span>
                  <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>

              {/* Card 4: Rider Tracking */}
              <Link
                href="/admin/riders"
                target="_blank"
                className="p-5 rounded-2xl bg-white border border-slate-200/90 hover:border-orange-500/40 hover:shadow-lg transition-all no-underline group space-y-2.5"
              >
                <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center font-bold">
                  <Bike size={20} />
                </div>
                <h4 className="text-sm font-black text-slate-900 group-hover:text-orange-600 transition-colors">
                  Rider Tracking
                </h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Track delivery riders in real time with WhatsApp dispatch pings.
                </p>
                <div className="text-xs font-black text-orange-600 flex items-center gap-1 pt-1">
                  <span>Try Now</span>
                  <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>

              {/* Card 5: Analytics Dashboard */}
              <Link
                href="/admin/analytics"
                target="_blank"
                className="p-5 rounded-2xl bg-white border border-slate-200/90 hover:border-orange-500/40 hover:shadow-lg transition-all no-underline group space-y-2.5"
              >
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center font-bold">
                  <BarChart3 size={20} />
                </div>
                <h4 className="text-sm font-black text-slate-900 group-hover:text-orange-600 transition-colors">
                  Analytics Dashboard
                </h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  15 &amp; 30 days revenue reports, customer retention &amp; margins.
                </p>
                <div className="text-xs font-black text-orange-600 flex items-center gap-1 pt-1">
                  <span>Try Now</span>
                  <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>

              {/* Card 6: Settings & Multi-Branch */}
              <Link
                href="/super-admin/login"
                target="_blank"
                className="p-5 rounded-2xl bg-white border border-slate-200/90 hover:border-orange-500/40 hover:shadow-lg transition-all no-underline group space-y-2.5"
              >
                <div className="w-10 h-10 rounded-xl bg-red-500/10 text-red-600 flex items-center justify-center font-bold">
                  <Building2 size={20} />
                </div>
                <h4 className="text-sm font-black text-slate-900 group-hover:text-orange-600 transition-colors">
                  Settings &amp; Branches
                </h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Central fleet control for multi-branch restaurant owners.
                </p>
                <div className="text-xs font-black text-orange-600 flex items-center gap-1 pt-1">
                  <span>Try Now</span>
                  <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            </div>

            {/* Right 5 Cols: High-Res Smartphone Food Ordering Mockup */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="relative max-w-xs sm:max-w-sm">
                <div className="absolute -inset-4 bg-gradient-to-r from-orange-400/20 to-amber-300/20 rounded-full blur-2xl -z-10" />
                <Image
                  src="/images/mobile-app-showcase.png"
                  alt="SoleWhat Mobile Food Ordering App Mockup on Smartphone"
                  width={600}
                  height={900}
                  className="w-full h-auto object-contain drop-shadow-[0_20px_40px_rgba(0,0,0,0.15)] hover:scale-105 transition-transform duration-500"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── SECTION 6: WHAT OUR CUSTOMERS SAY (TESTIMONIALS) ─── */}
      <section className="py-16 sm:py-24 bg-white border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="text-center max-w-2xl mx-auto space-y-3 mb-14">
            <span className="text-[11px] font-black uppercase tracking-widest text-orange-600 bg-orange-50 px-3 py-1 rounded-full border border-orange-200/60">
              Trusted by Thousands
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
              What Our Customers Say
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Read how leading restaurants and fast-food chains grow with SoleWhat.
            </p>
          </div>

          {/* Testimonial Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-7 rounded-2xl bg-[#fafafc] border border-slate-200 shadow-2xs space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center gap-1 text-amber-500">
                  <StarIcon size={16} className="fill-amber-400" />
                  <StarIcon size={16} className="fill-amber-400" />
                  <StarIcon size={16} className="fill-amber-400" />
                  <StarIcon size={16} className="fill-amber-400" />
                  <StarIcon size={16} className="fill-amber-400" />
                </div>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed italic">
                  &ldquo;SoleWhat has completely transformed our pizzeria. Super easy to use, offline-proof, and thermal receipts print silently in half a second!&rdquo;
                </p>
              </div>
              <div className="flex items-center gap-3 pt-3 border-t border-slate-200/80">
                <div className="w-10 h-10 rounded-full bg-orange-500 text-white font-black flex items-center justify-center text-sm shadow-sm">
                  AK
                </div>
                <div>
                  <div className="text-xs font-black text-slate-900">Ahmed Khan</div>
                  <div className="text-[11px] text-slate-500">Pizzeria Owner &bull; Lahore</div>
                </div>
              </div>
            </div>

            <div className="p-7 rounded-2xl bg-[#fafafc] border border-slate-200 shadow-2xs space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center gap-1 text-amber-500">
                  <StarIcon size={16} className="fill-amber-400" />
                  <StarIcon size={16} className="fill-amber-400" />
                  <StarIcon size={16} className="fill-amber-400" />
                  <StarIcon size={16} className="fill-amber-400" />
                  <StarIcon size={16} className="fill-amber-400" />
                </div>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed italic">
                  &ldquo;WhatsApp AI ordering is an absolute game changer. Our delivery volume jumped 3x without having to answer endless phone calls!&rdquo;
                </p>
              </div>
              <div className="flex items-center gap-3 pt-3 border-t border-slate-200/80">
                <div className="w-10 h-10 rounded-full bg-emerald-500 text-white font-black flex items-center justify-center text-sm shadow-sm">
                  SN
                </div>
                <div>
                  <div className="text-xs font-black text-slate-900">Sara Noor</div>
                  <div className="text-[11px] text-slate-500">Cafe Director &bull; Islamabad</div>
                </div>
              </div>
            </div>

            <div className="p-7 rounded-2xl bg-[#fafafc] border border-slate-200 shadow-2xs space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center gap-1 text-amber-500">
                  <StarIcon size={16} className="fill-amber-400" />
                  <StarIcon size={16} className="fill-amber-400" />
                  <StarIcon size={16} className="fill-amber-400" />
                  <StarIcon size={16} className="fill-amber-400" />
                  <StarIcon size={16} className="fill-amber-400" />
                </div>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed italic">
                  &ldquo;Best POS software for fast food chains. Central staff PINs, multi-branch control, and live KDS make operations seamless.&rdquo;
                </p>
              </div>
              <div className="flex items-center gap-3 pt-3 border-t border-slate-200/80">
                <div className="w-10 h-10 rounded-full bg-blue-600 text-white font-black flex items-center justify-center text-sm shadow-sm">
                  UA
                </div>
                <div>
                  <div className="text-xs font-black text-slate-900">Usman Ali</div>
                  <div className="text-[11px] text-slate-500">Fast Food Chain &bull; Rawalpindi</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── SECTION 7: BOTTOM CTA BANNER (DARK LUXURY FOOD ART) ─── */}
      <section className="py-12 sm:py-16 bg-[#fafafc]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl overflow-hidden relative bg-gradient-to-r from-neutral-950 via-neutral-900 to-orange-950 text-white p-8 sm:p-12 lg:p-16 shadow-2xl border border-orange-500/30">
            {/* Background Texture & Glow */}
            <div
              className="absolute right-0 top-0 bottom-0 w-1/2 bg-cover bg-center opacity-30 mix-blend-luminosity pointer-events-none hidden md:block"
              style={{
                backgroundImage:
                  "url('https://images.unsplash.com/photo-1513104890138-7c749659a591?w=1200&auto=format&fit=crop&q=80')",
              }}
            />
            <div className="absolute top-0 right-1/3 w-80 h-80 bg-orange-500/20 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 max-w-2xl space-y-5">
              <h2 className="text-2xl sm:text-4xl lg:text-4xl font-black tracking-tight leading-tight">
                Launch SoleWhat For Your <br />
                Restaurant or Retail Chain
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 max-w-lg leading-relaxed">
                Get full access with a 7-day free trial. Direct WhatsApp onboarding, fast thermal printing setup, and 24/7 dedicated support.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-xs sm:text-sm font-black shadow-lg shadow-orange-500/30 transition-all no-underline"
                >
                  <span>Start Free Trial</span>
                  <ArrowRight size={15} />
                </a>

                <a
                  href="/api/download-pos"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white text-xs sm:text-sm font-bold transition-all no-underline"
                >
                  <Laptop size={15} className="text-orange-400" />
                  <span>Download POS App (v1.8.26 .exe)</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── SECTION 8: DARK FOOTER MATCHING MOCKUP ─── */}
      <footer className="bg-[#090d16] text-slate-400 text-xs border-t border-slate-800/80 pt-16 pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Main Footer Columns */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-10">
            {/* Col 1 & 2: Brand Lockup & Tagline */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center gap-2">
                <SoleWhatLogo size={32} variant="shield" showGlow={false} />
                <span className="font-extrabold text-xl tracking-tight text-white">
                  Sole<span className="text-orange-400">What</span>
                </span>
                <span className="bg-orange-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded tracking-wider uppercase">
                  OS
                </span>
              </div>
              <p className="text-xs text-slate-400 max-w-sm leading-relaxed">
                Smart Restaurant OS for a Smarter Business. Multi-branch cloud POS, automated WhatsApp AI ordering, silent thermal printing, and realtime kitchen display.
              </p>
              <div className="flex items-center gap-3 pt-2 text-slate-400">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-lg bg-slate-800/80 hover:bg-orange-500 hover:text-white flex items-center justify-center transition"
                  title="WhatsApp"
                >
                  <MessageSquare size={14} />
                </a>
                <Link
                  href="/admin/login"
                  className="w-8 h-8 rounded-lg bg-slate-800/80 hover:bg-orange-500 hover:text-white flex items-center justify-center transition"
                  title="Admin Console"
                >
                  <SlidersHorizontal size={14} />
                </Link>
                <Link
                  href="/download-app"
                  className="w-8 h-8 rounded-lg bg-slate-800/80 hover:bg-orange-500 hover:text-white flex items-center justify-center transition"
                  title="Download Mobile & POS Apps"
                >
                  <Smartphone size={14} />
                </Link>
              </div>
            </div>

            {/* Col 3: Product */}
            <div className="space-y-3">
              <div className="font-black text-white text-xs uppercase tracking-wider">Product</div>
              <ul className="space-y-2 text-slate-400">
                <li>
                  <a href="#features-engine" className="hover:text-white transition">
                    POS System
                  </a>
                </li>
                <li>
                  <a href="#whatsapp-features" className="hover:text-white transition">
                    WhatsApp AI Ordering
                  </a>
                </li>
                <li>
                  <Link href="/kitchen" className="hover:text-white transition">
                    Kitchen Display (KDS)
                  </Link>
                </li>
                <li>
                  <Link href="/api/download-pos" className="hover:text-white transition">
                    Windows Desktop App (.exe)
                  </Link>
                </li>
                <li>
                  <Link href="/download-app" className="hover:text-white transition">
                    Android APK (v1.0.19)
                  </Link>
                </li>
              </ul>
            </div>

            {/* Col 4: Resources */}
            <div className="space-y-3">
              <div className="font-black text-white text-xs uppercase tracking-wider">Resources</div>
              <ul className="space-y-2 text-slate-400">
                <li>
                  <Link href="/menu2?shop=demo" className="hover:text-white transition">
                    Interactive Menu Demo
                  </Link>
                </li>
                <li>
                  <Link href="/admin/login" className="hover:text-white transition">
                    Store Admin Console
                  </Link>
                </li>
                <li>
                  <Link href="/super-admin/login" className="hover:text-white transition">
                    Super Admin HQ
                  </Link>
                </li>
                <li>
                  <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="hover:text-white transition">
                    Help Center &amp; Support
                  </a>
                </li>
              </ul>
            </div>

            {/* Col 5: Newsletter Subscribe */}
            <div className="space-y-3">
              <div className="font-black text-white text-xs uppercase tracking-wider">Subscribe to Newsletter</div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Get the latest POS updates, release notes, and growth guides.
              </p>
              <form onSubmit={handleSubscribeNewsletter} className="flex items-center gap-2">
                <input
                  type="email"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Your email address"
                  className="bg-slate-850/80 border border-slate-700/80 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-orange-500 w-full"
                />
                <button
                  type="submit"
                  className="p-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white shrink-0 transition"
                >
                  <Send size={14} />
                </button>
              </form>
              {newsletterSubscribed && (
                <p className="text-[11px] text-emerald-400 font-bold">Subscribed successfully! Thank you.</p>
              )}
            </div>
          </div>

          {/* Bottom Bar: Copyright & Location */}
          <div className="pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-500">
            <div>&copy; 2026 SoleWhat Technologies. All rights reserved.</div>
            <div className="flex items-center gap-1 font-semibold text-slate-400">
              <span>Made with</span>
              <span className="text-red-500">&hearts;</span>
              <span>in Pakistan 🇵🇰</span>
            </div>
            <div className="flex items-center gap-4">
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="hover:text-white transition">
                Contact: {phoneNumber}
              </a>
              <span>&bull;</span>
              <Link href="/privacy" className="hover:text-white transition">
                Privacy
              </Link>
              <span>&bull;</span>
              <Link href="/terms" className="hover:text-white transition">
                Terms
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
