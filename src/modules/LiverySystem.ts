import * as THREE from 'three';
import type { LiverySpec, VehicleIdentity } from '../types/simulator';

export const BAKU_LIVERIES: LiverySpec[] = [
  {
    id: 'bakubus_red',
    name: 'BakuBus Classic Red (CNG)',
    carrier: 'BakuBus MMC',
    era: 'modern',
    primaryColor: '#c4122e',
    secondaryColor: '#f4f6f9',
    stripeColor: '#1a202c',
    roofColor: '#e8ecf0',
    bumperColor: '#b01028',
    interiorSeatColor: '#b91c1c',
    interiorPoleColor: '#facc15',
    logoText: 'BAKUBUS',
    subText: 'AZCON HOLDİNQ • CNG EURO-6',
    windowTint: 0.72,
    metallic: 0.22,
    roughness: 0.34,
  },
  {
    id: 'bakubus_ev_white_green',
    name: 'BakuBus Electric (COP29 / BYD Green-White)',
    carrier: 'BakuBus MMC',
    era: 'modern',
    primaryColor: '#f5f8fa',
    secondaryColor: '#059669',
    stripeColor: '#0ea5e9',
    roofColor: '#e2e8f0',
    bumperColor: '#1e293b',
    interiorSeatColor: '#0369a1',
    interiorPoleColor: '#eab308',
    logoText: 'BAKUBUS ELECTRIC',
    subText: 'ZERO EMISSION • 100% ELEKTRİK • Zığ Depo',
    windowTint: 0.78,
    metallic: 0.28,
    roughness: 0.26,
  },
  {
    id: 'bakubus_ev_red_modern',
    name: 'BakuBus BYD Red-Silver (2025)',
    carrier: 'BakuBus MMC',
    era: 'modern',
    primaryColor: '#d11936',
    secondaryColor: '#111827',
    stripeColor: '#10b981',
    roofColor: '#f1f5f9',
    bumperColor: '#1f2937',
    interiorSeatColor: '#0f766e',
    interiorPoleColor: '#f59e0b',
    logoText: 'BAKUBUS • BYD',
    subText: 'AZƏRBAYCAN YIĞIMI • SUMQAYIT',
    windowTint: 0.76,
    metallic: 0.32,
    roughness: 0.25,
  },
  {
    id: 'bakubus_airport_h1',
    name: 'BakuBus Aero Express H1 (Navy-Gold)',
    carrier: 'BakuBus MMC',
    era: 'modern',
    primaryColor: '#0f294a',
    secondaryColor: '#e2e8f0',
    stripeColor: '#f59e0b',
    roofColor: '#f8fafc',
    bumperColor: '#0b1e36',
    interiorSeatColor: '#1d4ed8',
    interiorPoleColor: '#cbd5e1',
    logoText: 'AERO EXPRESS H1',
    subText: 'HEYDAR ALIYEV INTL AIRPORT ↔ 28 MAY',
    windowTint: 0.82,
    metallic: 0.4,
    roughness: 0.24,
  },
  {
    id: 'xaliq_faiqoglu_blue',
    name: 'Xaliq Faiqoğlu MMC (White-Azure-Red)',
    carrier: 'Xaliq Faiqoğlu MMC',
    era: 'modern',
    primaryColor: '#f1f5f9',
    secondaryColor: '#0284c7',
    stripeColor: '#dc2626',
    roofColor: '#ffffff',
    bumperColor: '#0369a1',
    interiorSeatColor: '#1e40af',
    interiorPoleColor: '#facc15',
    logoText: 'XALİQ FAİQOĞLU',
    subText: 'BAKI ŞƏHƏR SƏRNİŞİNDAŞIMA',
    windowTint: 0.68,
    metallic: 0.2,
    roughness: 0.36,
  },
  {
    id: 'cinar_trans_white_red',
    name: 'Çinar Trans MMC (King Long Baku)',
    carrier: 'Çinar Trans MMC',
    era: 'modern',
    primaryColor: '#f8fafc',
    secondaryColor: '#be123c',
    stripeColor: '#0ea5e9',
    roofColor: '#f1f5f9',
    bumperColor: '#9f1239',
    interiorSeatColor: '#0284c7',
    interiorPoleColor: '#f59e0b',
    logoText: 'ÇİNAR TRANS',
    subText: 'AYNA LİSENZİYALI MARŞRUT',
    windowTint: 0.72,
    metallic: 0.22,
    roughness: 0.3,
  },
  {
    id: 'veten_az_trans',
    name: 'Vətən-AZ Trans (Isuzu / Daewoo)',
    carrier: 'Vətən-AZ Trans MMC',
    era: 'classic',
    primaryColor: '#e2e8f0',
    secondaryColor: '#1d4ed8',
    stripeColor: '#22c55e',
    roofColor: '#f8fafc',
    bumperColor: '#334155',
    interiorSeatColor: '#3b82f6',
    interiorPoleColor: '#eab308',
    logoText: 'VƏTƏN-AZ TRANS',
    subText: 'ŞƏHƏRDAXİLİ SƏRNİŞİNDAŞIMA',
    windowTint: 0.6,
    metallic: 0.15,
    roughness: 0.42,
  },
  {
    id: 'menloqq_green_white',
    name: 'Menloqq MMC (Daewoo BS090 Baku)',
    carrier: 'Menloqq MMC',
    era: 'classic',
    primaryColor: '#f3f4f6',
    secondaryColor: '#15803d',
    stripeColor: '#f59e0b',
    roofColor: '#e5e7eb',
    bumperColor: '#374151',
    interiorSeatColor: '#047857',
    interiorPoleColor: '#d97706',
    logoText: 'MENLOQQ MMC',
    subText: 'BAKI ŞƏHƏR AVTOBUSU',
    windowTint: 0.56,
    metallic: 0.12,
    roughness: 0.45,
  },
  {
    id: 'historical_baku_yellow',
    name: 'Historical Baku 2000s (Amber-White-Blue)',
    carrier: 'Bakı Sərnişin Nəqliyyatı',
    era: 'historical',
    primaryColor: '#f59e0b',
    secondaryColor: '#fefce8',
    stripeColor: '#1d4ed8',
    roofColor: '#fef3c7',
    bumperColor: '#1e293b',
    interiorSeatColor: '#92400e',
    interiorPoleColor: '#cbd5e1',
    logoText: 'BAKI NƏQLİYYAT',
    subText: 'TARİXİ AVTOPARK • 2000-2014',
    windowTint: 0.42,
    metallic: 0.1,
    roughness: 0.52,
  },
  {
    id: 'ayna_intercity_silver',
    name: 'AYNA Intercity Executive (Silver-Cyan)',
    carrier: 'AYNA Şəhərlərarası',
    era: 'modern',
    primaryColor: '#cbd5e1',
    secondaryColor: '#0f172a',
    stripeColor: '#06b6d4',
    roofColor: '#f8fafc',
    bumperColor: '#1e293b',
    interiorSeatColor: '#334155',
    interiorPoleColor: '#94a3b8',
    logoText: 'AYNA EXPRESS',
    subText: 'BAKI ↔ GƏNCƏ • QUBA • ŞUŞA',
    windowTint: 0.84,
    metallic: 0.45,
    roughness: 0.22,
  },
];

