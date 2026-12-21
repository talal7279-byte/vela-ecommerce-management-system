import fs from "node:fs";
import path from "node:path";

fs.mkdirSync("public/images", { recursive: true });
fs.mkdirSync("public/uploads", { recursive: true });
fs.writeFileSync("public/uploads/.gitkeep", "");

const items = [
  ["prod-headphones", "#E9EFEA", "#16593F", "SONORA ANC", "AUDIO",
    `<circle cx="200" cy="186" r="72" fill="none" stroke="#111315" stroke-width="15"/>
     <rect x="118" y="182" width="38" height="72" rx="18" fill="#16593F"/>
     <rect x="244" y="182" width="38" height="72" rx="18" fill="#16593F"/>
     <rect x="114" y="190" width="12" height="56" rx="6" fill="#111315"/>
     <rect x="274" y="190" width="12" height="56" rx="6" fill="#111315"/>`],
  ["prod-speaker", "#F2EEE8", "#6B4F35", "MONOLITH 02", "AUDIO",
    `<rect x="128" y="108" width="144" height="196" rx="18" fill="#6B4F35"/>
     <rect x="142" y="122" width="116" height="168" rx="12" fill="#1D2225"/>
     <circle cx="200" cy="176" r="24" fill="#32383D" stroke="#E6E4DF" stroke-width="2"/>
     <circle cx="200" cy="244" r="34" fill="#2A2F34" stroke="#E6E4DF" stroke-width="2"/>
     <circle cx="200" cy="244" r="10" fill="#B45309"/>`],
  ["prod-keyboard", "#EBEDF0", "#1F2937", "KANSO 75%", "WORKSPACE",
    `<rect x="66" y="148" width="268" height="122" rx="14" fill="#1F2937"/>
     <rect x="80" y="162" width="240" height="94" rx="8" fill="#F5F4F0"/>
     <g fill="#D6D3CD">
       <rect x="90" y="172" width="20" height="18" rx="3"/><rect x="115" y="172" width="20" height="18" rx="3"/>
       <rect x="140" y="172" width="20" height="18" rx="3"/><rect x="165" y="172" width="20" height="18" rx="3"/>
       <rect x="190" y="172" width="20" height="18" rx="3"/><rect x="215" y="172" width="20" height="18" rx="3"/>
       <rect x="240" y="172" width="20" height="18" rx="3"/><rect x="265" y="172" width="20" height="18" rx="3"/>
       <rect x="290" y="172" width="20" height="18" rx="3" fill="#16593F"/>
       <rect x="90" y="198" width="32" height="18" rx="3"/><rect x="128" y="198" width="20" height="18" rx="3"/>
       <rect x="154" y="198" width="20" height="18" rx="3"/><rect x="180" y="198" width="20" height="18" rx="3"/>
       <rect x="206" y="198" width="20" height="18" rx="3"/><rect x="232" y="198" width="20" height="18" rx="3"/>
       <rect x="258" y="198" width="20" height="18" rx="3"/><rect x="284" y="198" width="26" height="18" rx="3"/>
       <rect x="90" y="224" width="44" height="18" rx="3"/><rect x="140" y="224" width="118" height="18" rx="3" fill="#16593F"/>
       <rect x="264" y="224" width="46" height="18" rx="3"/>
     </g>`],
  ["prod-lamp", "#F6F3EC", "#111315", "SOLIS LINEAR", "WORKSPACE",
    `<polygon points="136,142 264,142 320,236 80,236" fill="#FDE68A" opacity="0.45"/>
     <rect x="116" y="132" width="168" height="12" rx="6" fill="#111315"/>
     <path d="M200 144 L200 286" stroke="#111315" stroke-width="10" stroke-linecap="round"/>
     <ellipse cx="200" cy="290" rx="58" ry="12" fill="#16593F"/>`],
  ["prod-shelf", "#EFEAE3", "#7C5A3B", "WALNUT RISER", "WORKSPACE",
    `<rect x="78" y="186" width="244" height="22" rx="4" fill="#7C5A3B"/>
     <rect x="100" y="208" width="14" height="62" rx="2" fill="#1F2326"/>
     <rect x="286" y="208" width="14" height="62" rx="2" fill="#1F2326"/>
     <rect x="146" y="156" width="108" height="30" rx="5" fill="#FFFFFF" stroke="#D6D3CD" stroke-width="2"/>`],
  ["prod-ceramic", "#F3EFEA", "#8B735B", "HEARTH SET", "HOME",
    `<path d="M148 166 h104 l-18 112 a14 14 0 0 1 -14 12 h-40 a14 14 0 0 1 -14 -12 z" fill="#FFFFFF" stroke="#8B735B" stroke-width="3"/>
     <path d="M140 124 h120 l-30 46 h-60 z" fill="#8B735B"/>
     <path d="M248 190 c28 0 28 48 -4 52" fill="none" stroke="#8B735B" stroke-width="6" stroke-linecap="round"/>`],
  ["prod-diffuser", "#ECEFF1", "#16593F", "NIMBUS MIST", "HOME",
    `<path d="M196 92 q-10 22 0 40" stroke="#16593F" stroke-width="3" fill="none" opacity="0.35"/>
     <path d="M212 100 q-8 16 0 32" stroke="#16593F" stroke-width="3" fill="none" opacity="0.25"/>
     <rect x="150" y="144" width="100" height="142" rx="50" fill="#FFFFFF" stroke="#D1D5DB" stroke-width="3"/>
     <rect x="168" y="212" width="64" height="6" rx="3" fill="#FCD34D"/>
     <rect x="156" y="274" width="88" height="18" rx="9" fill="#111315"/>`],
  ["prod-backpack", "#E8ECEF", "#111315", "NOMAD 24L", "CARRY",
    `<rect x="132" y="120" width="136" height="178" rx="28" fill="#1E2428"/>
     <rect x="148" y="150" width="104" height="118" rx="16" fill="#2D363C"/>
     <path d="M172 120 v-14 a28 28 0 0 1 56 0 v14" fill="none" stroke="#1E2428" stroke-width="10"/>
     <rect x="156" y="194" width="88" height="5" rx="2" fill="#16593F"/>
     <rect x="162" y="222" width="76" height="32" rx="8" fill="#111315"/>`],
  ["prod-folio", "#F2EBE4", "#7C4D2B", "ATELIER FOLIO", "CARRY",
    `<rect x="104" y="132" width="192" height="150" rx="16" fill="#7C4D2B"/>
     <rect x="118" y="146" width="164" height="122" rx="10" fill="none" stroke="#E0C3A8" stroke-width="2" stroke-dasharray="6 4"/>
     <rect x="184" y="196" width="32" height="22" rx="4" fill="#E0C3A8"/>`],
  ["prod-watch", "#EAECEF", "#111315", "MERIDIAN AUTO", "TIMEPIECES",
    `<rect x="178" y="84" width="44" height="62" rx="6" fill="#6B4F35"/>
     <rect x="178" y="264" width="44" height="62" rx="6" fill="#6B4F35"/>
     <circle cx="200" cy="205" r="68" fill="#D1D5DB" stroke="#111315" stroke-width="6"/>
     <circle cx="200" cy="205" r="56" fill="#FAF9F6"/>
     <line x1="200" y1="205" x2="200" y2="164" stroke="#111315" stroke-width="4" stroke-linecap="round"/>
     <line x1="200" y1="205" x2="232" y2="218" stroke="#16593F" stroke-width="3" stroke-linecap="round"/>
     <circle cx="200" cy="205" r="4" fill="#111315"/>`],
  ["prod-charger", "#E9EDF0", "#16593F", "PULSE 140W", "SMART TECH",
    `<rect x="136" y="138" width="128" height="128" rx="22" fill="#FFFFFF" stroke="#111315" stroke-width="4"/>
     <rect x="164" y="174" width="72" height="12" rx="6" fill="#111315"/>
     <rect x="164" y="200" width="44" height="12" rx="6" fill="#16593F"/>
     <rect x="216" y="200" width="20" height="12" rx="6" fill="#D1D5DB"/>
     <circle cx="200" cy="238" r="6" fill="#16593F"/>`],
  ["prod-sensor", "#EFF2EF", "#111315", "AURA CLIMATE", "SMART TECH",
    `<rect x="130" y="122" width="140" height="168" rx="20" fill="#111315"/>
     <rect x="144" y="136" width="112" height="118" rx="10" fill="#F5F6F3"/>
     <text x="200" y="192" text-anchor="middle" font-family="monospace" font-size="26" font-weight="700" fill="#111315">22.4 C</text>
     <text x="200" y="220" text-anchor="middle" font-family="monospace" font-size="12" font-weight="600" fill="#16593F">418 PPM CO2</text>
     <circle cx="200" cy="272" r="6" fill="#16593F"/>`],
];

for (const [name, bg, accent, title, cat, shape] of items) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">
  <rect width="400" height="400" fill="${bg}"/>
  <circle cx="200" cy="200" r="142" fill="#FFFFFF" opacity="0.28"/>
  ${shape}
  <text x="26" y="34" font-family="system-ui, sans-serif" font-size="11" font-weight="700" letter-spacing="2" fill="${accent}" opacity="0.85">${cat}</text>
  <text x="26" y="374" font-family="system-ui, sans-serif" font-size="12" font-weight="600" letter-spacing="1.5" fill="#111315" opacity="0.5">${title}</text>
</svg>\n`;
  fs.writeFileSync(path.join("public/images", `${name}.svg`), svg);
}
console.log("Generated 12 product SVG assets in public/images/");
