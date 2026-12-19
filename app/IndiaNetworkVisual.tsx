"use client";

export default function IndiaNetworkVisual() {
  return (
    <section className="lx-india-section">
      <style>{`
        .lx-india-section {
          position:relative;
          isolation:isolate;
          padding:82px 16px;
          overflow:hidden;
          color:#fff;
          background:
            radial-gradient(ellipse at 50% 42%,rgba(26,76,105,.62),transparent 55%),
            radial-gradient(ellipse at 15% 85%,rgba(205,137,35,.10),transparent 35%),
            linear-gradient(145deg,#071b30 0%,#030d1b 58%,#091a2b 100%);
          border-block:1px solid rgba(239,189,79,.38);
        }
        .lx-india-section:before,.lx-india-section:after {
          content:"";
          position:absolute;
          z-index:-1;
          width:420px;height:420px;border-radius:50%;
          border:1px solid rgba(239,189,79,.07);
          box-shadow:0 0 0 35px rgba(239,189,79,.018),0 0 0 75px rgba(239,189,79,.014);
          pointer-events:none;
          animation:lxIndiaOrbit 22s linear infinite;
        }
        .lx-india-section:before{top:-250px;left:-170px}
        .lx-india-section:after{right:-230px;bottom:-280px;animation-direction:reverse}
        .lx-india-inner{position:relative;max-width:1160px;margin:auto;text-align:center}
        .lx-india-eyebrow{color:#f3c65f;font-size:11px;letter-spacing:3.5px;font-weight:900}
        .lx-india-heading{font-size:clamp(30px,4.4vw,52px);line-height:1.12;margin:15px 0;color:#fff;letter-spacing:-1.1px}
        .lx-india-heading span{
          background:linear-gradient(100deg,#fff0b5,#e6ae3b 48%,#ffe7a0 75%,#c98d23);
          -webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;
          filter:drop-shadow(0 3px 14px rgba(239,189,79,.18));
        }
        .lx-india-desc{color:#c4cedb;line-height:1.85;max-width:720px;margin:0 auto 34px;font-size:14px}
        .lx-india-stage{
          position:relative;
          border:1px solid rgba(239,189,79,.38);
          border-radius:25px;
          background:
            radial-gradient(ellipse at 50% 45%,rgba(27,75,105,.46),transparent 65%),
            linear-gradient(145deg,rgba(16,45,73,.94),rgba(4,17,32,.98));
          box-shadow:0 28px 85px rgba(0,0,0,.42),inset 0 1px 0 rgba(255,232,170,.09),0 0 45px rgba(239,189,79,.07);
          overflow:hidden;
        }
        .lx-india-stage:before{
          content:"";position:absolute;inset:0;pointer-events:none;opacity:.20;
          background-image:linear-gradient(rgba(180,210,230,.08) 1px,transparent 1px),linear-gradient(90deg,rgba(180,210,230,.08) 1px,transparent 1px);
          background-size:42px 42px;
          mask-image:linear-gradient(transparent,black 18%,black 82%,transparent);
        }
        .lx-india-stage:after{
          content:"";position:absolute;inset:0;pointer-events:none;
          background:linear-gradient(115deg,transparent 20%,rgba(255,224,150,.045) 48%,transparent 70%);
          transform:translateX(-100%);animation:lxIndiaSweep 9s ease-in-out infinite;
        }
        .lx-india-map{position:relative;z-index:1;display:block;width:min(100%,760px);height:auto;margin:auto;overflow:visible;filter:drop-shadow(0 0 22px rgba(239,189,79,.16));animation:lxIndiaFloat 8s ease-in-out infinite}
        .lx-india-land{fill:url(#lxIndiaFill);stroke:#f7d47b;stroke-width:2.2;stroke-linejoin:round;filter:url(#lxIndiaLandGlow)}
        .lx-india-land-inner{fill:none;stroke:rgba(255,231,170,.32);stroke-width:1;stroke-dasharray:3 7}
        .lx-india-route{fill:none;stroke:#efbd4f;stroke-width:2.5;stroke-linecap:round;stroke-dasharray:3 12;animation:lxIndiaDash 10s linear infinite;filter:url(#lxIndiaGlow)}
        .lx-india-route.blue{stroke:#8edcff;stroke-width:1.8;stroke-dasharray:2 11;animation-duration:15s}
        .lx-india-route.orange{stroke:#f39a45;stroke-width:2;stroke-dasharray:2 10;animation-duration:12s}
        .lx-india-city{fill:#fff1c9;font:700 11px Arial,sans-serif;letter-spacing:.8px;paint-order:stroke;stroke:#07172a;stroke-width:4px;stroke-linejoin:round}
        .lx-india-node{fill:#fff0b5;filter:url(#lxIndiaGlow)}
        .lx-india-pulse{fill:none;stroke:#f4c65f;stroke-width:1.8;transform-box:fill-box;transform-origin:center;animation:lxIndiaPulse 3s ease-out infinite}
        .lx-india-hub{fill:#f3bd4b;stroke:#fff0b5;stroke-width:1.5;filter:url(#lxIndiaGlow)}
        .lx-india-label{position:absolute;z-index:2;top:18px;color:#f1c45d;font-size:9px;letter-spacing:2.1px;font-weight:800}
        .lx-india-label.left{left:20px}.lx-india-label.right{right:20px;color:#b8c8d8}
        .lx-india-scan{stroke:rgba(255,226,155,.16);stroke-width:1;stroke-dasharray:4 12;animation:lxIndiaScan 8s linear infinite}
        .lx-india-legend{position:relative;z-index:2;display:flex;justify-content:center;gap:24px;flex-wrap:wrap;padding:15px 12px 20px;color:#dce5ef;font-size:11px}
        .lx-india-legend i{display:inline-block;width:7px;height:7px;border-radius:50%;background:#efbd4f;box-shadow:0 0 11px #efbd4f;margin-right:8px}
        .lx-india-legend span:nth-child(2) i{background:#8edcff;box-shadow:0 0 11px #8edcff}
        .lx-india-legend span:nth-child(3) i{background:#f39a45;box-shadow:0 0 11px #f39a45}
        .lx-india-note{font-size:10px;color:#91a6bb;margin:15px 0 0}
        .lx-india-truck{filter:url(#lxIndiaGlow)}
        .lx-india-truck-body{fill:#f2bd4d;stroke:#fff0b5;stroke-width:1}
        .lx-india-truck-cab{fill:#f6d889;stroke:#fff0b5;stroke-width:1}
        .lx-india-truck-wheel{fill:#07172a;stroke:#dce5ef;stroke-width:1.2}
        @keyframes lxIndiaDash{to{stroke-dashoffset:-240}}
        @keyframes lxIndiaPulse{0%{transform:scale(.55);opacity:.95}100%{transform:scale(3.7);opacity:0}}
        @keyframes lxIndiaFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}
        @keyframes lxIndiaSweep{0%,58%{transform:translateX(-110%)}85%,100%{transform:translateX(110%)}}
        @keyframes lxIndiaOrbit{to{transform:rotate(360deg)}}
        @keyframes lxIndiaScan{to{stroke-dashoffset:-150}}
        @media(max-width:700px){
          .lx-india-section{padding:60px 11px}
          .lx-india-stage{border-radius:17px}
          .lx-india-map{margin-top:30px;width:100%}
          .lx-india-city{font-size:13px}
          .lx-india-label{font-size:7px;top:12px;letter-spacing:1px}
          .lx-india-label.left{left:10px}.lx-india-label.right{right:10px}
          .lx-india-legend{gap:12px;font-size:9px;padding:12px 8px 16px}
          .lx-india-desc{font-size:13px}
        }
        @media(max-width:390px){
          .lx-india-section{padding:48px 8px}
          .lx-india-heading{font-size:29px}
          .lx-india-city{font-size:12px}
          .lx-india-label.right{display:none}
          .lx-india-legend{gap:9px;font-size:8px}
        }
        @media(prefers-reduced-motion:reduce){
          .lx-india-section:before,.lx-india-section:after,.lx-india-map,.lx-india-route,.lx-india-pulse,.lx-india-scan,.lx-india-stage:after{
            animation:none!important;
          }
        }
      `}</style>

      <div className="lx-india-inner">
        <div className="lx-india-eyebrow">CONNECTED ACROSS INDIA</div>
        <h2 className="lx-india-heading">One Network. <span>Across India.</span></h2>
        <p className="lx-india-desc">
          A coordinated transport network connecting companies, transport partners and registered drivers through HK LOADX.
        </p>

        <div className="lx-india-stage">
          <div className="lx-india-label left">HK LOADX / INDIA NETWORK</div>
          <div className="lx-india-label right">ILLUSTRATIVE ROUTES</div>

          <svg className="lx-india-map" viewBox="0 0 620 540" role="img" aria-label="Illustrative India map with animated transport routes and network hubs">
            <defs>
              <linearGradient id="lxIndiaFill" x1="0" y1="0" x2="1" y2="1">
                <stop stopColor="#ffe5a0" stopOpacity=".30"/>
                <stop offset=".48" stopColor="#c18b32" stopOpacity=".20"/>
                <stop offset="1" stopColor="#176080" stopOpacity=".62"/>
              </linearGradient>
              <radialGradient id="lxIndiaHalo">
                <stop stopColor="#f3bd4b" stopOpacity=".28"/>
                <stop offset="1" stopColor="#f3bd4b" stopOpacity="0"/>
              </radialGradient>
              <filter id="lxIndiaGlow">
                <feGaussianBlur stdDeviation="3.5" result="blur"/>
                <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
              </filter>
              <filter id="lxIndiaLandGlow">
                <feGaussianBlur stdDeviation="5" result="blur"/>
                <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
              </filter>
            </defs>

            <ellipse cx="315" cy="285" rx="245" ry="225" fill="url(#lxIndiaHalo)"/>
            <path className="lx-india-scan" d="M75 270H545 M110 350H510 M145 190H480"/>

            <path className="lx-india-land" d="M250 35 L290 55 315 80 350 95 370 125 405 145 420 180 455 200 450 230 480 255 470 285 490 315 470 340 445 360 430 390 405 415 390 450 365 480 340 510 320 485 300 455 275 430 255 400 235 370 215 340 195 310 175 280 155 250 145 220 165 190 185 165 205 135 215 105 235 75Z"/>
            <path className="lx-india-land-inner" d="M250 55L275 105 250 155 290 205 250 255 290 305 280 365 340 455 M190 180L250 205 315 190 390 205 455 255 M175 280L250 300 315 285 390 310 465 300"/>

            <path className="lx-india-route" d="M250 180 Q320 100 390 175 T450 275 T350 365 T250 180"/>
            <path className="lx-india-route blue" d="M170 285 Q250 250 315 250 T390 175 M250 180 Q180 230 170 285 T280 400 T350 365"/>
            <path className="lx-india-route orange" d="M390 175 Q470 220 450 275 T420 390 T280 400"/>
            <path className="lx-india-route blue" d="M170 285 Q210 355 280 400 Q330 435 420 390"/>

            {[[250,180],[390,175],[450,275],[350,365],[280,400],[170,285],[315,250],[420,390]].map(([x,y],i)=>(
              <g key={i}>
                <circle className="lx-india-pulse" cx={x} cy={y} r="7" style={{animationDelay:`${i*.32}s`}}/>
                <circle className="lx-india-node" cx={x} cy={y} r="4"/>
              </g>
            ))}

            <circle className="lx-india-hub" cx="170" cy="285" r="7"/>
            <circle className="lx-india-pulse" cx="170" cy="285" r="12"/>

            <g className="lx-india-city">
              <text x="215" y="163">DELHI</text>
              <text x="397" y="160">LUCKNOW</text>
              <text x="462" y="274">KOLKATA</text>
              <text x="360" y="354">HYDERABAD</text>
              <text x="218" y="420">BENGALURU</text>
              <text x="88" y="278">MUMBAI</text>
              <text x="270" y="235">BHOPAL</text>
              <text x="430" y="410">CHENNAI</text>
              <text x="105" y="315" fill="#f4c65f">PUNE</text>
            </g>

            <g className="lx-india-truck">
              <g>
                <animateMotion dur="10s" repeatCount="indefinite" rotate="auto" path="M250 180 Q320 100 390 175 T450 275 T350 365 T250 180"/>
                <rect className="lx-india-truck-body" x="-12" y="-7" width="18" height="10" rx="2"/>
                <path className="lx-india-truck-cab" d="M6 -6H12L17 0V3H6Z"/>
                <circle className="lx-india-truck-wheel" cx="-7" cy="4" r="2.5"/>
                <circle className="lx-india-truck-wheel" cx="11" cy="4" r="2.5"/>
              </g>
              <g>
                <animateMotion dur="13s" begin="-5s" repeatCount="indefinite" rotate="auto" path="M170 285 Q250 250 315 250 T390 175"/>
                <rect className="lx-india-truck-body" x="-12" y="-7" width="18" height="10" rx="2"/>
                <path className="lx-india-truck-cab" d="M6 -6H12L17 0V3H6Z"/>
                <circle className="lx-india-truck-wheel" cx="-7" cy="4" r="2.5"/>
                <circle className="lx-india-truck-wheel" cx="11" cy="4" r="2.5"/>
              </g>
              <g>
                <animateMotion dur="15s" begin="-8s" repeatCount="indefinite" rotate="auto" path="M390 175 Q470 220 450 275 T420 390 T280 400"/>
                <rect className="lx-india-truck-body" x="-12" y="-7" width="18" height="10" rx="2"/>
                <path className="lx-india-truck-cab" d="M6 -6H12L17 0V3H6Z"/>
                <circle className="lx-india-truck-wheel" cx="-7" cy="4" r="2.5"/>
                <circle className="lx-india-truck-wheel" cx="11" cy="4" r="2.5"/>
              </g>
            </g>
          </svg>

          <div className="lx-india-legend">
            <span><i/>Network locations</span>
            <span><i/>Animated route trails</span>
            <span><i/>Transport connections</span>
          </div>
        </div>

        <p className="lx-india-note">
          Illustrative network visualization. Routes do not represent live vehicle locations.
        </p>
      </div>
    </section>
  );
}