export class LiverySystem {
  private liveries = new Map<string, LiverySpec>();

  constructor() {
    for (const l of BAKU_LIVERIES) {
      this.liveries.set(l.id, l);
    }
  }

  getAll(): LiverySpec[] {
    return Array.from(this.liveries.values());
  }

  getById(id: string): LiverySpec {
    return this.liveries.get(id) ?? BAKU_LIVERIES[0];
  }

  /**
   * Generates a crisp Azerbaijan license plate texture (e.g. AZ | 77-JR-658)
   */
  createLicensePlateTexture(plateText: string, verified: boolean): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      // White plate background
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, 512, 128);

      // Outer black border
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, 504, 120);

      // Left Azerbaijan tricolor + AZ box
      ctx.fillStyle = '#00b5e2';
      ctx.fillRect(10, 10, 74, 24);
      ctx.fillStyle = '#ef3340';
      ctx.fillRect(10, 34, 74, 24);
      ctx.fillStyle = '#509e2f';
      ctx.fillRect(10, 58, 74, 24);

      // White crescent hint
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(44, 46, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ef3340';
      ctx.beginPath();
      ctx.arc(47, 46, 5.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 30px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('AZ', 47, 112);

      // Divider
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(88, 10, 3, 108);

      // Registration number
      ctx.fillStyle = '#090d16';
      ctx.font = 'bold 74px "JetBrains Mono", "Consolas", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(plateText.toUpperCase().slice(0, 12), 296, 68);

      // Subtle holographic chip dot
      ctx.fillStyle = verified ? '#0ea5e9' : '#f59e0b';
      ctx.fillRect(486, 14, 12, 12);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  /**
   * Generates a dynamic side-panel livery texture with stripes, carrier logo, board number, BakuCard badge & optional ad banner.
   */
  createSidePanelTexture(
    livery: LiverySpec,
    identity: VehicleIdentity,
    dirtiness = 0
  ): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      // Main base color
      ctx.fillStyle = livery.primaryColor;
      ctx.fillRect(0, 0, 1024, 256);

      // Lower skirt secondary band
      ctx.fillStyle = livery.secondaryColor;
      ctx.fillRect(0, 188, 1024, 68);

      // Dynamic diagonal Baku wave stripe
      ctx.fillStyle = livery.stripeColor;
      ctx.beginPath();
      ctx.moveTo(0, 174);
      ctx.lineTo(1024, 174);
      ctx.lineTo(1024, 192);
      ctx.lineTo(0, 192);
      ctx.closePath();
      ctx.fill();

      // Accent diagonal swoosh near front
      ctx.fillStyle = livery.secondaryColor;
      ctx.beginPath();
      ctx.moveTo(40, 256);
      ctx.lineTo(150, 0);
      ctx.lineTo(220, 0);
      ctx.lineTo(110, 256);
      ctx.closePath();
      ctx.globalAlpha = 0.2;
      ctx.fill();
      ctx.globalAlpha = 1.0;

      // Logo text
      const isDarkPrimary = this.isDarkColor(livery.primaryColor);
      ctx.fillStyle = isDarkPrimary ? '#ffffff' : '#0f172a';
      ctx.font = '900 46px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText((identity.logoText || livery.logoText).slice(0, 24), 190, 86);

      // Sub text
      ctx.fillStyle = isDarkPrimary ? 'rgba(255,255,255,0.82)' : 'rgba(15,23,42,0.75)';
      ctx.font = '600 22px system-ui, sans-serif';
      ctx.fillText(livery.subText, 192, 134);

      // Board number box (front & rear)
      const drawBoardBadge = (x: number) => {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(x, 32, 136, 56);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3;
        ctx.strokeRect(x, 32, 136, 56);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 34px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`#${identity.boardNumber}`, x + 68, 63);
      };
      drawBoardBadge(28);
      drawBoardBadge(862);

      // Informational decals (BakıKart accepted + Accessibility + WiFi)
      if (identity.decalsEnabled) {
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(862, 108, 136, 46);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 20px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('BakıKART ✓', 930, 134);
      }

      // Optional ad banner in middle lower band
      if (identity.adBannerText.trim().length > 0) {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(280, 198, 460, 44);
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 24px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(identity.adBannerText.slice(0, 34), 510, 222);
      }

      // Dirt / road splash overlay from driving
      if (dirtiness > 0.05) {
        const grad = ctx.createLinearGradient(0, 120, 0, 256);
        grad.addColorStop(0, 'rgba(92,75,56,0)');
        grad.addColorStop(1, `rgba(92,75,56,${Math.min(0.65, dirtiness * 0.65)})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 120, 1024, 136);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  private isDarkColor(hex: string): boolean {
    const clean = hex.replace('#', '');
    const r = parseInt(clean.slice(0, 2), 16) || 0;
    const g = parseInt(clean.slice(2, 4), 16) || 0;
    const b = parseInt(clean.slice(4, 6), 16) || 0;
    return 0.299 * r + 0.587 * g + 0.114 * b < 145;
  }
}
