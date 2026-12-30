/**
 * AuctionHub - Bespoke Editorial Artwork Data URIs
 * Used for secondary auction lots (beyond the 6 studio-generated flagship photographs)
 * so every single auction lot has crisp, domain-authentic artwork with zero broken URLs.
 */

function toDataUri(svg) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

export const ARTWORKS = {
  bronzeSculpture: toDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#271E3E"/>
          <stop offset="100%" stop-color="#13101F"/>
        </linearGradient>
        <linearGradient id="metal" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#E9D5FF"/>
          <stop offset="45%" stop-color="#9B72CF"/>
          <stop offset="100%" stop-color="#3B245B"/>
        </linearGradient>
        <radialGradient id="glow" cx="50%" cy="42%" r="45%">
          <stop offset="0%" stop-color="#7C3AED" stop-opacity="0.38"/>
          <stop offset="100%" stop-color="#7C3AED" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="800" height="600" fill="url(#bg)"/>
      <rect width="800" height="600" fill="url(#glow)"/>
      <rect x="260" y="420" width="280" height="110" rx="4" fill="#1F1A30" stroke="#453A63" stroke-width="1.5"/>
      <ellipse cx="400" cy="420" rx="95" ry="14" fill="#32294D"/>
      <path d="M400 110 C490 110, 520 200, 465 265 C425 312, 460 365, 420 412 L380 412 C340 365, 375 312, 335 265 C280 200, 310 110, 400 110 Z" fill="url(#metal)"/>
      <ellipse cx="400" cy="215" rx="44" ry="62" fill="#1B152C"/>
      <path d="M350 155 C380 128, 430 130, 455 162" fill="none" stroke="#F5EBFF" stroke-opacity="0.5" stroke-width="3" stroke-linecap="round"/>
      <line x1="80" y1="530" x2="720" y2="530" stroke="#4C3F6D" stroke-opacity="0.5"/>
    </svg>
  `),

  audioTurntable: toDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
      <defs>
        <linearGradient id="bg2" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#1E2334"/>
          <stop offset="100%" stop-color="#11141F"/>
        </linearGradient>
        <linearGradient id="plinth" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#374151"/>
          <stop offset="100%" stop-color="#1F2937"/>
        </linearGradient>
      </defs>
      <rect width="800" height="600" fill="url(#bg2)"/>
      <circle cx="400" cy="300" r="240" fill="#7C3AED" fill-opacity="0.09"/>
      <rect x="130" y="130" width="540" height="340" rx="18" fill="url(#plinth)" stroke="#4B5563" stroke-width="2"/>
      <rect x="150" y="150" width="500" height="300" rx="12" fill="#151822"/>
      <circle cx="345" cy="300" r="128" fill="#0B0D12" stroke="#6B7280" stroke-width="3"/>
      <circle cx="345" cy="300" r="106" fill="none" stroke="#2D3342" stroke-width="1.5"/>
      <circle cx="345" cy="300" r="88" fill="none" stroke="#2D3342" stroke-width="1.5"/>
      <circle cx="345" cy="300" r="70" fill="none" stroke="#2D3342" stroke-width="1.5"/>
      <circle cx="345" cy="300" r="44" fill="#7C3AED"/>
      <circle cx="345" cy="300" r="9" fill="#E5E7EB"/>
      <circle cx="565" cy="205" r="32" fill="#2A2F3D" stroke="#6B7280" stroke-width="2"/>
      <line x1="565" y1="205" x2="452" y2="338" stroke="#D1D5DB" stroke-width="8" stroke-linecap="round"/>
      <rect x="424" y="330" width="38" height="16" rx="3" transform="rotate(-48 443 338)" fill="#A78BFA"/>
      <circle cx="565" cy="382" r="24" fill="#1F2937" stroke="#9CA3AF" stroke-width="2"/>
      <line x1="565" y1="382" x2="578" y2="368" stroke="#A78BFA" stroke-width="3" stroke-linecap="round"/>
      <rect x="190" y="395" width="46" height="12" rx="3" fill="#4B5563"/>
    </svg>
  `),

  antiqueGlobe: toDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
      <defs>
        <linearGradient id="bg3" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#2D231B"/>
          <stop offset="100%" stop-color="#17120E"/>
        </linearGradient>
        <radialGradient id="sphere" cx="38%" cy="34%" r="60%">
          <stop offset="0%" stop-color="#E7D8B9"/>
          <stop offset="55%" stop-color="#B89B6A"/>
          <stop offset="100%" stop-color="#5E4627"/>
        </radialGradient>
      </defs>
      <rect width="800" height="600" fill="url(#bg3)"/>
      <circle cx="400" cy="275" r="220" fill="#D97706" fill-opacity="0.1"/>
      <path d="M250 275 A155 155 0 1 0 550 275" fill="none" stroke="#D4AF37" stroke-width="10"/>
      <circle cx="400" cy="260" r="132" fill="url(#sphere)"/>
      <ellipse cx="400" cy="260" rx="132" ry="42" fill="none" stroke="#4D391F" stroke-opacity="0.45" stroke-width="2"/>
      <ellipse cx="400" cy="260" rx="132" ry="88" fill="none" stroke="#4D391F" stroke-opacity="0.35" stroke-width="1.5"/>
      <ellipse cx="400" cy="260" rx="52" ry="132" fill="none" stroke="#4D391F" stroke-opacity="0.4" stroke-width="1.5"/>
      <ellipse cx="400" cy="260" rx="98" ry="132" fill="none" stroke="#4D391F" stroke-opacity="0.35" stroke-width="1.5"/>
      <path d="M350 210 Q385 190 412 225 Q435 245 405 280 Q365 268 350 210 Z" fill="#5A4528" fill-opacity="0.45"/>
      <path d="M430 285 Q470 270 488 308 Q465 340 432 325 Z" fill="#5A4528" fill-opacity="0.42"/>
      <rect x="386" y="425" width="28" height="72" rx="4" fill="#9E7B2F"/>
      <ellipse cx="400" cy="502" rx="108" ry="18" fill="#6F5321" stroke="#D4AF37" stroke-width="2"/>
    </svg>
  `),

  electricBike: toDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
      <defs>
        <linearGradient id="bg4" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#1E1B2E"/>
          <stop offset="100%" stop-color="#0F172A"/>
        </linearGradient>
      </defs>
      <rect width="800" height="600" fill="url(#bg4)"/>
      <circle cx="400" cy="310" r="240" fill="#7C3AED" fill-opacity="0.1"/>
      <line x1="80" y1="446" x2="720" y2="446" stroke="#334155" stroke-width="2"/>
      <circle cx="240" cy="356" r="88" fill="none" stroke="#CBD5E1" stroke-width="14"/>
      <circle cx="240" cy="356" r="70" fill="none" stroke="#475569" stroke-width="3"/>
      <circle cx="560" cy="356" r="88" fill="none" stroke="#CBD5E1" stroke-width="14"/>
      <circle cx="560" cy="356" r="70" fill="none" stroke="#475569" stroke-width="3"/>
      <path d="M240 356 L365 250 L505 268 L412 372 Z" fill="none" stroke="#8B5CF6" stroke-width="16" stroke-linejoin="round"/>
      <path d="M365 250 L392 188 L475 188" fill="none" stroke="#E2E8F0" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M505 268 L560 356" fill="none" stroke="#A78BFA" stroke-width="16" stroke-linecap="round"/>
      <path d="M482 225 L540 218 L518 272" fill="none" stroke="#E2E8F0" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="275" y="232" width="118" height="22" rx="11" fill="#F8FAFC"/>
      <circle cx="412" cy="372" r="24" fill="#1E293B" stroke="#8B5CF6" stroke-width="5"/>
    </svg>
  `),

  sapphireRing: toDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
      <defs>
        <linearGradient id="bg5" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#19162D"/>
          <stop offset="100%" stop-color="#0B0E1A"/>
        </linearGradient>
        <linearGradient id="band" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#9CA3AF"/>
          <stop offset="50%" stop-color="#F9FAFB"/>
          <stop offset="100%" stop-color="#6B7280"/>
        </linearGradient>
        <linearGradient id="gem" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#93C5FD"/>
          <stop offset="45%" stop-color="#4F46E5"/>
          <stop offset="100%" stop-color="#1E1B4B"/>
        </linearGradient>
      </defs>
      <rect width="800" height="600" fill="url(#bg5)"/>
      <circle cx="400" cy="240" r="200" fill="#6366F1" fill-opacity="0.16"/>
      <circle cx="400" cy="355" r="118" fill="none" stroke="url(#band)" stroke-width="26"/>
      <polygon points="400,132 480,192 448,274 352,274 320,192" fill="url(#gem)" stroke="#E0E7FF" stroke-width="3"/>
      <polygon points="400,152 454,196 432,254 368,254 346,196" fill="#60A5FA" fill-opacity="0.35"/>
      <line x1="400" y1="132" x2="400" y2="274" stroke="#E0E7FF" stroke-opacity="0.45" stroke-width="1.5"/>
      <line x1="320" y1="192" x2="480" y2="192" stroke="#E0E7FF" stroke-opacity="0.45" stroke-width="1.5"/>
      <circle cx="332" cy="252" r="11" fill="#F9FAFB"/>
      <circle cx="468" cy="252" r="11" fill="#F9FAFB"/>
    </svg>
  `),

  urbanLoft: toDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#312E81"/>
          <stop offset="100%" stop-color="#1E1B4B"/>
        </linearGradient>
        <linearGradient id="win" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FDE68A" stop-opacity="0.75"/>
          <stop offset="100%" stop-color="#F59E0B" stop-opacity="0.35"/>
        </linearGradient>
      </defs>
      <rect width="800" height="600" fill="url(#sky)"/>
      <rect x="0" y="455" width="800" height="145" fill="#11101C"/>
      <rect x="130" y="135" width="540" height="335" fill="#2A2640" stroke="#4F46E5" stroke-opacity="0.35" stroke-width="2"/>
      <rect x="165" y="175" width="140" height="230" fill="url(#win)" rx="2"/>
      <rect x="330" y="175" width="140" height="230" fill="url(#win)" rx="2"/>
      <rect x="495" y="175" width="140" height="230" fill="url(#win)" rx="2"/>
      <line x1="235" y1="175" x2="235" y2="405" stroke="#1E1B33" stroke-width="4"/>
      <line x1="400" y1="175" x2="400" y2="405" stroke="#1E1B33" stroke-width="4"/>
      <line x1="565" y1="175" x2="565" y2="405" stroke="#1E1B33" stroke-width="4"/>
      <line x1="165" y1="290" x2="635" y2="290" stroke="#1E1B33" stroke-width="4"/>
      <rect x="112" y="122" width="576" height="18" fill="#433D66"/>
      <rect x="148" y="420" width="504" height="50" fill="#1F1C31"/>
    </svg>
  `),

  vintageSynthesizer: toDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
      <defs>
        <linearGradient id="bg7" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#221D35"/>
          <stop offset="100%" stop-color="#0F111A"/>
        </linearGradient>
      </defs>
      <rect width="800" height="600" fill="url(#bg7)"/>
      <rect x="96" y="150" width="608" height="300" rx="14" fill="#1C202E" stroke="#6B7280" stroke-width="2"/>
      <rect x="96" y="150" width="28" height="300" rx="6" fill="#78350F"/>
      <rect x="676" y="150" width="28" height="300" rx="6" fill="#78350F"/>
      <rect x="145" y="178" width="510" height="112" rx="6" fill="#111827"/>
      <circle cx="195" cy="234" r="20" fill="#374151" stroke="#A78BFA" stroke-width="3"/>
      <circle cx="265" cy="234" r="20" fill="#374151" stroke="#9CA3AF" stroke-width="2"/>
      <circle cx="335" cy="234" r="20" fill="#374151" stroke="#9CA3AF" stroke-width="2"/>
      <rect x="400" y="205" width="125" height="58" rx="4" fill="#2E1065" stroke="#8B5CF6" stroke-width="1.5"/>
      <polyline points="412,240 428,220 444,248 462,216 482,242 502,226 514,234" fill="none" stroke="#C4B5FD" stroke-width="2.5"/>
      <circle cx="578" cy="234" r="18" fill="#374151" stroke="#F59E0B" stroke-width="3"/>
      <g fill="#F3F4F6">
        <rect x="148" y="318" width="38" height="106" rx="3"/>
        <rect x="190" y="318" width="38" height="106" rx="3"/>
        <rect x="232" y="318" width="38" height="106" rx="3"/>
        <rect x="274" y="318" width="38" height="106" rx="3"/>
        <rect x="316" y="318" width="38" height="106" rx="3"/>
        <rect x="358" y="318" width="38" height="106" rx="3"/>
        <rect x="400" y="318" width="38" height="106" rx="3"/>
        <rect x="442" y="318" width="38" height="106" rx="3"/>
        <rect x="484" y="318" width="38" height="106" rx="3"/>
        <rect x="526" y="318" width="38" height="106" rx="3"/>
        <rect x="568" y="318" width="38" height="106" rx="3"/>
        <rect x="610" y="318" width="38" height="106" rx="3"/>
      </g>
      <g fill="#111827">
        <rect x="176" y="318" width="24" height="62" rx="2"/>
        <rect x="218" y="318" width="24" height="62" rx="2"/>
        <rect x="302" y="318" width="24" height="62" rx="2"/>
        <rect x="344" y="318" width="24" height="62" rx="2"/>
        <rect x="386" y="318" width="24" height="62" rx="2"/>
        <rect x="470" y="318" width="24" height="62" rx="2"/>
        <rect x="512" y="318" width="24" height="62" rx="2"/>
        <rect x="596" y="318" width="24" height="62" rx="2"/>
      </g>
    </svg>
  `),

  pearlNecklace: toDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
      <defs>
        <linearGradient id="bg8" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#291E3A"/>
          <stop offset="100%" stop-color="#141122"/>
        </linearGradient>
        <radialGradient id="pearl" cx="35%" cy="30%" r="65%">
          <stop offset="0%" stop-color="#FFFFFF"/>
          <stop offset="65%" stop-color="#EDE9FE"/>
          <stop offset="100%" stop-color="#A78BFA"/>
        </radialGradient>
      </defs>
      <rect width="800" height="600" fill="url(#bg8)"/>
      <path d="M210 140 Q400 470 590 140" fill="none" stroke="#DDD6FE" stroke-opacity="0.3" stroke-width="3"/>
      <circle cx="222" cy="166" r="18" fill="url(#pearl)"/>
      <circle cx="242" cy="212" r="19" fill="url(#pearl)"/>
      <circle cx="268" cy="256" r="20" fill="url(#pearl)"/>
      <circle cx="300" cy="296" r="21" fill="url(#pearl)"/>
      <circle cx="338" cy="326" r="22" fill="url(#pearl)"/>
      <circle cx="380" cy="342" r="24" fill="url(#pearl)"/>
      <circle cx="424" cy="342" r="24" fill="url(#pearl)"/>
      <circle cx="466" cy="324" r="22" fill="url(#pearl)"/>
      <circle cx="504" cy="294" r="21" fill="url(#pearl)"/>
      <circle cx="536" cy="254" r="20" fill="url(#pearl)"/>
      <circle cx="560" cy="210" r="19" fill="url(#pearl)"/>
      <circle cx="578" cy="164" r="18" fill="url(#pearl)"/>
      <circle cx="402" cy="396" r="26" fill="url(#pearl)"/>
      <polygon points="402,354 416,368 402,380 388,368" fill="#FDE68A"/>
    </svg>
  `),
};

export const FLAGSHIP_IMAGES = {
  artPainting: '/src/assets/images/auction_art_painting_1798615487422.jpg',
  camera: '/src/assets/images/auction_electronics_camera_1798615488759.jpg',
  clock: '/src/assets/images/auction_antique_clock_1798615487904.jpg',
  coupe: '/src/assets/images/auction_vehicle_coupe_1798615487989.jpg',
  chronograph: '/src/assets/images/auction_jewelry_chronograph_1798615488828.jpg',
  villa: '/src/assets/images/auction_realestate_villa_1798615488811.jpg',
};
