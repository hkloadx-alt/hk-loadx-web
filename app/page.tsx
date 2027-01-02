import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Transport & Logistics Network Across India",
  description:
    "Arrange goods transportation across India with HK LOADX. Submit Shipper load requests and coordinate suitable transport partners and drivers through one logistics network.",
  alternates: {
    canonical: "https://www.hkloadx.com/",
  },
};

export const instant = false;import Image from "next/image";import EnquiryForm from "./EnquiryForm";import { createClient } from "../lib/supabase/server";
import IndiaNetworkVisual from "./IndiaNetworkVisual";
import ConnectLoadWhatsApp from "./ConnectLoadWhatsApp";
import { connection } from "next/server";

const trustItems = [
  { icon: "◆", title: "Shipper-led orders", detail: "Load requests coordinated by HK LOADX" },
  { icon: "✓", title: "Verified network", detail: "Driver and vehicle verification workflow" },
  { icon: "◎", title: "Trip visibility", detail: "Authorized updates for active shipments" },
  { icon: "₹", title: "Clear settlements", detail: "Rates, invoices and payment records" },
];

const features = [
  { icon: "✦", title: "Fast & Reliable", detail: "A coordinated process from load request to delivery" },
  { icon: "♛", title: "Trusted Network", detail: "Registered drivers, vehicles and transport partners" },
  { icon: "◎", title: "Trip Visibility", detail: "Authorized trip progress updates for active orders" },
  { icon: "₹", title: "Transparent Pricing", detail: "Admin-managed offers, rates and settlements" },
];

const services = [
  {
    number: "01",
    icon: "▣",
    title: "Shipper Load Booking",
    detail: "Shippers share pickup, delivery, cargo and vehicle requirements with HK LOADX for coordinated fulfilment.",
  },
  {
    number: "02",
    icon: "🚚",
    title: "Driver & Transporter Network",
    detail: "A managed network for registered drivers, vehicle owners and transporter partners.",
  },
  {
    number: "03",
    icon: "◎",
    title: "Shipment Visibility",
    detail: "Trip progress and authorized location visibility for the Shipper’s own active order.",
  },
  {
    number: "04",
    icon: "₹",
    title: "Rates, Invoices & Settlements",
    detail: "Admin-coordinated rate offers, customer billing and transporter or driver settlement records.",
  },
];

const workflow = [
  { n: "01", title: "Post a load", detail: "A Shipper submits the pickup, destination and vehicle requirement." },
  { n: "02", title: "HK LOADX coordinates", detail: "Admin reviews the request and selects a suitable transport partner." },
  { n: "03", title: "Trip is completed", detail: "The assigned driver handles pickup, movement and delivery updates." },
  { n: "04", title: "Close & settle", detail: "Delivery, invoice and settlement records are managed in the workflow." },
];

