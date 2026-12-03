import React, { useState } from 'react';
import {
  MapPin,
  Clock,
  Phone,
  Mail,
  MessageCircle,
  Instagram,
  Send,
  Star,
  Leaf,
  Droplets,
  Award,
  ExternalLink,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useToast } from '../context/ToastContext';

const IG_POSTS = [
  { img: '/images/juiceee-signature.jpg', caption: 'Golden Hour Sunset Elixir ✨' },
  { img: '/images/royal-falooda.jpg', caption: 'Royal Rose Shahi Falooda layers 🌹' },
  { img: '/images/mojito-lime.jpg', caption: 'Afternoon Mojito Crush 🍋' },
  { img: '/images/smoothie-berry.jpg', caption: 'Acai & Wild Berry Glow 🫐' },
];

export default function AboutAndContact({ onNavigateMenu }) {
  const { showToast } = useToast();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: 'Feedback',
    message: '',
    rating: 5,
  });
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await apiRequest('/api/contact', { method: 'POST', body: form });
      showToast(res.message);
      setForm({ name: '', email: '', phone: '', subject: 'Feedback', message: '', rating: 5 });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-16 py-10 px-4 sm:px-6">
      {/* ABOUT SECTION */}
      <section id="about" className="max-w-7xl mx-auto">
        <div className="glass-panel rounded-[2.25rem] p-6 sm:p-10 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-flex items-center gap-1.5 glass-pill px-3.5 py-1.5 rounded-full text-xs font-extrabold text-emerald-800 uppercase tracking-wider">
              <Leaf className="w-3.5 h-3.5 text-lime-600" /> Our Fresh Craft
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-black text-emerald-950 leading-tight">
              Pressed Cold. Served Pure. Never Bottled Overnight.
            </h2>
            <p className="text-sm sm:text-base text-emerald-900/80 leading-relaxed">
              At <strong>JUICEEE</strong>, every glass begins with hand-picked seasonal produce sourced directly
              from trusted orchards each morning. Using slow hydraulic cold-pressing and custom gelato spinning,
              we preserve natural enzymes, vivid fruit flavor, and radiant nutrition.
            </p>

            <div className="grid sm:grid-cols-3 gap-3 pt-1">
              {[
                { icon: Droplets, title: 'Cold-Pressed', desc: 'Max vitamins & live enzymes' },
                { icon: Leaf, title: 'Zero Sugar', desc: 'Pure natural fruit sweetness' },
                { icon: Award, title: 'Eco Glassware', desc: 'Chilled insulated delivery' },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="glass-card rounded-2xl p-3.5">
                    <Icon className="w-5 h-5 text-emerald-600 mb-1.5" />
                    <p className="font-display font-extrabold text-sm text-emerald-950">{item.title}</p>
                    <p className="text-xs text-emerald-900/70 mt-0.5">{item.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Instagram Social Integration */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-amber-400 via-rose-500 to-purple-600 text-white flex items-center justify-center shadow">
                  <Instagram className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-display font-black text-sm text-emerald-950">@juiceee.fresh</p>
                  <p className="text-[11px] font-semibold text-emerald-800/70">Daily pours on Instagram</p>
                </div>
              </div>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                className="glass-pill px-3.5 py-1.5 rounded-full text-xs font-bold text-emerald-950 inline-flex items-center gap-1 hover:bg-white"
              >
                Follow <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {IG_POSTS.map((post) => (
                <button
                  key={post.caption}
                  onClick={onNavigateMenu}
                  className="group relative rounded-2xl overflow-hidden aspect-square border border-white/80 shadow cursor-pointer text-left"
                >
                  <img
                    src={post.img}
                    alt={post.caption}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-emerald-950/75 to-transparent">
                    <p className="text-[11px] font-bold text-white">{post.caption}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CONTACT, STORE HOURS, MAPS & FEEDBACK */}
      <section id="contact" className="max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Store Location + Hours + Google Maps */}
          <div className="lg:col-span-6 glass-panel rounded-[2.25rem] p-6 sm:p-8 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-emerald-700">
                Visit Our Flagship Bar
              </span>
              <h2 className="font-display text-3xl font-black text-emerald-950">
                Store Location & Support
              </h2>

              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <div className="glass-card rounded-2xl p-4 space-y-1">
                  <div className="flex items-center gap-1.5 font-extrabold text-emerald-950 text-sm">
                    <MapPin className="w-4 h-4 text-orange-500" /> Address
                  </div>
                  <p className="text-emerald-900/75 leading-relaxed">
                    #42, 100 Feet Road, Indiranagar, Bengaluru, Karnataka 560038
                  </p>
                </div>

                <div className="glass-card rounded-2xl p-4 space-y-1">
                  <div className="flex items-center gap-1.5 font-extrabold text-emerald-950 text-sm">
                    <Clock className="w-4 h-4 text-lime-600" /> Opening Hours
                  </div>
                  <p className="text-emerald-900/75 leading-relaxed">
                    Mon – Sun: 8:00 AM – 11:00 PM
                    <br />
                    Express Delivery All Day
                  </p>
                </div>

                <div className="glass-card rounded-2xl p-4 space-y-1">
                  <div className="flex items-center gap-1.5 font-extrabold text-emerald-950 text-sm">
                    <Phone className="w-4 h-4 text-emerald-600" /> Call / WhatsApp
                  </div>
                  <p className="text-emerald-900/75 font-semibold">+91 98765 43210</p>
                </div>

                <div className="glass-card rounded-2xl p-4 space-y-1">
                  <div className="flex items-center gap-1.5 font-extrabold text-emerald-950 text-sm">
                    <Mail className="w-4 h-4 text-rose-500" /> Email
                  </div>
                  <p className="text-emerald-900/75 font-semibold">hello@juiceee.in</p>
                </div>
              </div>
            </div>

            {/* Embedded Google Map */}
            <div className="space-y-2.5">
              <div className="rounded-3xl overflow-hidden border border-white/80 shadow h-52 bg-emerald-100/50">
                <iframe
                  title="JUICEEE Flagship Bar Map"
                  src="https://www.google.com/maps?q=100%20Feet%20Road%20Indiranagar%20Bengaluru&output=embed"
                  className="w-full h-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
              <div className="flex flex-wrap gap-3">
                <a
                  href="https://maps.google.com/?q=100+Feet+Road+Indiranagar+Bengaluru"
                  target="_blank"
                  rel="noreferrer"
                  className="glass-pill px-4 py-2.5 rounded-2xl text-xs font-extrabold text-emerald-950 inline-flex items-center gap-1.5 hover:bg-white"
                >
                  <MapPin className="w-3.5 h-3.5 text-orange-500" /> Open in Google Maps
                </a>
                <a
                  href="https://wa.me/919876543210?text=Hi%20JUICEEE!%20I%20would%20like%20help%20with%20an%20order."
                  target="_blank"
                  rel="noreferrer"
                  className="btn-liquid-primary px-4 py-2.5 rounded-2xl text-xs font-extrabold inline-flex items-center gap-1.5"
                >
                  <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Support
                </a>
              </div>
            </div>
          </div>

          {/* Contact & Feedback Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-6 glass-panel rounded-[2.25rem] p-6 sm:p-8 space-y-4"
          >
            <div>
              <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-orange-600">
                We Love Hearing From You
              </span>
              <h3 className="font-display text-2xl sm:text-3xl font-black text-emerald-950 mt-1">
                Contact & Feedback
              </h3>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-emerald-900 block mb-1">Your Name *</label>
                <input
                  required
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Enter your name"
                  className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-emerald-900 block mb-1">Mobile / Phone</label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-emerald-900 block mb-1">Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@example.com"
                  className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-emerald-900 block mb-1">Topic</label>
                <select
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm font-semibold"
                >
                  <option value="Feedback">Juice Feedback</option>
                  <option value="Bulk / Party Order">Bulk / Party Order</option>
                  <option value="Order Support">Order Support</option>
                  <option value="Franchise Inquiry">Franchise Inquiry</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-emerald-900 block mb-1.5">Your Experience Rating</label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((r) => (
                  <button
                    type="button"
                    key={r}
                    onClick={() => setForm({ ...form, rating: r })}
                    className="p-1.5 rounded-xl glass-pill cursor-pointer"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        r <= form.rating ? 'fill-amber-400 text-amber-400' : 'text-emerald-900/25'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-emerald-900 block mb-1">Message *</label>
              <textarea
                required
                rows={4}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="Tell us about your favorite juice, party catering request, or suggestion..."
                className="w-full glass-input rounded-2xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <button
              disabled={sending}
              type="submit"
              className="w-full btn-liquid-primary py-3.5 rounded-2xl font-display font-extrabold text-base inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              {sending ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
