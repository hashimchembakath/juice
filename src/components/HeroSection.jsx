import React from 'react';
import { ArrowRight, Sparkles, Clock, Leaf, Droplets, Star } from 'lucide-react';

export default function HeroSection({ onOrderNow, onExploreMenu }) {
  return (
    <section id="home" className="relative pt-6 pb-12 sm:pt-10 sm:pb-16 px-4 sm:px-6 overflow-hidden">
      {/* Ambient floating fruit-color orbs */}
      <div className="pointer-events-none absolute -top-12 -left-16 w-72 h-72 rounded-full bg-lime-300/35 blur-3xl" />
      <div className="pointer-events-none absolute top-24 -right-20 w-80 h-80 rounded-full bg-orange-300/30 blur-3xl" />

      <div className="max-w-7xl mx-auto">
        <div className="glass-panel rounded-[2.25rem] p-6 sm:p-10 lg:p-12 relative overflow-hidden">
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-6 space-y-6 relative z-10">
              <div className="inline-flex items-center gap-2 glass-pill rounded-full px-4 py-1.5 text-xs font-extrabold tracking-wide text-emerald-900 uppercase">
                <Sparkles className="w-3.5 h-3.5 text-orange-500" />
                100% Cold-Pressed · Zero Refined Sugar
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-emerald-950 leading-[1.04]">
                SIP FRESH.{' '}
                <span className="bg-gradient-to-r from-lime-600 via-emerald-600 to-orange-500 bg-clip-text text-transparent">
                  LIVE FRESH.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-emerald-900/80 max-w-xl leading-relaxed font-medium">
                Freshly squeezed happiness in every glass. Handcrafted cold-pressed juices, velvet milkshakes,
                sparkling mojitos, and royal faloodas poured to order.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <button
                  onClick={onOrderNow}
                  className="btn-liquid-primary px-7 py-3.5 rounded-2xl font-display font-extrabold text-base inline-flex items-center gap-2 cursor-pointer"
                >
                  Order Now
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={onExploreMenu}
                  className="glass-pill px-7 py-3.5 rounded-2xl font-display font-bold text-base text-emerald-950 hover:bg-white/90 transition cursor-pointer"
                >
                  Explore Menu
                </button>
              </div>

              {/* Liquid Glass Trust Metrics */}
              <div className="grid grid-cols-3 gap-3 pt-3">
                <div className="glass-card rounded-2xl p-3.5">
                  <div className="flex items-center gap-1.5 text-orange-500 font-extrabold text-sm">
                    <Clock className="w-4 h-4" />
                    25 Min
                  </div>
                  <p className="text-xs text-emerald-900/70 font-medium mt-0.5">Chilled Delivery</p>
                </div>
                <div className="glass-card rounded-2xl p-3.5">
                  <div className="flex items-center gap-1.5 text-emerald-600 font-extrabold text-sm">
                    <Leaf className="w-4 h-4" />
                    Farm Fresh
                  </div>
                  <p className="text-xs text-emerald-900/70 font-medium mt-0.5">Daily Harvest</p>
                </div>
                <div className="glass-card rounded-2xl p-3.5">
                  <div className="flex items-center gap-1.5 text-rose-500 font-extrabold text-sm">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                    4.9 / 5
                  </div>
                  <p className="text-xs text-emerald-900/70 font-medium mt-0.5">12k+ Happy Sips</p>
                </div>
              </div>
            </div>

            {/* Right Visual Showcase with Floating Liquid Glass Elements */}
            <div className="lg:col-span-6 relative">
              <div className="relative rounded-[2rem] overflow-hidden shadow-2xl border border-white/80 aspect-[16/11] sm:aspect-[16/10]">
                <img
                  src="/images/hero-juice.jpg"
                  alt="JUICEEE Freshly Pressed Tropical Juices"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/25 via-transparent to-white/10" />
              </div>

              {/* Floating Glass Pill Top-Left */}
              <div className="hidden sm:flex glass-panel rounded-2xl px-4 py-3 items-center gap-3 absolute -top-4 -left-4 animate-float-slow">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-lime-400 to-emerald-500 flex items-center justify-center text-white shadow">
                  <Droplets className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-extrabold text-emerald-950">Pressed on Order</p>
                  <p className="text-[11px] text-emerald-800/75 font-medium">Zero preservatives ever</p>
                </div>
              </div>

              {/* Floating Glass Pill Bottom-Right */}
              <div className="glass-panel rounded-2xl px-4 py-3 flex items-center gap-3 absolute -bottom-4 right-3 sm:-right-3 animate-float-reverse">
                <div className="flex -space-x-2">
                  <span className="w-7 h-7 rounded-full bg-orange-400 border-2 border-white flex items-center justify-center text-xs">🍊</span>
                  <span className="w-7 h-7 rounded-full bg-lime-400 border-2 border-white flex items-center justify-center text-xs">🍋</span>
                  <span className="w-7 h-7 rounded-full bg-rose-400 border-2 border-white flex items-center justify-center text-xs">🍓</span>
                </div>
                <div>
                  <p className="text-xs font-extrabold text-emerald-950">Today's Fresh Batch</p>
                  <p className="text-[11px] text-emerald-800/75 font-medium">Use code <span className="font-extrabold text-orange-600">FRESH20</span></p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
