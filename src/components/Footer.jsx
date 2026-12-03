import React from 'react';
import { Instagram, MessageCircle, MapPin, Phone, Clock } from 'lucide-react';
import Logo from './Logo';

export default function Footer({ categories = [], onNavigateSection, onSelectCategory, onOpenAdmin }) {
  return (
    <footer className="mt-12 pb-24 md:pb-10 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto glass-panel rounded-[2.25rem] p-7 sm:p-10">
        <div className="grid sm:grid-cols-2 lg:grid-cols-12 gap-8">
          {/* Brand */}
          <div className="lg:col-span-4 space-y-4">
            <Logo size="md" />
            <p className="text-xs sm:text-sm text-emerald-900/75 leading-relaxed max-w-xs">
              <strong>SIP FRESH. LIVE FRESH.</strong> Handcrafted cold-pressed juices, thick milkshakes,
              sparkling mojitos, and royal faloodas poured fresh daily.
            </p>
            <div className="flex items-center gap-2.5">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                className="glass-pill px-3.5 py-2 rounded-xl text-xs font-bold text-emerald-950 inline-flex items-center gap-1.5 hover:bg-white"
              >
                <Instagram className="w-4 h-4 text-rose-500" /> Instagram
              </a>
              <a
                href="https://wa.me/919876543210"
                target="_blank"
                rel="noreferrer"
                className="glass-pill px-3.5 py-2 rounded-xl text-xs font-bold text-emerald-950 inline-flex items-center gap-1.5 hover:bg-white"
              >
                <MessageCircle className="w-4 h-4 text-emerald-600" /> WhatsApp
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="font-display font-extrabold text-sm text-emerald-950">Quick Links</h4>
            <ul className="space-y-2 text-xs font-semibold text-emerald-900/75">
              <li>
                <button onClick={() => onNavigateSection('home')} className="hover:text-emerald-950 cursor-pointer">
                  Home
                </button>
              </li>
              <li>
                <button onClick={() => onNavigateSection('menu')} className="hover:text-emerald-950 cursor-pointer">
                  Explore Menu
                </button>
              </li>
              <li>
                <button onClick={() => onNavigateSection('about')} className="hover:text-emerald-950 cursor-pointer">
                  About JUICEEE
                </button>
              </li>
              <li>
                <button onClick={() => onNavigateSection('contact')} className="hover:text-emerald-950 cursor-pointer">
                  Contact & Maps
                </button>
              </li>
              <li>
                <button onClick={onOpenAdmin} className="hover:text-emerald-950 cursor-pointer">
                  Admin Dashboard
                </button>
              </li>
            </ul>
          </div>

          {/* Menu Categories */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="font-display font-extrabold text-sm text-emerald-950">Menu Categories</h4>
            <ul className="grid grid-cols-1 gap-2 text-xs font-semibold text-emerald-900/75">
              {categories.map((c) => (
                <li key={c.id}>
                  <button
                    onClick={() => onSelectCategory(c.slug)}
                    className="hover:text-emerald-950 text-left cursor-pointer"
                  >
                    {c.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact & Location */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="font-display font-extrabold text-sm text-emerald-950">Visit Flagship Bar</h4>
            <div className="space-y-2.5 text-xs text-emerald-900/75">
              <p className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                #42, 100 Feet Road, Indiranagar, Bengaluru 560038
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-emerald-600 shrink-0" />
                +91 98765 43210 · hello@juiceee.in
              </p>
              <p className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-lime-600 shrink-0" />
                Open Daily: 8:00 AM – 11:00 PM
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8 pt-5 border-t border-white/60 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-semibold text-emerald-900/65">
          <p>© {new Date().getFullYear()} JUICEEE Fresh Bar. All rights reserved.</p>
          <p>Crafted with cold-pressed love · Zero added preservatives</p>
        </div>
      </div>
    </footer>
  );
}