export default async function Home() {
  await connection();
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let isAdmin = false;

  if (user) {
    const { data } = await supabase.rpc("is_hkloadx_admin");
    isAdmin = data === true;
  }
  return (
    <main className="loadx-home">
      <style>{`
        :root {
          --lx-navy: #06152a;
          --lx-navy-deep: #030d1b;
          --lx-navy-soft: #0d2643;
          --lx-gold: #efbd4f;
          --lx-gold-light: #ffe39a;
          --lx-ink: #f7f8fb;
          --lx-muted: #c4cedb;
          --lx-line: rgba(239,189,79,.27);
        }
        * { box-sizing: border-box; }
        html { scroll-behavior: smooth; }
        body { margin: 0; background: var(--lx-navy-deep); color: var(--lx-ink); }
        a { color: inherit; text-decoration: none; }
        button { font: inherit; }
        .loadx-home { min-height: 100vh; overflow: hidden; background: var(--lx-navy); color: var(--lx-ink); font-family: Arial, Helvetica, sans-serif; }
        .lx-shell { width: min(1500px, calc(100% - 64px)); margin: 0 auto; }

        /* Top contact strip */
        .lx-contactbar { min-height: 35px; display:flex; align-items:center; justify-content:flex-end; gap:28px; padding:6px 0; color:#e1e7ef; background:#030c19; border-bottom:1px solid rgba(255,255,255,.09); font-size:12px; letter-spacing:.15px; }
        .lx-contactbar span { display:inline-flex; align-items:center; gap:8px; }
        .lx-contactbar b { color:var(--lx-gold); font-size:14px; }
        .lx-contactbar .lx-top-note { color:#c1ccda; }

        /* Main navigation */
        @keyframes lxHeaderReveal { from { opacity:0; transform:translateY(-16px); } to { opacity:1; transform:translateY(0); } }
        .lx-header { animation:lxHeaderReveal .85s ease-out both; position:sticky; top:0; z-index:50; background:rgba(4,15,29,.96); border-bottom:1px solid var(--lx-line); box-shadow:0 12px 35px rgba(0,0,0,.2); backdrop-filter:blur(18px); }
        .lx-nav { min-height:118px; display:grid; grid-template-columns:minmax(350px,1fr) minmax(0,2fr) auto; align-items:center; gap:clamp(10px,1.2vw,18px); }
        .lx-brand { display:flex; align-items:center; gap:13px; width:100%; min-width:0; height:auto; overflow:visible; border-radius:0; filter:none; }
        .lx-brand-emblem { position:relative; display:block; flex:0 0 150px; width:150px; height:124px; overflow:visible; border:0; border-radius:0; background:transparent; box-shadow:none; animation:none !important; transition:none !important; }
        .lx-brand-emblem img { object-fit:contain; object-position:center; padding:6px; box-sizing:border-box; }
        @keyframes lxLogoReveal {
          from { opacity:0; transform:translateY(9px) scale(.96); filter:brightness(.85); }
          to { opacity:1; transform:translateY(0) scale(1); filter:brightness(1); }
        }
        @keyframes lxLogoShine {
          0%,65% { left:-120%; opacity:0; }
          72% { opacity:1; }
          100% { left:140%; opacity:0; }
        }
        .lx-brand-emblem,
        .lx-footer-logo-tile {
          position:relative;
          isolation:isolate;
          animation:lxLogoReveal 1s cubic-bezier(.2,.75,.25,1) both;
          box-shadow:none;
          transition:transform .45s ease,box-shadow .45s ease,border-color .45s ease;
        }
        .lx-brand-emblem::after,
        .lx-footer-logo-tile::after {
          content:"";
          position:absolute;
          z-index:3;
          top:-30%;
          left:-120%;
          width:48%;
          height:160%;
          pointer-events:none;
          transform:skewX(-22deg);
          display:none;
          animation:lxLogoShine 6s ease-in-out 1.2s infinite;
        }
        .lx-brand-emblem img,
        .lx-footer-logo-tile img {
          transition:transform .5s ease,filter .5s ease;
        }
        @media (hover:hover) {
          .lx-brand-emblem:hover,
          .lx-footer-logo-tile:hover {
            transform:translateY(-3px) perspective(500px) rotateX(3deg);
            border-color:transparent;
            box-shadow:none;
          }
          .lx-brand-emblem:hover img {
            transform:none;
            filter:none;
          }
          .lx-footer-logo-tile:hover img {
            transform:scale(1.045);
            filter:drop-shadow(0 2px 5px rgba(180,125,25,.25));
          }
        }
        @media (prefers-reduced-motion:reduce) {
          .lx-brand-emblem,
          .lx-footer-logo-tile,
          .lx-brand-emblem::after,
          .lx-footer-logo-tile::after {
            animation:none !important;
            transition:none !important;
          }
        }
        .lx-brand-copy { display:flex; min-width:0; flex-direction:column; justify-content:center; gap:7px; font-family:var(--font-geist-sans),sans-serif; }
        .lx-brand-name { display:flex; align-items:baseline; gap:7px; white-space:nowrap; font-size:29px; line-height:1; font-weight:950; letter-spacing:.45px; }
        .lx-brand-hk { color:#f5f7fb; text-shadow:0 2px 12px rgba(255,255,255,.13); }
        .lx-brand-loadx { color:#f1bf4e; background:linear-gradient(100deg,#fff0b5 0%,#e3aa31 42%,#ffe19a 72%,#c98d23 100%); -webkit-background-clip:text; background-clip:text; -webkit-text-fill-color:transparent; filter:drop-shadow(0 2px 7px rgba(239,189,79,.24)); }
        .lx-brand-subtitle { color:#f2c96c; font-size:clamp(12px,1vw,14px); line-height:1.3; font-weight:850; letter-spacing:1.1px; white-space:nowrap; text-shadow:0 2px 12px rgba(239,189,79,.16); }
        .lx-brand-tagline { color:#e7edf5; font-size:12px; line-height:1.4; font-weight:600; letter-spacing:.25px; white-space:nowrap; }
        .lx-navlinks { display:flex; align-items:center; justify-content:center; gap:clamp(18px,1.5vw,26px); white-space:nowrap; min-width:0; }
.lx-navlinks a { position:relative; color:#edf1f6; font-size:clamp(12px,.9vw,14px); font-weight:750; letter-spacing:.1px; transition:color .25s ease, transform .25s ease, text-shadow .25s ease; }
        .lx-navlinks a::after { content:""; position:absolute; left:0; bottom:-9px; width:0; height:2px; background:var(--lx-gold); transition:width .25s ease; }
        .lx-navlinks a:hover { color:var(--lx-gold-light); transform:translateY(-2px); text-shadow:0 0 12px rgba(239,189,79,.55); }
        .lx-navlinks a:hover::after { width:100%; }
        .lx-navactions { display:flex; align-items:center; gap:7px; }
        .lx-btn { min-height:47px; display:inline-flex; align-items:center; justify-content:center; gap:9px; padding:0 12px; border-radius:999px; font-size:12px; font-weight:850; white-space:nowrap; border:1px solid transparent; transition:transform .25s ease, box-shadow .25s ease, background .25s ease; }
        .lx-btn:hover { transform:translateY(-3px); box-shadow:0 12px 28px rgba(239,189,79,.2); }
        .lx-btn-gold { color:#131c29; background:linear-gradient(110deg,#dfa92f,#ffe38f 58%,#e6b447); }
        .lx-btn-outline { color:#fff; background:rgba(255,255,255,.025); border-color:var(--lx-gold); }
        .lx-btn-whatsapp { color:#fff; background:linear-gradient(110deg,#087c48,#16a765); border-color:rgba(255,255,255,.18); cursor:pointer; }
        .lx-btn-outline:hover { background:rgba(239,189,79,.1); }
        .lx-mobile-nav { display:none; position:relative; }
        .lx-mobile-nav summary { list-style:none; cursor:pointer; color:var(--lx-gold-light); border:1px solid var(--lx-gold); border-radius:999px; padding:12px 16px; font-weight:800; }
        .lx-mobile-nav summary::-webkit-details-marker { display:none; }
        .lx-mobile-nav nav { position:absolute; right:0; top:52px; width:230px; padding:9px; border:1px solid var(--lx-line); border-radius:14px; background:#07182c; box-shadow:0 20px 45px rgba(0,0,0,.5); display:grid; }
        .lx-mobile-nav nav a { padding:13px 12px; border-radius:8px; font-size:15px; color:white; }
        .lx-mobile-nav nav a:hover { background:#143451; color:var(--lx-gold-light); }

        /* Hero banner */
        .lx-hero { position:relative; isolation:isolate; min-height:515px; display:flex; align-items:center; background:linear-gradient(100deg,#06152a 0%,rgba(6,21,42,.97) 25%,rgba(6,21,42,.65) 48%,rgba(6,21,42,.04) 100%); }
        .lx-hero-art { position:absolute; inset:0; z-index:-2; overflow:hidden; }
        .lx-hero-art img { object-fit:cover; object-position:30% center; filter:saturate(1.30) brightness(1.16) contrast(1.07); }
        @keyframes lxCinematicZoom {
          0%,100% { transform:scale(1); }
          50% { transform:scale(1.035); }
        }
        @keyframes lxHeroReveal {
          from { opacity:0; transform:translateY(22px); }
          to { opacity:1; transform:translateY(0); }
        }
        .lx-hero-art img {
          animation:lxCinematicZoom 7s ease-in-out infinite;
          will-change:transform;
        }
        .lx-hero-title { animation:lxHeroReveal 1s ease-out both; }
        .lx-hero-subtitle { animation:lxHeroReveal 1s ease-out .18s both; }
        .lx-hero-copy { animation:lxHeroReveal 1s ease-out .32s both; }
        .lx-hero-actions { animation:lxHeroReveal 1s ease-out .48s both; }
        @media(prefers-reduced-motion:reduce) {
          .lx-hero-art img,.lx-hero-title,.lx-hero-subtitle,.lx-hero-copy,.lx-hero-actions {
            animation:none !important;
          }
        }
        /* Animated warm glow over the India network area, inspired by the original logo */
        .lx-hero-art::after { content:""; position:absolute; inset:0; pointer-events:none; background:radial-gradient(ellipse 25% 62% at 29% 49%,rgba(255,192,70,.30) 0%,rgba(255,177,47,.15) 34%,rgba(255,177,47,.045) 58%,transparent 78%); mix-blend-mode:screen; opacity:.82; animation:lxNetworkPulse 4.6s ease-in-out infinite; }
        .lx-hero::before { content:""; position:absolute; inset:0; z-index:-1; background:linear-gradient(90deg,rgba(4,16,32,.94) 0%,rgba(4,16,32,.82) 18%,rgba(4,16,32,.46) 35%,rgba(4,16,32,.16) 54%,rgba(4,16,32,.035) 76%,transparent 100%),linear-gradient(0deg,rgba(4,16,32,.14),transparent 45%); }
        .lx-hero::after { content:""; position:absolute; left:0; right:0; bottom:0; height:2px; background:linear-gradient(90deg,transparent,var(--lx-gold),transparent); opacity:.8; }
        .lx-hero-inner { width:min(1500px,calc(100% - 64px)); margin:0 auto; padding:65px 0 72px; position:relative; z-index:2; }
        @media(min-width:921px) and (max-width:1400px) {
          .lx-hero-inner { transform:translateX(0); }
        }
        @media(min-width:1401px) {
          .lx-hero-inner { transform:translateX(-90px); }
        }
        .lx-kicker { display:inline-flex; align-items:center; gap:10px; padding:10px 15px; border:1px solid rgba(239,189,79,.54); border-radius:999px; background:rgba(239,189,79,.10); color:#ffe09a; font-size:12px; font-weight:900; letter-spacing:1.8px; }
        .lx-kicker i { width:8px; height:8px; border-radius:50%; background:#ffcf66; box-shadow:0 0 14px #ffbd45; animation:lxPulse 1.8s infinite; }
        .lx-hero-title { max-width:720px; margin:25px 0 0; font-size:clamp(48px,5.8vw,82px); line-height:.98; letter-spacing:-2.8px; font-weight:950; text-shadow:0 5px 30px rgba(0,0,0,.35); }
        .lx-hero-title .gold { display:inline-block; color:#F8C000; background:linear-gradient(90deg,#F8A000 0%,#F8C000 25%,#FFD84A 45%,#F8A800 70%,#F86000 100%); -webkit-background-clip:text; background-clip:text; -webkit-text-fill-color:transparent; }.lx-hk-mark {
  display:inline-block;
  position:relative;
  color:#fff;
  font-weight:1000;
  letter-spacing:-3px;
  background:linear-gradient(
    180deg,
    #ffffff 0%,
    #edf5ff 25%,
    #ffffff 48%,
    #b8c9dc 72%,
    #ffffff 100%
  );
  -webkit-background-clip:text;
  background-clip:text;
  -webkit-text-fill-color:transparent;
  filter:drop-shadow(0 3px 3px rgba(255,255,255,.35))
         drop-shadow(0 0 20px rgba(255,255,255,.3));
  animation:lxHKGlow 4s ease-in-out infinite;
}

@keyframes lxHKGlow {
  0%,100% {
    filter:drop-shadow(0 3px 3px rgba(255,255,255,.3))
           drop-shadow(0 0 12px rgba(255,255,255,.2));
  }
  50% {
    filter:drop-shadow(0 3px 5px rgba(255,255,255,.6))
           drop-shadow(0 0 28px rgba(255,255,255,.5));
  }
}
        .lx-hero-subtitle { margin:10px 0 0; color:#fff; font-size:clamp(23px,2.5vw,34px); font-weight:800; letter-spacing:-.5px; }
        .lx-hero-copy { max-width:620px; margin:19px 0 0; color:#e1e7f0; font-size:18px; line-height:1.7; text-shadow:0 2px 12px rgba(0,0,0,.45); }
        .lx-hero-actions { display:flex; flex-wrap:wrap; gap:14px; margin-top:29px; }
        .lx-hero-actions .lx-btn { min-height:54px; padding:0 27px; font-size:15px; }
        .lx-hero-actions .lx-btn-gold { box-shadow:0 8px 30px rgba(238,181,65,.24); }
        .lx-hero-actions .lx-btn {
          position:relative;
          overflow:hidden;
          transition:transform .35s cubic-bezier(.2,.8,.2,1),box-shadow .35s ease,filter .35s ease;
        }
        .lx-hero-actions .lx-btn:hover {
          transform:translateY(-5px) scale(1.025);
          box-shadow:0 16px 38px rgba(239,189,79,.34),0 0 18px rgba(255,216,132,.16);
          filter:brightness(1.08);
        }
        .lx-hero-actions .lx-btn:active {
          transform:translateY(-1px) scale(.99);
        }
        @media(prefers-reduced-motion:reduce) {
          .lx-hero-actions .lx-btn { transition:none !important; }
          .lx-hero-actions .lx-btn:hover,.lx-hero-actions .lx-btn:active { transform:none !important; }
        }
        .lx-light-sweep { position:absolute; left:-20%; bottom:13%; width:80%; height:2px; pointer-events:none; background:linear-gradient(90deg,transparent,rgba(255,216,132,.8),transparent); filter:blur(.5px); animation:lxSweep 5s ease-in-out infinite; }
        .lx-sparkles { position:absolute; inset:0; z-index:1; overflow:hidden; pointer-events:none; }
        .lx-sparkles i {
  position:absolute;
  width:4px;
  height:4px;
  border-radius:50%;
  background:#fff0bd;
  box-shadow:
    0 0 8px 2px rgba(255,226,142,.75),
    0 0 22px 5px rgba(239,189,79,.35);
  animation:lxSparkle 9s ease-in-out infinite;
  will-change:transform,opacity;
}
        .lx-sparkles i:nth-child(1){left:8%;top:76%;animation-delay:-1s}.lx-sparkles i:nth-child(2){left:18%;top:34%;animation-delay:-4s}.lx-sparkles i:nth-child(3){left:35%;top:84%;animation-delay:-2s}.lx-sparkles i:nth-child(4){left:48%;top:16%;animation-delay:-6s}.lx-sparkles i:nth-child(5){left:67%;top:79%;animation-delay:-3s}.lx-sparkles i:nth-child(6){left:82%;top:24%;animation-delay:-5s}.lx-sparkles i:nth-child(7){left:94%;top:66%;animation-delay:-7s}.lx-sparkles i:nth-child(8){left:57%;top:55%;animation-delay:-8s}

        /* Trust strip */
        .lx-trustbar { position:relative; z-index:3; background:linear-gradient(90deg,#06172c,#0b2340,#06172c); border-top:1px solid rgba(239,189,79,.32); border-bottom:1px solid rgba(239,189,79,.32); }
        .lx-trust-grid { display:grid; grid-template-columns:repeat(4,1fr); }
        .lx-trust-item { min-height:88px; display:flex; align-items:center; justify-content:center; gap:14px; padding:15px 17px; border-right:1px solid rgba(239,189,79,.42); }
        .lx-trust-item:last-child { border-right:0; }
        .lx-trust-icon { color:var(--lx-gold); font-size:31px; font-weight:900; line-height:1; text-shadow:0 0 18px rgba(239,189,79,.22); }
        .lx-trust-item strong { display:block; color:#fff; font-size:16px; line-height:1.2; margin-bottom:5px; }
        .lx-trust-item small { display:block; color:#c5d0de; font-size:12px; line-height:1.4; }
        @keyframes lxTrustReveal {
          from { opacity:0; transform:translateY(16px); }
          to { opacity:1; transform:translateY(0); }
        }
        .lx-trust-item {
          animation:lxTrustReveal .8s ease-out both;
          transition:transform .35s ease,background .35s ease,box-shadow .35s ease;
        }
        .lx-trust-item:nth-child(2) { animation-delay:.12s; }
        .lx-trust-item:nth-child(3) { animation-delay:.24s; }
        .lx-trust-item:nth-child(4) { animation-delay:.36s; }
        .lx-trust-item:hover {
          transform:translateY(-4px);
          background:rgba(239,189,79,.07);
          box-shadow:inset 0 0 22px rgba(239,189,79,.06);
        }
        .lx-trust-icon {
          transition:transform .35s ease,text-shadow .35s ease;
        }
        .lx-trust-item:hover .lx-trust-icon {
          transform:scale(1.14);
          text-shadow:0 0 22px rgba(239,189,79,.55);
        }
        @media(prefers-reduced-motion:reduce) {
          .lx-trust-item { animation:none !important; transition:none !important; }
          .lx-trust-item:hover { transform:none !important; }
          .lx-trust-item:hover .lx-trust-icon { transform:none !important; }
        }

        /* First-row feature cards */
        .lx-feature-section { padding:27px 0 76px; background:linear-gradient(180deg,#06172b,#081a2e); }
        .lx-feature-row { display:grid; grid-template-columns:repeat(4,1fr) 1.45fr; gap:16px; align-items:stretch; }
        .lx-feature-card { min-height:142px; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; padding:19px 14px; border:1px solid rgba(177,198,221,.25); border-radius:16px; background:linear-gradient(145deg,rgba(19,46,75,.88),rgba(5,19,35,.94)); box-shadow:inset 0 1px 0 rgba(255,255,255,.04),0 12px 26px rgba(0,0,0,.15); transition:transform .3s ease,border-color .3s ease,box-shadow .3s ease; }
        .lx-feature-card:hover { transform:translateY(-7px); border-color:rgba(239,189,79,.75); box-shadow:0 18px 40px rgba(0,0,0,.25),0 0 25px rgba(239,189,79,.10); }
        .lx-feature-card {
          transform-style:preserve-3d;
          will-change:transform;
        }
        .lx-feature-card:hover {
          transform:perspective(900px) translateY(-9px) rotateX(2deg) scale(1.015);
          border-color:rgba(255,218,137,.95);
          box-shadow:0 22px 48px rgba(0,0,0,.32),0 0 30px rgba(239,189,79,.18),inset 0 1px 0 rgba(255,255,255,.09);
        }
        .lx-feature-icon {
          transition:transform .4s ease,text-shadow .4s ease;
        }
        .lx-feature-card:hover .lx-feature-icon {
          transform:translateY(-3px) scale(1.12);
          text-shadow:0 0 25px rgba(239,189,79,.58);
        }
        @media(prefers-reduced-motion:reduce) {
          .lx-feature-card { transition:none !important; }
          .lx-feature-card:hover { transform:none !important; }
          .lx-feature-card:hover .lx-feature-icon { transform:none !important; }
        }
        .lx-feature-icon { color:var(--lx-gold); font-size:33px; line-height:1; margin-bottom:12px; text-shadow:0 0 18px rgba(239,189,79,.23); }
        .lx-feature-card h3 { margin:0 0 7px; font-size:17px; color:#fff; }
        .lx-feature-card p { margin:0; max-width:240px; color:#c5cfdd; font-size:13px; line-height:1.5; }
        .lx-feature-promo { min-height:142px; display:flex; align-items:center; justify-content:space-between; gap:16px; padding:22px 25px; border-radius:17px; color:#101b29; background:linear-gradient(110deg,#e8b543,#ffe28e 65%,#e4af3e); box-shadow:0 13px 34px rgba(220,166,57,.16); transition:transform .3s ease,box-shadow .3s ease; }
        .lx-feature-promo:hover { transform:translateY(-5px); box-shadow:0 19px 43px rgba(220,166,57,.28); }
        .lx-promo-art { flex:0 0 106px; font-size:54px; text-align:center; filter:drop-shadow(0 7px 6px rgba(0,0,0,.2)); }
        .lx-feature-promo strong { display:block; font-size:21px; line-height:1.18; max-width:230px; }
        .lx-feature-promo small { display:block; font-size:12px; font-weight:700; margin-top:8px; opacity:.78; }
        .lx-promo-arrow { flex:0 0 36px; width:36px; height:36px; display:grid; place-items:center; border-radius:50%; color:#fff; background:#111f31; font-size:21px; }

        /* Content sections */
        .lx-section { padding:91px 0; background:#081a2f; }
        .lx-section-alt { background:#0b2340; }
        .lx-section-head { max-width:780px; margin:0 auto 45px; text-align:center; }
        .lx-eyebrow { color:var(--lx-gold); font-size:12px; font-weight:900; letter-spacing:3px; }
        .lx-h2 { margin:15px 0 13px; color:#fff; font-size:clamp(34px,4vw,52px); line-height:1.08; letter-spacing:-1.3px; }
        .lx-section-desc { margin:0; color:#c4cfdd; font-size:17px; line-height:1.75; }
        .lx-services { display:grid; grid-template-columns:repeat(4,1fr); gap:18px; }
        .lx-service-card { position:relative; min-height:255px; padding:27px 23px; overflow:hidden; border:1px solid rgba(239,189,79,.23); border-radius:17px; background:linear-gradient(145deg,#142f4e,#0a1d33); transition:transform .3s ease,border-color .3s ease,box-shadow .3s ease; }
        .lx-service-card::before {
  content:"";
  position:absolute;
  left:-120%;
  top:0;
  width:90%;
  height:3px;
  background:linear-gradient(90deg,transparent,#fff,#ffe7ae,#fff,transparent);
  filter:drop-shadow(0 0 8px #efbd4f);
  transition:left .8s ease;
}
      .lx-service-card:hover {
  transform:translateY(-10px) scale(1.02);
  border-color:rgba(255,215,120,.95);
  box-shadow:0 25px 55px rgba(0,0,0,.4),0 0 25px rgba(239,189,79,.16);
}
        .lx-service-card:hover::before { left:130%; }
        .lx-service-card {
          transform-style:preserve-3d;
          will-change:transform;
        }
        .lx-service-card:nth-child(2) { animation:lxServiceReveal .75s ease-out .12s both; }
        .lx-service-card:nth-child(3) { animation:lxServiceReveal .75s ease-out .24s both; }
        .lx-service-card:nth-child(4) { animation:lxServiceReveal .75s ease-out .36s both; }
        @keyframes lxServiceReveal {
          from { opacity:0; transform:translateY(20px); }
          to { opacity:1; transform:translateY(0); }
        }
        .lx-service-icon {
          transition:transform .4s ease,box-shadow .4s ease,text-shadow .4s ease;
        }
        .lx-service-card:hover .lx-service-icon {
          transform:translateY(-4px) scale(1.1) rotate(-3deg);
          box-shadow:0 0 24px rgba(239,189,79,.2);
          text-shadow:0 0 15px rgba(239,189,79,.55);
        }
        @media(prefers-reduced-motion:reduce) {
          .lx-service-card { animation:none !important; transition:none !important; }
          .lx-service-card:hover .lx-service-icon { transform:none !important; }
        }
        .lx-service-num { color:#d9b766; font-size:12px; font-weight:900; letter-spacing:2px; }
        .lx-service-icon { width:58px; height:58px; display:grid; place-items:center; margin:23px 0 19px; border:1px solid rgba(239,189,79,.38); border-radius:14px; color:var(--lx-gold); background:rgba(239,189,79,.09); font-size:28px; }
        .lx-service-card h3 { margin:0 0 11px; color:#fff; font-size:19px; line-height:1.3; }
        .lx-service-card p { margin:0; color:#c1ccda; font-size:15px; line-height:1.7; }
        .lx-workflow { display:grid; grid-template-columns:repeat(4,1fr); gap:17px; }
        .lx-step { min-height:200px; padding:25px 23px; border:1px solid rgba(239,189,79,.22); border-top:3px solid var(--lx-gold); border-radius:7px 7px 15px 15px; background:#102b48; transition:transform .28s ease,background .28s ease; }
        .lx-step:hover {
  transform:translateY(-8px);
  background:linear-gradient(145deg,#183b5d,#102b48);
  border-color:rgba(255,215,120,.85);
  box-shadow:0 18px 40px rgba(0,0,0,.3),
             0 0 22px rgba(239,189,79,.18);
}
        .lx-step strong {
  display:inline-block;
  color:#ffd778;
  font-size:34px;
  font-weight:900;
  margin-bottom:25px;
  text-shadow:0 0 8px rgba(239,189,79,.55),
              0 0 20px rgba(239,189,79,.3);
  transition:transform .35s ease,text-shadow .35s ease;
}

.lx-step:hover strong {
  transform:scale(1.12);
  text-shadow:0 0 12px #efbd4f,
              0 0 28px rgba(239,189,79,.7);
}
        .lx-step h3 { margin:0 0 10px; color:white; font-size:19px; }
        .lx-step p { margin:0; color:#c2ccda; font-size:15px; line-height:1.65; }
        @keyframes lxWorkflowReveal {
          from { opacity:0; transform:translateY(22px); }
          to { opacity:1; transform:translateY(0); }
        }
        .lx-step {
          animation:lxWorkflowReveal .8s ease-out both;
          transition:transform .35s ease,background .35s ease,border-color .35s ease,box-shadow .35s ease;
        }
        .lx-step:nth-child(2) { animation-delay:.12s; }
        .lx-step:nth-child(3) { animation-delay:.24s; }
        .lx-step:nth-child(4) { animation-delay:.36s; }
        .lx-step strong {
          transition:transform .35s ease,text-shadow .35s ease;
        }
        @media(prefers-reduced-motion:reduce) {
          .lx-step { animation:none !important; transition:none !important; }
          .lx-step strong { transition:none !important; }
        }
        @keyframes lxPortalReveal {
  from { opacity:0; transform:translateY(20px); }
  to { opacity:1; transform:translateY(0); }
}.lx-portal-panel {
  position:relative;
  overflow:hidden;
  padding:59px 30px;
  border:1px solid rgba(255,215,120,.65);
  border-radius:23px;
  text-align:center;
  background:
    radial-gradient(ellipse at 50% 115%,rgba(214,156,49,.32),transparent 58%),
    linear-gradient(120deg,#153452,#091b30);
  box-shadow:0 0 25px rgba(239,189,79,.10);
  transition:transform .35s ease,border-color .4s ease,box-shadow .4s ease; animation:lxPortalReveal .85s ease-out both;
}

.lx-portal-panel:hover { transform:translateY(-6px);
  border-color:#ffd778;
  box-shadow:0 0 35px rgba(239,189,79,.25),
             0 20px 55px rgba(0,0,0,.3);
}.lx-portal-panel::before {
  content:"";
  position:absolute;
  top:-50%;
  left:-75%;
  width:45%;
  height:200%;
  pointer-events:none;
  background:linear-gradient(
    90deg,
    transparent,
    rgba(255,215,120,.18),
    rgba(255,255,255,.35),
    transparent
  );
  transform:rotate(25deg);
  animation:lxPortalSweep 5s ease-in-out infinite;
}

.lx-portal-panel > * {
  position:relative;
  z-index:1;
}

@keyframes lxPortalSweep {
  0%,100% { left:-75%; }
  55% { left:135%; }
}
        .lx-portal-panel h2 { max-width:810px; margin:15px auto; font-size:clamp(33px,4vw,51px); line-height:1.08; }
        .lx-portal-panel p { max-width:720px; margin:0 auto 25px; color:#c7d1df; font-size:16px; line-height:1.75; }
        @keyframes lxContactReveal {
  from { opacity:0; transform:translateY(22px); }
  to { opacity:1; transform:translateY(0); }
}

.lx-contact-panel {
  display:grid;
  animation:lxContactReveal .9s ease-out both;
  grid-template-columns:1fr 1fr;
  gap:30px;
  padding:35px;
  border:1px solid rgba(239,189,79,.35);
  border-radius:22px;
  background:linear-gradient(135deg,#102c49,#07182b);
  box-shadow:0 20px 50px rgba(0,0,0,.25);
}

.lx-contact-info,
.lx-contact-form-area {
  padding:25px;
  animation:lxContactReveal .9s ease-out both;
}
.lx-contact-form-area {
  animation-delay:.18s;
}

.lx-contact-info h3,
.lx-contact-form-area h3 {
  color:#fff;
  font-size:26px;
  margin:0 0 16px;
}

.lx-contact-info p,
.lx-contact-form-area p {
  color:#c1ccda;
  font-size:15px;
  line-height:1.8;
}

.lx-contact-detail {
  display:block;
  margin-top:16px;
  color:#efbd4f;
  font-weight:700;
}
.lx-contact-info a.lx-contact-detail {
  color:#e1e7ef;
  width:fit-content;
}
.lx-contact-info a.lx-contact-detail:hover {
  color:#ffe39a;
}
.lx-contact-info .lx-mail-icon {
  color:#efbd4f;
  margin-right:7px;
}
.lx-contact-info .lx-contact-tagline {
  color:#efbd4f;
}

.lx-contact-placeholder {
  margin-top:22px;
  padding:25px;
  border:1px dashed rgba(239,189,79,.55);
  border-radius:13px;
  color:#ffd778;
  text-align:center;
  background:rgba(239,189,79,.06);
}.lx-enquiry-form {
  display:grid;
  gap:17px;
  margin-top:22px;
}

.lx-enquiry-form label {
  display:grid;
  gap:8px;
  color:#e8edf5;
  font-size:14px;
  font-weight:700;
}

.lx-enquiry-form input,
.lx-enquiry-form select,
.lx-enquiry-form textarea {
  width:100%;
  padding:14px 15px;
  border:1px solid rgba(239,189,79,.3);
  border-radius:10px;
  outline:none;
  background:#091d33;
  color:#fff;
  font:inherit;
}

.lx-enquiry-form input:focus,
.lx-enquiry-form select:focus,
.lx-enquiry-form textarea:focus {
  border-color:#ffd778;
  background:#102b48;
  box-shadow:
    0 0 0 3px rgba(239,189,79,.15),
    0 0 18px rgba(239,189,79,.18);
  transition:all .3s ease;
}

.lx-enquiry-form textarea {
  resize:vertical;
}

.lx-enquiry-form input::placeholder,
.lx-enquiry-form textarea::placeholder {
  color:#8292a8;
}

.lx-enquiry-form small {
  color:#9eacbd;
  line-height:1.6;
}.lx-enquiry-form button {
  width:100%;
  border:1px solid #efbd4f;
  cursor:not-allowed;
  opacity:.85;
  box-shadow:0 5px 20px rgba(239,189,79,.12);
  transition:all .3s ease;
}

.lx-enquiry-form button:hover {
  box-shadow:0 8px 28px rgba(239,189,79,.25);
  transform:translateY(-2px);
}
@keyframes lxFooterReveal {
  from { opacity:0; transform:translateY(18px); }
  to { opacity:1; transform:translateY(0); }
}
        .lx-footer {
  position:relative;
  animation:lxFooterReveal .9s ease-out both;
  overflow:hidden;
  padding:35px 0;
  border-top:1px solid rgba(239,189,79,.45);
  background:linear-gradient(180deg,#07182b,#030d1a);
  box-shadow:0 -10px 35px rgba(239,189,79,.06);
}.lx-footer::before {
  content:"";
  position:absolute;
  top:0;
  left:-100%;
  width:45%;
  height:2px;
  background:linear-gradient(90deg,transparent,#efbd4f,#fff,#efbd4f,transparent);
  box-shadow:0 0 15px rgba(239,189,79,.8);
  animation:lxFooterShine 5s ease-in-out infinite;
}

@keyframes lxFooterShine {
  0%,100% { left:-100%; }
  60% { left:150%; }
}
        .lx-footer-legal {
  display:flex;
  flex-direction:column;
  align-items:flex-start;
  gap:9px;
  min-width:190px;
  font-size:13px;
}
.lx-footer-legal strong {
  color:#fff0bd;
  font-size:16px;
  font-weight:900;
  margin-bottom:3px;
}
.lx-footer-legal a {
  font-size:13px;
  font-weight:650;
}
        .lx-footer-inner { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:24px; color:#c1ccda; font-size:15px; }.lx-footer-inner > div:last-child {
  color:#8999ad;
  font-size:14px;
  letter-spacing:.6px;
  transition:color .3s ease;
}

.lx-footer-inner > div:last-child:hover {
  color:#ffd778;
  text-shadow:0 0 10px rgba(239,189,79,.4);
}
        .lx-footer-logo-tile { width:185px; height:120px; display:flex; align-items:center; justify-content:center; overflow:visible; border:0; border-radius:0; background:transparent; box-shadow:none; }
        .lx-footer-logo-tile img { width:100% !important; height:100% !important; object-fit:contain; padding:7px; box-sizing:border-box; }
        .lx-footer-brand {
  color:#fff;
  font-size:22px;
  font-weight:900;
  letter-spacing:2.5px;
  text-shadow:0 0 10px rgba(255,255,255,.25);
  transition:transform .3s ease,text-shadow .3s ease;
}

.lx-footer-brand:hover {
  transform:translateY(-3px);
  text-shadow:0 0 12px rgba(255,255,255,.6),
              0 0 25px rgba(239,189,79,.4);
}
       .lx-footer-brand span {
  background:linear-gradient(90deg,#fff0bd,#efbd4f,#fff0b8,#d99b27);
  background-size:200% auto;
  -webkit-background-clip:text;
  background-clip:text;
  -webkit-text-fill-color:transparent;
  animation:lxFooterGold 4s linear infinite;
}

@keyframes lxFooterGold {
  to { background-position:200% center; }
}
        .lx-footer p { margin:7px 0 0; }.lx-footer-tagline {
  margin:8px 0 0;
  color:#d9e3ef;
  font-size:14px;
  letter-spacing:1.2px;
  font-weight:600;
  text-shadow:0 0 12px rgba(239,189,79,.2);
  transition:color .3s ease,text-shadow .3s ease;
}

.lx-footer-tagline:hover {
  color:#ffd778;
  text-shadow:0 0 10px rgba(239,189,79,.65),
              0 0 22px rgba(239,189,79,.35);
}
       .lx-footer a {
  color:#efbd4f;
  font-weight:800;
  text-decoration:none;
  transition:color .3s ease,text-shadow .3s ease;
}

.lx-footer a:hover {
  color:#fff0bd;
  text-shadow:0 0 12px rgba(239,189,79,.75);
}
        @keyframes lxPulse {
  0%,100% {
    opacity:1;
    box-shadow:0 0 14px #ffbd45;
  }
  50% {
    opacity:.38;
    box-shadow:0 0 4px #ffbd45;
  }
}

@keyframes lxSparkle {
  0% {
    transform:translateY(35px);
    opacity:0;
  }
  18% { opacity:.8; }
  82% { opacity:.45; }
  100% {
    transform:translateY(-135px);
    opacity:0;
  }
}

@keyframes lxGlow {
  0%,100% {
    opacity:.08;
    transform:scale(1);
  }
  50% {
    opacity:.16;
    transform:scale(1.18);
  }
}

.lx-hk-mark {
  display:inline-block;
  background:linear-gradient(
    110deg,
    #F8C000 0%,
    #F8A800 22%,
    #FFD84A 42%,
    #F8A000 62%,
    #F86000 82%,
    #F8B800 100%
  );
  background-size:250% 100%;
  -webkit-background-clip:text;
  background-clip:text;
  -webkit-text-fill-color:transparent;
  filter:drop-shadow(0 0 12px rgba(255,255,255,.5));
  animation:lxHKMetal 2s ease-in-out infinite;
}

@keyframes lxHKMetal {
  0% { background-position:100% 50%; }
  100% { background-position:0% 50%; }
}

@media (min-width: 1221px) and (max-width: 1400px) {
  .lx-brand-name {
    font-size:25px;
    gap:5px;
  }
  .lx-brand-subtitle {
    font-size:9px;
    letter-spacing:2.5px;
  }
  .lx-brand-tagline {
    font-size:8px;
  }
  .lx-navlinks {
    gap:14px;
  }
  .lx-navlinks a {
    font-size:11px;
  }
  .lx-navactions .lx-btn {
    min-height:42px;
    padding:0 12px;
    font-size:11px;
  }
  .lx-feature-row {
    grid-template-columns:repeat(4,1fr);
  }
  .lx-feature-promo {
    grid-column:1/-1;
    min-height:112px;
  }
}

@keyframes lxSweep {
  0%,100% {
    transform:translateX(-10%);
    opacity:0;
  }
  30%,70% { opacity:.75; }
  55% { transform:translateX(80%); }
}

@keyframes lxNetworkPulse {
  0%,100% {
    opacity:.62;
    transform:scale(1);
  }
  50% {
    opacity:1;
    transform:scale(1.025);
  }
}
        @media(max-width:1220px) {
          .lx-nav { grid-template-columns:minmax(300px,.9fr) minmax(0,1.7fr) auto; gap:8px; }
          .lx-brand { gap:7px; }
          .lx-brand-emblem { flex-basis:88px; width:88px; height:78px; }
          .lx-brand-name { font-size:25px; }
        }
        @media(max-width:1100px) {
          .lx-hero { min-height:680px; align-items:flex-start; }
          .lx-hero-art { inset:0; }
          .lx-hero-art img { object-fit:contain !important; object-position:center 65% !important;
            mix-blend-mode:lighten !important; }
          .lx-hero-inner { padding:55px 0 300px; }
        }
        @media(max-width:920px) {
          .lx-shell,.lx-hero-inner { width:min(100% - 42px,760px); }
          .lx-nav { min-height:94px; grid-template-columns:1fr auto; }
          .lx-brand { max-width:350px; gap:12px; }
          .lx-brand-emblem { flex-basis:78px; width:78px; height:78px; }
          .lx-brand-name { font-size:27px; }
          .lx-brand-subtitle { font-size:10px; }
          .lx-brand-tagline { font-size:9px; }
          .lx-navlinks,.lx-navactions { display:none; }
          .lx-mobile-nav { display:block; }
          .lx-hero { min-height:510px; }
          .lx-hero::before { background:linear-gradient(90deg,rgba(4,16,32,.97),rgba(4,16,32,.81) 54%,rgba(4,16,32,.35)),linear-gradient(0deg,rgba(4,16,32,.22),transparent); }
          .lx-hero-title { font-size:clamp(48px,8vw,72px); }
          .lx-trust-grid { grid-template-columns:repeat(2,1fr); }
          .lx-trust-item:nth-child(2) { border-right:0; }
          .lx-trust-item:nth-child(-n+2) { border-bottom:1px solid rgba(239,189,79,.30); }
          .lx-services,.lx-workflow { grid-template-columns:repeat(2,1fr); }
        }
        @media(max-width:560px) {
          .lx-shell,.lx-hero-inner { width:calc(100% - 30px); }
          .lx-contactbar { justify-content:center; gap:11px; font-size:10px; }
          .lx-contactbar .lx-top-note { display:none; }
          .lx-nav { min-height:79px; }
          .lx-brand { max-width:260px; gap:9px; }
          .lx-brand-emblem { flex-basis:62px; width:62px; height:62px; border-radius:10px; }
          .lx-brand-name { font-size:21px; gap:4px; }
          .lx-brand-subtitle { font-size:8px; letter-spacing:2px; }
          .lx-brand-tagline { font-size:7px; }
          .lx-mobile-nav summary { padding:10px 12px; font-size:12px; }
          .lx-hero { min-height:540px; }
          .lx-hero-art img { object-position:58% center; filter:saturate(1.24) brightness(1.10) contrast(1.06); }
          .lx-hero-art::after { background:radial-gradient(ellipse 46% 44% at 48% 43%,rgba(255,192,70,.22),rgba(255,177,47,.06) 54%,transparent 78%); }
          .lx-hero::before { background:linear-gradient(90deg,rgba(4,16,32,.96),rgba(4,16,32,.78) 68%,rgba(4,16,32,.45)),linear-gradient(0deg,rgba(4,16,32,.5),transparent); }
          .lx-hero-inner { padding:57px 0 59px; }
          .lx-kicker { font-size:10px; letter-spacing:1.2px; }
          .lx-hero-title { font-size:clamp(43px,12vw,59px); letter-spacing:-1.7px; }
          .lx-hero-subtitle { font-size:23px; }
          .lx-hero-copy { font-size:16px; line-height:1.65; }
          .lx-hero-actions { flex-direction:column; align-items:stretch; }
          .lx-hero-actions .lx-btn { width:100%; }
          .lx-trust-grid { grid-template-columns:1fr 1fr; }
          .lx-trust-item { min-height:88px; justify-content:flex-start; gap:9px; padding:12px 8px; }
          .lx-trust-icon { font-size:24px; }
          .lx-trust-item strong { font-size:13px; }
          .lx-trust-item small { font-size:10px; }
          .lx-feature-section { padding:18px 0 60px; }
          .lx-feature-row { grid-template-columns:1fr 1fr; gap:7px; }
          .lx-feature-card { min-height:135px; padding:16px 9px; }
          .lx-feature-card h3 { font-size:14px; }
          .lx-feature-card p { font-size:11px; }
          .lx-feature-promo { grid-column:1/-1; min-height:120px; padding:17px 13px; gap:9px; }
          .lx-promo-art { flex-basis:62px; font-size:40px; }
          .lx-feature-promo strong { font-size:18px; }
          .lx-promo-arrow { flex-basis:31px; width:31px; height:31px; }
          .lx-section { padding:70px 0; }
          .lx-section-head { margin-bottom:32px; }
          .lx-h2 { font-size:34px; }
          .lx-section-desc { font-size:15px; }
          .lx-services,.lx-workflow { grid-template-columns:1fr; }
          .lx-service-card { min-height:0; }
          .lx-step { min-height:0; }
          .lx-portal-panel { padding:45px 19px; }
          .lx-portal-panel h2 { font-size:34px; }
          .lx-portal-panel p { font-size:15px; }
          .lx-contact-section { padding-bottom:62px; }.lx-contact-panel {
  grid-template-columns:1fr;
  gap:10px;
  padding:15px;
}

.lx-contact-info,
.lx-contact-form-area {
  padding:15px;
}

.lx-contact-info h3,
.lx-contact-form-area h3 {
  font-size:23px;
}
          .lx-footer-inner { align-items:flex-start; flex-direction:column; gap:18px; width:100%; }
        }
        /* Mobile and small-screen responsive refinements */
        @media(max-width:560px) {
          .lx-nav { grid-template-columns:minmax(0,1fr) auto; column-gap:8px; }
          .lx-brand { max-width:none; min-width:0; gap:7px; }
          .lx-brand-copy { min-width:0; }
          .lx-brand-subtitle { font-size:clamp(7px,2vw,9px); letter-spacing:.7px; white-space:normal; }
          .lx-brand-tagline { font-size:7px; white-space:normal; }
          .lx-mobile-nav summary { padding:8px 10px; }
          .lx-hero-art img { object-fit:contain !important; object-position:center top !important; }
        }
        @media(max-width:400px) {
          .lx-feature-row { grid-template-columns:1fr; gap:12px; }
          .lx-feature-card { min-height:115px; padding:16px; }
          .lx-feature-promo { grid-column:1; }
        }
        /* Final hero sizing for mobile and phone desktop mode */
        @media(max-width:920px) {
          .lx-hero { min-height:680px; align-items:flex-start; }
          .lx-hero-art img { object-fit:contain !important; object-position:center 65% !important;
            mix-blend-mode:lighten !important; }
          .lx-hero-inner { padding:55px 0 300px; }
        }
        @media(max-width:560px) {
          .lx-hero { min-height:680px; }
          .lx-hero-inner { padding:57px 0 300px; }
        }
        @media(max-width:920px) {
          .lx-hero-art {
            background:#06152a;
          }
          .lx-hero-art img {
            object-fit:contain !important;
            object-position:center 65% !important;
            mix-blend-mode:lighten !important;
          }
        }
        @media(prefers-reduced-motion:reduce) {
          *,*::before,*::after { scroll-behavior:auto !important; animation-duration:.01ms !important; animation-iteration-count:1 !important; transition-duration:.01ms !important; }
        }

        /* Mobile hero: keep the descriptive copy above the truck artwork */
        @media(max-width:920px) {
          .lx-hero-inner { padding-top:30px; }
          .lx-hero-subtitle { margin-top:7px; }
          .lx-hero-copy { margin-top:12px; font-size:15px; line-height:1.48; }
        }
        @media(max-width:560px) {
          .lx-hero-copy { font-size:15px; line-height:1.45; }
        }
/* HK LOADX responsive footer layout */
.lx-footer-inner {
  display:grid;
  grid-template-columns:minmax(180px,1fr) minmax(240px,1.2fr) minmax(190px,1fr);
  align-items:center;
  justify-content:stretch;
  gap:22px 34px;
}

.lx-footer-inner > div:first-child {
  grid-column:1;
  grid-row:1 / span 3;
  justify-self:center;
}

.lx-footer-inner > .lx-footer-legal {
  grid-column:2;
  grid-row:1 / span 3;
  justify-self:start;
}

.lx-footer-inner > div:nth-of-type(3) {
  grid-column:3;
  grid-row:1;
  justify-self:start;
}

.lx-footer-inner > a[href^="mailto:"] {
  grid-column:3;
  grid-row:2;
  justify-self:start;
}

.lx-footer-inner > a[href="/admin"] {
  grid-column:3;
  grid-row:3;
  justify-self:start;
}

.lx-footer-inner > div:last-child {
  grid-column:1 / -1;
  grid-row:4;
  width:100%;
  padding-top:16px;
  border-top:1px solid rgba(239,189,79,.2);
  text-align:center;
}

@media(max-width:760px) {
  .lx-footer {
    padding:28px 0 24px;
  }

  .lx-footer-inner {
    grid-template-columns:minmax(0,1fr);
    justify-items:center;
    align-items:center;
    gap:17px;
    text-align:center;
  }

  .lx-footer-inner > div:first-child,
  .lx-footer-inner > .lx-footer-legal,
  .lx-footer-inner > div:nth-of-type(3),
  .lx-footer-inner > a[href^="mailto:"],
  .lx-footer-inner > a[href="/admin"],
  .lx-footer-inner > div:last-child {
    grid-column:1;
    grid-row:auto;
    justify-self:center;
    width:100%;
  }

  .lx-footer-logo-tile {
    width:170px;
    height:112px;
    margin:0 auto;
  }

  .lx-footer-legal {
    min-width:0;
    align-items:center;
    gap:11px;
  }

  .lx-footer-legal strong {
    font-size:17px;
  }

  .lx-footer-legal a {
    max-width:100%;
    font-size:13px;
    line-height:1.5;
    overflow-wrap:anywhere;
  }

  .lx-footer-inner > div:last-child {
    padding-top:15px;
  }
}
        @keyframes lxMobileHeroMotion {
          0%,100% { transform:scale(1) translateX(-0.3%); }
          50% { transform:scale(1.025) translateX(0.3%); }
        }
        /* MOBILE HEADER VISIBILITY FIX */
        @media(max-width:920px) {
          .lx-header {
            height:auto !important;
            min-height:0 !important;
            overflow:visible !important;
          }
          .lx-nav {
            height:auto !important;
            min-height:94px !important;
            padding:8px 0 !important;
            box-sizing:border-box !important;
            align-items:center !important;
          }
          .lx-brand {
            height:auto !important;
            min-height:78px;
            align-items:center !important;
            overflow:visible !important;
          }
        }
        @media(max-width:560px) {
          .lx-nav {
            min-height:84px !important;
            padding:8px 0 !important;
          }
          .lx-brand {
            min-height:62px;
          }
          .lx-brand-emblem {
            width:62px !important;
            height:62px !important;
          }
        }
        .lx-desktop-process,.lx-desktop-highlights { display:none; }

        @media(min-width:921px) {
          .lx-desktop-process {
            width:min(1180px,calc(100% - 80px));
            margin:26px auto 18px;
            padding:22px 30px;
            display:grid;
            grid-template-columns:repeat(4,minmax(0,1fr));
            gap:18px;
            position:relative;
            overflow:hidden;
            border:1px solid rgba(239,189,79,.28);
            border-radius:18px;
            background:linear-gradient(110deg,rgba(10,31,55,.96),rgba(6,21,42,.94));
            box-shadow:0 12px 35px rgba(0,0,0,.18),inset 0 1px rgba(255,255,255,.04);
          }
          .lx-desktop-process::before {
            content:"";
            position:absolute;
            left:12%; right:12%; top:39px;
            height:1px;
            background:linear-gradient(90deg,transparent,rgba(239,189,79,.55),transparent);
            background-size:200% 100%;
            animation:lxDesktopLine 4s linear infinite;
          }
          .lx-desktop-process-step {
            position:relative;
            z-index:1;
            display:flex;
            align-items:center;
            gap:13px;
            min-width:0;
            color:#fff;
            font-size:14px;
            font-weight:800;
          }
          .lx-desktop-process-icon {
            flex:0 0 36px;
            width:36px; height:36px;
            display:grid; place-items:center;
            border:1px solid rgba(239,189,79,.7);
            border-radius:50%;
            color:#f8c65b;
            background:#0a2039;
            box-shadow:0 0 12px rgba(239,189,79,.16);
            animation:lxDesktopGlow 3s ease-in-out infinite;
          }
          .lx-desktop-process-step:nth-child(2) .lx-desktop-process-icon { animation-delay:.4s; }
          .lx-desktop-process-step:nth-child(3) .lx-desktop-process-icon { animation-delay:.8s; }
          .lx-desktop-process-step:nth-child(4) .lx-desktop-process-icon { animation-delay:1.2s; }
          .lx-desktop-process-icon svg {
            width:17px; height:17px; fill:none; stroke:currentColor;
            stroke-width:1.7; stroke-linecap:round; stroke-linejoin:round;
          }
          .lx-desktop-highlights {
            width:min(1180px,calc(100% - 80px));
            margin:0 auto 30px;
            display:grid;
            grid-template-columns:repeat(3,minmax(0,1fr));
            gap:16px;
          }
          .lx-desktop-highlight {
            min-height:76px;
            padding:14px 20px;
            display:flex;
            align-items:center;
            gap:15px;
            border:1px solid rgba(239,189,79,.22);
            border-radius:14px;
            background:linear-gradient(120deg,rgba(13,39,66,.92),rgba(6,21,42,.9));
            box-shadow:0 8px 24px rgba(0,0,0,.14);
            animation:lxDesktopRise .75s ease-out both;
            transition:border-color .3s ease,transform .3s ease,box-shadow .3s ease;
          }
          .lx-desktop-highlight:nth-child(2) { animation-delay:.14s; }
          .lx-desktop-highlight:nth-child(3) { animation-delay:.28s; }
          .lx-desktop-highlight:hover {
            transform:translateY(-3px);
            border-color:rgba(239,189,79,.55);
            box-shadow:0 12px 28px rgba(0,0,0,.22),0 0 18px rgba(239,189,79,.08);
          }
          .lx-desktop-highlight-icon {
            flex:0 0 38px;
            width:38px; height:38px;
            display:grid; place-items:center;
            border:1px solid rgba(239,189,79,.45);
            border-radius:12px;
            color:#f8c65b;
            font-size:22px;
            text-shadow:0 0 12px rgba(239,189,79,.5);
            animation:lxDesktopGlow 3.2s ease-in-out infinite;
          }
          .lx-desktop-highlight strong { color:#fff; font-size:14px; }
          .lx-desktop-highlight small { display:block; margin-top:3px; color:#c5d0de; font-size:12px; }
          @keyframes lxDesktopGlow {
            0%,100% { box-shadow:0 0 5px rgba(239,189,79,.12); }
            50% { box-shadow:0 0 16px rgba(239,189,79,.42); }
          }
          @keyframes lxDesktopLine {
            from { background-position:100% 0; }
            to { background-position:-100% 0; }
          }
          @keyframes lxDesktopRise {
            from { opacity:0; transform:translateY(10px); }
            to { opacity:1; transform:translateY(0); }
          }
        }
        @media(prefers-reduced-motion:reduce) {
          .lx-desktop-process-icon,.lx-desktop-highlight-icon,
          .lx-desktop-process::before,.lx-desktop-highlight {
            animation:none !important;
          }
        }
        .lx-mobile-highlights { display:none; }

        @keyframes lxMobileHighlightIn {
          from { opacity:0; transform:translateY(10px); }
          to { opacity:1; transform:translateY(0); }
        }

        @media(max-width:920px) {
          .lx-mobile-highlights {
            display:grid;
            grid-template-columns:repeat(3,minmax(0,1fr));
            gap:8px;
            padding:15px 15px 17px;
            background:linear-gradient(110deg,#06152a,#0b2340,#06152a);
            border-top:1px solid rgba(239,189,79,.28);
            border-bottom:1px solid rgba(239,189,79,.28);
          }
          .lx-mobile-highlight {
            min-width:0;
            display:flex;
            flex-direction:column;
            align-items:center;
            justify-content:center;
            gap:4px;
            padding:10px 3px;
            text-align:center;
            border:1px solid rgba(239,189,79,.25);
            border-radius:12px;
            background:linear-gradient(145deg,rgba(19,46,75,.82),rgba(5,19,35,.94));
            animation:lxMobileHighlightIn .7s ease-out both;
          }
          .lx-mobile-highlight:nth-child(2) { animation-delay:.12s; }
          .lx-mobile-highlight:nth-child(3) { animation-delay:.24s; }
          .lx-mobile-highlight-icon {
            color:#f8c65b;
            font-size:23px;
            line-height:1.2;
            text-shadow:0 0 14px rgba(239,189,79,.35);
          }
          .lx-mobile-highlight-icon {
            display:inline-block;
            animation:lxHighlightGlow 3.2s ease-in-out infinite;
          }
          .lx-mobile-highlight:nth-child(2) .lx-mobile-highlight-icon { animation-delay:.45s; }
          .lx-mobile-highlight:nth-child(3) .lx-mobile-highlight-icon { animation-delay:.9s; }
          @keyframes lxHighlightGlow {
            0%,100% { transform:translateY(0); filter:drop-shadow(0 0 2px rgba(239,189,79,.18)); }
            50% { transform:translateY(-3px); filter:drop-shadow(0 0 9px rgba(239,189,79,.65)); }
          }
          .lx-mobile-highlight strong { color:#fff; font-size:11px; line-height:1.25; }
          .lx-mobile-highlight small { color:#c5d0de; font-size:10px; line-height:1.2; }
        }

        @media(prefers-reduced-motion:reduce) {
          .lx-mobile-highlight { animation:none !important; }
          .lx-mobile-highlight-icon,.lx-mobile-process-icon,.lx-mobile-process-step::after { animation:none !important; }
        }
        .lx-mobile-process { display:none; }
        /* HK LOADX MOBILE HERO CLEAN */
        @media(max-width:920px) {
          .lx-hero {
            min-height:560px !important;
            align-items:flex-start !important;
          }
          .lx-hero-art {
            inset:0 !important;
            background:#06152a !important;
          }
          .lx-hero-art::before {
  content:"";
  position:absolute;
  inset:0;
  background:linear-gradient(180deg,#06152a 0%,rgba(6,21,42,.88) 22%,rgba(6,21,42,.42) 36%,transparent 48%);
  z-index:2;
  pointer-events:none;
}
          .lx-hero-art img {
            object-fit:contain !important;
            object-position:center 50% !important;
            animation:lxMobileHeroMotion 6s ease-in-out infinite !important;
            transform-origin:50% 74% !important;
            filter:none !important;
            mix-blend-mode:normal !important;
            -webkit-mask-image:none !important;
            mask-image:none !important;
            z-index:1;
          }
          .lx-hero-art::after { z-index:2; }
          .lx-hero::before {
            background:linear-gradient(180deg,rgba(4,16,32,.12),rgba(4,16,32,.04) 55%,rgba(4,16,32,.25)) !important;
          }
          .lx-hero-inner {
            height:560px;
            box-sizing:border-box;
            padding:24px 0 0 !important;
          }
          .lx-mobile-process {
            position:absolute;
            left:12px;
            right:12px;
            bottom:148px;
            height:52px;
            display:grid;
            grid-template-columns:repeat(4,minmax(0,1fr));
            align-items:start;
            z-index:2;
            padding:5px 3px;
            border:1px solid rgba(230,185,99,.24);
            border-radius:12px;
            background:linear-gradient(105deg,rgba(5,20,38,.76),rgba(15,35,55,.58),rgba(5,20,38,.76));
            box-shadow:0 4px 18px rgba(0,0,0,.18),inset 0 0 14px rgba(235,185,85,.05);
            backdrop-filter:blur(5px);
          }
          .lx-mobile-process-step {
            position:relative;
            display:flex;
            flex-direction:column;
            align-items:center;
            gap:4px;
            min-width:0;
            color:#f7e7c4;
            font-size:9px;
            font-weight:700;
            letter-spacing:.1px;
            text-align:center;
            white-space:nowrap;
          }
          .lx-mobile-process-step:not(:last-child)::after {
            content:"";
            position:absolute;
            top:10px;
            left:65%;
            width:70%;
            height:1px;
            background:linear-gradient(90deg,rgba(235,190,104,.12),#f5c56c,rgba(235,190,104,.12));
            background-size:200% 100%;
            animation:lxProcessLineFlow 2.4s linear infinite;
          }
          .lx-mobile-process-icon {
            display:grid;
            place-items:center;
            width:21px;
            height:21px;
            border:1px solid rgba(245,197,108,.8);
            border-radius:50%;
            color:#ffe0a0;
            background:#102943;
            box-shadow:0 0 9px rgba(245,190,90,.2);
            font-size:10px;
          }
          @keyframes lxProcessIconGlow {
            0%,100% { box-shadow:0 0 5px rgba(245,190,90,.16); transform:translateY(0); }
            50% { box-shadow:0 0 15px rgba(245,190,90,.55); transform:translateY(-2px); }
          }
          @keyframes lxProcessLineFlow {
            from { background-position:100% 0; }
            to { background-position:-100% 0; }
          }
          .lx-mobile-process-icon svg {
            width:13px;
            height:13px;
            fill:none;
            stroke:currentColor;
            stroke-width:1.7;
            stroke-linecap:round;
            stroke-linejoin:round;
          }          .lx-mobile-process-step span:last-child {
            overflow:hidden;
            max-width:100%;
            text-overflow:ellipsis;
          }
          .lx-hero-inner::before {
            content:"";
            position:absolute;
            left:50%;
            bottom:112px;
            width:min(48%,260px);
            height:24px;
            transform:translateX(-50%);
            pointer-events:none;
            z-index:1;
            background:
              radial-gradient(circle at 8% 55%,#ffe2a3 0 2px,transparent 5px),
              radial-gradient(circle at 30% 25%,rgba(255,202,105,.9) 0 1.5px,transparent 4px),
              radial-gradient(circle at 50% 70%,#ffe2a3 0 2px,transparent 5px),
              radial-gradient(circle at 70% 25%,rgba(255,202,105,.9) 0 1.5px,transparent 4px),
              radial-gradient(circle at 92% 55%,#ffe2a3 0 2px,transparent 5px),
              linear-gradient(90deg,transparent,rgba(255,190,75,.45),transparent);
            filter:drop-shadow(0 0 6px rgba(255,184,65,.55));
            opacity:.65;
            animation:lxMobileNetworkPulse 3.2s ease-in-out infinite;
          }
          @keyframes lxMobileNetworkPulse {
            0%,100% { opacity:.35; transform:translateX(-50%) scale(.96); }
            50% { opacity:1; transform:translateX(-50%) scale(1.04); }
          }          .lx-hero-inner::after {
            content:"";
            position:absolute;
            left:50%;
            bottom:82px;
            width:min(64%,360px);
            height:22px;
            transform:translateX(-50%);
            pointer-events:none;
            z-index:1;
            background:
              radial-gradient(circle at 12% 50%,#ffe0a0 0 2px,transparent 7px),
              radial-gradient(circle at 50% 50%,#ffe0a0 0 2px,transparent 7px),
              radial-gradient(circle at 88% 50%,#ffe0a0 0 2px,transparent 7px),
              linear-gradient(90deg,transparent,rgba(255,190,75,.8),transparent);
            filter:drop-shadow(0 0 7px rgba(255,184,65,.65));
            opacity:.8;
            animation:lxMobileRouteGlow 3.8s ease-in-out infinite;
          }
          @keyframes lxMobileRouteGlow {
            0%,100% { opacity:.4; }
            50% { opacity:1; }
          }
          /* Keep mobile CTAs in normal flow, clear of the animated route glow. */
          .lx-mobile-process {
            position:relative;
            left:auto;
            right:auto;
            bottom:auto;
            margin:22px 0 0;
          }
          .lx-hero-inner::before,
          .lx-hero-inner::after {
            display:none;
          }
          .lx-hero-actions {
            position:relative;
            top:auto;
            bottom:auto;
            left:auto;
            right:auto;
            width:100%;
            margin:18px auto 0 !important;
            display:flex;
            flex-direction:column !important;
            flex-wrap:nowrap;
            justify-content:flex-start;
            align-items:stretch;
            z-index:3;
            gap:10px;
            animation:none !important;
          }
          .lx-hero-actions .lx-btn {
            width:100% !important;
            min-height:48px;
            padding:0 16px;
            font-size:13px;
          }
        }
        /* HK LOADX DESKTOP HERO - seamless website blend */
        @media(min-width:1101px) {
          .lx-hero-art {
            background:#06152a;
          }
          .lx-hero-art::before {
            content:"";
            position:absolute;
            inset:0;
            z-index:2;
            pointer-events:none;
            background:
              linear-gradient(180deg,#06152a 0%,rgba(6,21,42,.72) 5%,transparent 19%,transparent 68%,rgba(6,21,42,.38) 82%,rgba(6,21,42,.82) 94%,#06152a 100%),
              linear-gradient(90deg,#06152a 0%,rgba(6,21,42,.58) 5%,transparent 19%,transparent 81%,rgba(6,21,42,.58) 95%,#06152a 100%);
          }
        }

        `}
        </style>

      <header className="lx-header">
        <div className="lx-shell lx-nav">

<a
  className="lx-brand"
  href="#home"
  aria-label="HK LOADX India Transport Logistics home"
  style={{
    display: "flex",
    alignItems: "center",
    gap: "12px",
    textDecoration: "none"
  }}
>
  <span
    className="lx-brand-emblem">
    <Image
      src="/hk-loadx-final-logo.png"
      alt="HK LOADX Logo"
      fill
      priority
      sizes="125px"
      style={{ objectFit: "contain" }}
    />
  </span>

  <span className="lx-brand-copy"><span className="lx-brand-subtitle">TRANSPORT & LOGISTICS INDIA</span><span className="lx-brand-tagline">Connecting India. Delivering Trust.</span></span>
</a>

          <nav className="lx-navlinks" aria-label="Main navigation">
            <a href="#home">Home</a>
            <a href="#about">About</a>
            <a href="#services">Services</a>
            <a href="#companies">For Shippers</a>
            <a href="#drivers">For Drivers</a>
            <a href="#tracking">Track Order</a>
            <a href="#contact">Contact</a>
          </nav>
          <div className="lx-navactions">

           <a className="lx-btn lx-btn-gold" href="/register">Register</a>
          </div>
          <details className="lx-mobile-nav">
            <summary>☰ Menu</summary>
            <nav aria-label="Mobile navigation">
              <a href="#home">Home</a><a href="#about">About</a><a href="#services">Services</a><a href="#companies">For Shippers</a><a href="#drivers">For Drivers</a><a href="#tracking">Track Order</a><a href="#contact">Contact</a><a href="/request-quote">Connect My Load</a><a href="/login">Login</a>
            </nav>
          </details>
        </div>
      </header>

      <section className="lx-hero" id="home">
        <div className="lx-hero-art">
          <Image src="/hk-loadx-hero.webp" alt="Golden HK LOADX freight truck, illuminated India map and global logistics network" fill priority sizes="(max-width: 920px) 165vw, 100vw" />

        </div>
        <div className="lx-sparkles" aria-hidden="true">{Array.from({ length: 8 }).map((_, i) => <i key={i} />)}</div>

        <div className="lx-hero-inner">
          <div className="lx-kicker"><i /> SMART LOGISTICS. SMARTER INDIA.</div>
          <h1 className="lx-hero-title">
  <span className="lx-hk-mark">HK</span>{" "}
  <span className="gold">LOADX</span>
</h1>

          <p className="lx-hero-copy">HK LOADX is a transport and logistics coordination platform connecting businesses with transport partners and registered drivers for reliable goods movement across India.</p>
          <div className="lx-mobile-process" aria-label="HK LOADX load process">
            <div className="lx-mobile-process-step"><span className="lx-mobile-process-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5zM3 7.5l9 4.5 9-4.5M12 12v9M7.5 5.2l9 4.6" /></svg></span><span>Request</span></div>
            <div className="lx-mobile-process-step"><span className="lx-mobile-process-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h14v18H5zM8 7h8M8 11h2m4 0h2M8 15h2m4 0h2M8 18h8" /></svg></span><span>Rate</span></div>
            <div className="lx-mobile-process-step"><span className="lx-mobile-process-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 6h12v11H2zM14 10h4l4 4v3h-8zM6 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm12 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" /></svg></span><span>Vehicle</span></div>
            <div className="lx-mobile-process-step"><span className="lx-mobile-process-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18H6zM9 8h6M9 12h3m-3 4 2 2 4-5" /></svg></span><span>Delivery</span></div>
          </div>
          <div className="lx-hero-actions">
            <a className="lx-btn lx-btn-gold" href="/request-quote">🚚 Connect My Load <span>→</span></a>
            <ConnectLoadWhatsApp />
            <a className="lx-btn lx-btn-outline" href="#services">◎ Explore Services</a>
          </div>
        </div>
      </section>

      <section className="lx-desktop-process" aria-label="HK LOADX load workflow">
        <div className="lx-desktop-process-step"><span className="lx-desktop-process-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5zM3 7.5l9 4.5 9-4.5M12 12v9" /></svg></span><span>Load Request</span></div>
        <div className="lx-desktop-process-step"><span className="lx-desktop-process-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h14v18H5zM8 7h8M8 11h2m4 0h2M8 15h2m4 0h2" /></svg></span><span>Rate Confirmation</span></div>
        <div className="lx-desktop-process-step"><span className="lx-desktop-process-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 6h12v11H2zM14 10h4l4 4v3h-8zM6 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm12 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" /></svg></span><span>Vehicle Assignment</span></div>
        <div className="lx-desktop-process-step"><span className="lx-desktop-process-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18H6zM9 8h6M9 12h3m-3 4 2 2 4-5" /></svg></span><span>Delivery</span></div>
      </section>
      <section className="lx-desktop-highlights" aria-label="HK LOADX network highlights">
        <div className="lx-desktop-highlight"><span className="lx-desktop-highlight-icon">⌖</span><div><strong>Pan-India</strong><small>Network</small></div></div>
        <div className="lx-desktop-highlight"><span className="lx-desktop-highlight-icon">↗</span><div><strong>Transport</strong><small>Coordination</small></div></div>
        <div className="lx-desktop-highlight"><span className="lx-desktop-highlight-icon">✓</span><div><strong>Registered</strong><small>Partners</small></div></div>
      </section>
      <section className="lx-mobile-highlights" aria-label="HK LOADX highlights">
        <div className="lx-mobile-highlight">
          <span className="lx-mobile-highlight-icon">⌖</span>
          <strong>Pan-India</strong>
          <small>Network</small>
        </div>
        <div className="lx-mobile-highlight">
          <span className="lx-mobile-highlight-icon">↗</span>
          <strong>Transport</strong>
          <small>Coordination</small>
        </div>
        <div className="lx-mobile-highlight">
          <span className="lx-mobile-highlight-icon">✓</span>
          <strong>Registered</strong>
          <small>Partners</small>
        </div>
      </section>
      <section className="lx-trustbar" id="about">
        <div className="lx-shell lx-trust-grid">
          {trustItems.map((item) => (
            <div className="lx-trust-item" key={item.title}>
              <span className="lx-trust-icon">{item.icon}</span>
              <div><strong>{item.title}</strong><small>{item.detail}</small></div>
            </div>
          ))}
        </div>
      </section>

      <section className="lx-feature-section" id="tracking">
        <div className="lx-shell lx-feature-row">
          {features.map((feature) => (
            <article className="lx-feature-card" key={feature.title}>
              <div className="lx-feature-icon">{feature.icon}</div>
              <h3>{feature.title}</h3>
              <p>{feature.detail}</p>
            </article>
          ))}
          <a className="lx-feature-promo" href="#portal">
            <span className="lx-promo-art">🚚</span>
            <span><strong>Your Logistics Partner for a Better Tomorrow</strong><small>Move forward with HK LOADX</small></span>
            <span className="lx-promo-arrow">→</span>
          </a>
        </div>
      </section>

      <section className="lx-section" id="services">
        <div className="lx-shell">
          <div className="lx-section-head">
            <div className="lx-eyebrow">THE HK LOADX NETWORK</div>
            <h2 className="lx-h2">One Platform. Every Transport Connection.</h2>
            <p className="lx-section-desc">A coordinated transport ecosystem designed to connect Shipper orders, transport partners and registered drivers through one managed workflow.</p>
          </div>
          <div className="lx-services">
            {services.map((service) => (
              <article className="lx-service-card" key={service.number}>
                <div className="lx-service-num">SERVICE / {service.number}</div>
                <div className="lx-service-icon">{service.icon}</div>
                <h3>{service.title}</h3>
                <p>{service.detail}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <IndiaNetworkVisual />

      <section className="lx-section lx-section-alt" id="companies">
        <div className="lx-shell">
          <div className="lx-section-head">
            <div className="lx-eyebrow">HOW THE NETWORK WORKS</div>
            <h2 className="lx-h2">From Load Request to Delivery.</h2>
            <p className="lx-section-desc">Shipper orders are coordinated by HK LOADX. Driver selection, trip progress and settlement remain within the managed platform workflow.</p>
          </div>
          <div className="lx-workflow">
            {workflow.map((step) => (
              <article className="lx-step" key={step.n}>
                <strong>{step.n}</strong><h3>{step.title}</h3><p>{step.detail}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="lx-section" id="drivers">
        <div className="lx-shell">
          <div className="lx-portal-panel" id="portal">
            <div className="lx-eyebrow">SHIPPERS • DRIVERS • TRANSPORT PARTNERS</div>
            <h2>One Connected Network. Built Around Trust.</h2>
            <p>HK LOADX brings Shipper enquiries, driver registration and transporter coordination together. Secure role-based login, order booking and live tracking will be connected to the shared platform backend as the next implementation stage.</p>
            <a className="lx-btn lx-btn-gold" href="mailto:info@hkloadx.com?subject=HK%20LOADX%20Enquiry">Connect with HK LOADX →</a>
          </div>
        </div>
      </section>


<section className="lx-contact-section" id="contact">
  <div className="lx-shell">
    <div className="lx-section-head">
      <div className="lx-eyebrow">LET&apos;S MOVE FORWARD</div>
      <h2 className="lx-h2">Connect With HK LOADX</h2>
      <p className="lx-section-desc">
        Tell us about your transport requirements. Our team will connect with you.
      </p>
    </div>

    <div className="lx-contact-panel">
      <div className="lx-contact-info">
        <h3>Connecting Loads.<br />Empowering Transport.</h3>
        <p>Reliable logistics coordination for shippers, drivers and transport partners.</p>
        <a className="lx-contact-detail" href="mailto:info@hkloadx.com">
          <span className="lx-mail-icon">✉</span>info@hkloadx.com
        </a>
        <a className="lx-contact-detail" href="mailto:support@hkloadx.com">
          <span className="lx-mail-icon">✉</span>support@hkloadx.com
        </a>
        <div className="lx-contact-detail lx-contact-tagline">
          ✦ Connecting India. Delivering Trust.
        </div>
      </div>


<div className="lx-contact-form-area">
  <h3>Send an Enquiry</h3>
  <p>Share your requirements with HK LOADX.</p>
<EnquiryForm />

</div></div>
</div>
</section>

      <footer className="lx-footer">
        <div className="lx-shell lx-footer-inner">
         <div>
  <div className="lx-footer-logo-tile">
  <Image
    src="/hk-loadx-final-logo.png"
    alt="HK LOADX Logo"
    width={160}
    height={105}
    style={{
      width: "160px",
      height: "105px",
      objectFit: "contain"
    }}
  />
  </div>
</div>
          <div className="lx-footer-legal">
            <strong>Legal &amp; Policies</strong>
            <a href="/terms">Terms &amp; Conditions</a>
            <a href="/privacy">Privacy Policy</a>
            <a href="/payment-policy">Payment Policy</a>
            <a href="/cancellation-refund">Cancellation &amp; Refund Policy</a>
            <a href="/company-agreement">Shipper Service Agreement</a>
            <a href="/transporter-agreement">Driver / Transporter Agreement</a>
            <a href="/service-terms">Additional Service Terms</a>
          </div>
          <div className="lx-footer-legal">
            <strong>Help &amp; Insurance</strong>
            <a href="mailto:support@hkloadx.com?subject=HK%20LOADX%20Support">Help &amp; Support</a>
            <a href="https://www.icicilombard.com/business-insurance/marine-insurance/transit-insurance" target="_blank" rel="noopener noreferrer">Goods Transit Insurance ↗</a>
          </div>
          <div>Transport | Logistics | Network</div>
          <a href="mailto:info@hkloadx.com">info@hkloadx.com</a>{isAdmin && (
  <a
    href="/admin"
    className="lx-footer-tagline hover:text-yellow-400 transition-colors"
  >
    Admin Dashboard →
  </a>
)}

          <div>© HK LOADX. All rights reserved.</div>
        </div>
      </footer>
    </main>
  );
}






















