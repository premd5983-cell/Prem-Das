import * as THREE from 'three';
import { PetId } from '@/lib/world/types';

export interface CompanionPetRig3D {
  root: THREE.Group;
  petId: Exclude<PetId, 'none'>;
  update: (timeSec: number, moveSpeed?: number, excited?: boolean) => void;
  dispose: () => void;
}

type CoatKind =
  | 'scales'
  | 'lion_fur'
  | 'chick_feather'
  | 'viper_scales'
  | 'cobra_hood_back'
  | 'cobra_hood_front'
  | 'eagle_feather'
  | 'eagle_flight_feather'
  | 'kappa_shell'
  | 'kappa_skin'
  | 'morpho_wing'
  | 'morpho_wing_under';

function createPetCoatTexture(kind: CoatKind): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const isHiRes =
    kind === 'viper_scales' ||
    kind === 'cobra_hood_back' ||
    kind === 'cobra_hood_front' ||
    kind === 'eagle_feather' ||
    kind === 'eagle_flight_feather' ||
    kind === 'morpho_wing' ||
    kind === 'morpho_wing_under';
  const sizeW = kind === 'eagle_flight_feather' ? 256 : isHiRes ? 512 : 256;
  const sizeH = isHiRes ? 512 : 256;
  const c = document.createElement('canvas');
  c.width = sizeW;
  c.height = sizeH;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  let clampToEdge = false;

  if (kind === 'scales') {
    ctx.fillStyle = '#243c36';
    ctx.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 18; row++) {
      for (let col = 0; col < 16; col++) {
        const cx = col * 16 + (row % 2) * 8;
        const cy = row * 15;
        ctx.fillStyle = (row + col) % 3 === 0 ? '#2f5248' : '#1e332d';
        ctx.beginPath();
        ctx.arc(cx, cy, 8.2, 0, Math.PI, false);
        ctx.fill();
        ctx.strokeStyle = 'rgba(218, 165, 76, 0.24)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  } else if (kind === 'lion_fur') {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#c89448');
    grad.addColorStop(0.5, '#d5a459');
    grad.addColorStop(1, '#ba843c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2400; i++) {
      const x = (i * 41.3) % 256;
      const y = (i * 73.9) % 256;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(244, 210, 148, 0.26)' : 'rgba(116, 72, 28, 0.24)';
      ctx.fillRect(x, y, 2, 7);
    }
  } else if (kind === 'chick_feather') {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#f7d768');
    grad.addColorStop(0.55, '#eab338');
    grad.addColorStop(1, '#d98a1c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 20; row++) {
      for (let col = 0; col < 14; col++) {
        const cx = col * 19 + (row % 2) * 9;
        const cy = row * 13;
        ctx.fillStyle = (row + col) % 2 === 0 ? 'rgba(255, 244, 194, 0.34)' : 'rgba(182, 114, 20, 0.22)';
        ctx.beginPath();
        ctx.ellipse(cx, cy, 8, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(146, 86, 12, 0.20)';
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }
    }
  } else if (kind === 'viper_scales') {
    // 512x512 King Cobra dorsal overlapping olive-bronze scales with warm amber chevrons
    const bg = ctx.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, '#2c2618');
    bg.addColorStop(0.5, '#3d3420');
    bg.addColorStop(1, '#262115');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle creamy-olive King Cobra dorsal crossbands
    for (let b = 0; b < 8; b++) {
      const by = b * 64 + 14;
      const bandGrad = ctx.createLinearGradient(0, by - 12, 0, by + 18);
      bandGrad.addColorStop(0, 'rgba(196, 168, 102, 0)');
      bandGrad.addColorStop(0.5, 'rgba(198, 174, 108, 0.28)');
      bandGrad.addColorStop(1, 'rgba(196, 168, 102, 0)');
      ctx.fillStyle = bandGrad;
      ctx.fillRect(0, by - 12, 512, 30);
    }

    // Crisp overlapping rounded-diamond cobra scales with central keel & sheen
    const stepX = 28;
    const stepY = 22;
    for (let row = -1; row < 25; row++) {
      for (let col = -1; col < 20; col++) {
        const cx = col * stepX + (row % 2) * (stepX * 0.5);
        const cy = row * stepY;
        const shade = ((row * 7 + col * 13) & 3);
        const sg = ctx.createRadialGradient(cx - 2, cy - 3, 1.5, cx, cy, 16);
        if (shade === 0) {
          sg.addColorStop(0, '#78673e');
          sg.addColorStop(0.65, '#4b4026');
          sg.addColorStop(1, '#211c11');
        } else if (shade === 1) {
          sg.addColorStop(0, '#6a5b35');
          sg.addColorStop(0.65, '#40361f');
          sg.addColorStop(1, '#1c170d');
        } else {
          sg.addColorStop(0, '#5a4e2f');
          sg.addColorStop(0.65, '#352c1a');
          sg.addColorStop(1, '#17130b');
        }
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 13);
        ctx.quadraticCurveTo(cx + 14, cy - 2, cx, cy + 14);
        ctx.quadraticCurveTo(cx - 14, cy - 2, cx, cy - 13);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(18, 14, 8, 0.72)';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Subtle golden-tan rim highlight on scale top edge
        ctx.strokeStyle = 'rgba(214, 186, 120, 0.28)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(cx - 8, cy + 1);
        ctx.quadraticCurveTo(cx, cy - 9, cx + 8, cy + 1);
        ctx.stroke();
      }
    }
  } else if (kind === 'cobra_hood_back') {
    clampToEdge = true;
    // Iconic Indian Spectacled Cobra dorsal hood with bold twin ocelli spectacle markings
    const bg = ctx.createRadialGradient(256, 220, 40, 256, 256, 300);
    bg.addColorStop(0, '#6d5832');
    bg.addColorStop(0.45, '#4b3b22');
    bg.addColorStop(0.82, '#2d2314');
    bg.addColorStop(1, '#19130b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    // Fine underlying scale grain
    for (let row = 0; row < 28; row++) {
      for (let col = 0; col < 28; col++) {
        const cx = col * 20 + (row % 2) * 10;
        const cy = row * 19;
        ctx.strokeStyle = 'rgba(210, 178, 110, 0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, 9, 0.15, Math.PI - 0.15);
        ctx.stroke();
      }
    }

    // Dark velvet outer rim shading
    const vignette = ctx.createRadialGradient(256, 256, 160, 256, 256, 275);
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(1, 'rgba(14,10,6,0.58)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, 512, 512);

    // Iconic U-shaped cream & obsidian spectacle bridge linking left + right hood ocelli
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#140f08';
    ctx.lineWidth = 42;
    ctx.beginPath();
    ctx.moveTo(126, 200);
    ctx.bezierCurveTo(132, 340, 380, 340, 386, 200);
    ctx.stroke();

    ctx.strokeStyle = '#efe0b4';
    ctx.lineWidth = 24;
    ctx.beginPath();
    ctx.moveTo(126, 200);
    ctx.bezierCurveTo(132, 340, 380, 340, 386, 200);
    ctx.stroke();

    ctx.strokeStyle = '#241a0d';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(126, 200);
    ctx.bezierCurveTo(132, 340, 380, 340, 386, 200);
    ctx.stroke();

    // Twin dramatic spectacle eye-spots
    for (const cx of [126, 386]) {
      ctx.fillStyle = '#120d07';
      ctx.beginPath();
      ctx.ellipse(cx, 198, 62, 56, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f3e5bc';
      ctx.beginPath();
      ctx.ellipse(cx, 198, 48, 42, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#150f08';
      ctx.beginPath();
      ctx.ellipse(cx, 198, 28, 25, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#6f4e25';
      ctx.beginPath();
      ctx.ellipse(cx, 198, 12, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'cobra_hood_front') {
    clampToEdge = true;
    // Authentic cream/ivory ventral Cobra hood throat with dark horizontal inter-band shadows
    const grad = ctx.createLinearGradient(0, 0, 512, 0);
    grad.addColorStop(0, '#5a492b');
    grad.addColorStop(0.18, '#cbb582');
    grad.addColorStop(0.5, '#f0e0b6');
    grad.addColorStop(0.82, '#cbb582');
    grad.addColorStop(1, '#5a492b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Curved ventral neck scale plates
    for (let y = 18; y < 512; y += 26) {
      const darkBand = y >= 195 && y <= 290 ? 0.55 : y > 320 && y < 385 ? 0.34 : 0.14;
      ctx.fillStyle = `rgba(38, 28, 16, ${darkBand})`;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.quadraticCurveTo(256, y + 18, 512, y);
      ctx.lineTo(512, y + 12);
      ctx.quadraticCurveTo(256, y + 30, 0, y + 12);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(72, 54, 30, 0.38)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(24, y + 2);
      ctx.quadraticCurveTo(256, y + 20, 488, y + 2);
      ctx.stroke();
    }
    // Signature twin dark ventral throat spots
    for (const cx of [140, 372]) {
      const spot = ctx.createRadialGradient(cx, 232, 8, cx, 232, 50);
      spot.addColorStop(0, 'rgba(22, 16, 10, 0.85)');
      spot.addColorStop(0.65, 'rgba(34, 24, 14, 0.55)');
      spot.addColorStop(1, 'rgba(34, 24, 14, 0)');
      ctx.fillStyle = spot;
      ctx.beginPath();
      ctx.ellipse(cx, 232, 52, 36, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'eagle_feather') {
    // 512x512 layered Golden Eagle plumage (dark sepia rachis, barb streaks, warm bronze-gold lacing)
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#6a4626');
    grad.addColorStop(0.5, '#462d18');
    grad.addColorStop(1, '#2a1a0e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    const fW = 64;
    const fH = 66;
    for (let row = -1; row < 10; row++) {
      for (let col = -1; col < 10; col++) {
        const cx = col * fW + (row % 2) * (fW * 0.5);
        const cy = row * fH * 0.78;
        const isGolden = (row + col) % 5 === 0 || row < 2;
        const fg = ctx.createLinearGradient(cx, cy - 34, cx, cy + 36);
        fg.addColorStop(0, '#28180c');
        fg.addColorStop(0.55, isGolden ? '#7d5228' : '#4f331b');
        fg.addColorStop(0.88, isGolden ? '#d49d43' : '#855930');
        fg.addColorStop(1, isGolden ? '#e9bf6a' : '#a87643');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 34);
        ctx.bezierCurveTo(cx + 34, cy - 10, cx + 28, cy + 28, cx, cy + 38);
        ctx.bezierCurveTo(cx - 28, cy + 28, cx - 34, cy - 10, cx, cy - 34);
        ctx.closePath();
        ctx.fill();

        // Fine dark outline
        ctx.strokeStyle = 'rgba(16, 10, 5, 0.65)';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Central rachis shaft
        ctx.strokeStyle = 'rgba(218, 178, 108, 0.34)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 30);
        ctx.lineTo(cx, cy + 33);
        ctx.stroke();

        // Delicate radiating barb lines
        ctx.strokeStyle = 'rgba(24, 14, 7, 0.32)';
        ctx.lineWidth = 0.8;
        for (let b = -22; b < 24; b += 7) {
          ctx.beginPath();
          ctx.moveTo(cx, cy + b);
          ctx.lineTo(cx - 20, cy + b + 8);
          ctx.moveTo(cx, cy + b);
          ctx.lineTo(cx + 20, cy + b + 8);
          ctx.stroke();
        }
      }
    }
  } else if (kind === 'eagle_flight_feather') {
    clampToEdge = true;
    // Individual 256x512 Golden Eagle flight feather vane with quill, barbs, and subtle basal barring
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#8d653d');
    grad.addColorStop(0.28, '#543820');
    grad.addColorStop(0.68, '#2f1f12');
    grad.addColorStop(1, '#18100a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 512);

    // Subtle cream-taupe basal mottling / barring typical of adult & subadult golden eagles
    for (let y = 26; y < 290; y += 34) {
      ctx.fillStyle = `rgba(196, 158, 106, ${0.22 - y * 0.0005})`;
      ctx.beginPath();
      ctx.ellipse(90, y, 64, 11, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(168, y + 6, 58, 10, 0.18, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp fine barb lines angling upward from central quill
    for (let y = 0; y < 512; y += 4) {
      ctx.strokeStyle = y % 8 === 0 ? 'rgba(225, 190, 128, 0.14)' : 'rgba(10, 6, 3, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(128, y);
      ctx.lineTo(0, y + 28);
      ctx.moveTo(128, y);
      ctx.lineTo(256, y + 26);
      ctx.stroke();
    }

    // Pale ivory central rachis quill shaft tapering to tip
    const qGrad = ctx.createLinearGradient(0, 0, 0, 512);
    qGrad.addColorStop(0, '#e5d4ae');
    qGrad.addColorStop(0.65, '#8a6b42');
    qGrad.addColorStop(1, '#2f2014');
    ctx.strokeStyle = qGrad;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(128, 0);
    ctx.lineTo(128, 512);
    ctx.stroke();
  } else if (kind === 'kappa_shell') {
    ctx.fillStyle = '#365432';
    ctx.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const cx = col * 34 + (row % 2) * 17;
        const cy = row * 30;
        ctx.fillStyle = (row + col) % 2 === 0 ? '#456b3e' : '#2d4729';
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
          const px = cx + Math.cos(a) * 16;
          const py = cy + Math.sin(a) * 16;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(18, 32, 16, 0.65)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  } else if (kind === 'kappa_skin') {
    const grad = ctx.createRadialGradient(128, 128, 20, 128, 128, 160);
    grad.addColorStop(0, '#5a9464');
    grad.addColorStop(1, '#396b47');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(134, 212, 146, 0.16)' : 'rgba(22, 54, 34, 0.22)';
      ctx.beginPath();
      ctx.arc((i * 53) % 256, (i * 89) % 256, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'morpho_wing') {
    clampToEdge = true;
    // Ultra-clean 512x512 Blue Morpho dorsal wing — NO square strokeRect border!
    // UV mapping: u=0 is wing root (body attachment), u=1 is scalloped outer wingtip edge.
    const grad = ctx.createLinearGradient(0, 256, 512, 220);
    grad.addColorStop(0.0, '#072a6b');
    grad.addColorStop(0.14, '#0369a1');
    grad.addColorStop(0.38, '#0ea5e9');
    grad.addColorStop(0.62, '#38bdf8');
    grad.addColorStop(0.76, '#0284c7');
    grad.addColorStop(0.84, '#0c1322');
    grad.addColorStop(1.0, '#080b14');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle iridescent cyan-electric shimmer waves radiating outward from wing root
    for (let i = 0; i < 24; i++) {
      const angle = ((i / 23) - 0.5) * 1.45;
      const shimmer = ctx.createLinearGradient(0, 256, Math.cos(angle) * 440, 256 + Math.sin(angle) * 320);
      shimmer.addColorStop(0, 'rgba(186, 230, 253, 0.0)');
      shimmer.addColorStop(0.42, i % 2 === 0 ? 'rgba(125, 211, 252, 0.24)' : 'rgba(56, 189, 248, 0.14)');
      shimmer.addColorStop(0.75, 'rgba(14, 165, 233, 0.06)');
      shimmer.addColorStop(0.84, 'rgba(8, 12, 22, 0.0)');
      ctx.strokeStyle = shimmer;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(0, 256);
      ctx.quadraticCurveTo(185, 256 + Math.sin(angle) * 130, 428, 256 + Math.sin(angle) * 265);
      ctx.stroke();
    }

    // Smooth dark velvety outer wing margin (curves organically along the tip, never a square box!)
    ctx.fillStyle = '#090d18';
    ctx.beginPath();
    ctx.moveTo(415, 0);
    ctx.bezierCurveTo(395, 130, 425, 256, 402, 390);
    ctx.bezierCurveTo(392, 450, 380, 488, 360, 512);
    ctx.lineTo(512, 512);
    ctx.lineTo(512, 0);
    ctx.closePath();
    ctx.fill();

    // Soft feathered indigo inner fade into the dark velvet outer margin
    const edgeFade = ctx.createLinearGradient(340, 256, 435, 256);
    edgeFade.addColorStop(0, 'rgba(9, 13, 24, 0)');
    edgeFade.addColorStop(1, 'rgba(9, 13, 24, 0.94)');
    ctx.fillStyle = edgeFade;
    ctx.fillRect(340, 0, 100, 512);

    // Delicate dark leading-edge costal band
    const costalGrad = ctx.createLinearGradient(0, 0, 0, 56);
    costalGrad.addColorStop(0, 'rgba(8, 12, 22, 0.92)');
    costalGrad.addColorStop(0.65, 'rgba(8, 12, 22, 0.36)');
    costalGrad.addColorStop(1, 'rgba(8, 12, 22, 0)');
    ctx.fillStyle = costalGrad;
    ctx.fillRect(0, 0, 512, 56);

    // Crisp organic radiating chitinous wing veins (black & delicate)
    ctx.strokeStyle = 'rgba(7, 15, 32, 0.72)';
    ctx.lineCap = 'round';
    const veinTargets = [54, 118, 186, 256, 328, 398, 462];
    for (let i = 0; i < veinTargets.length; i++) {
      const ty = veinTargets[i];
      ctx.lineWidth = i === 0 || i === 1 ? 4.4 : 2.6;
      ctx.beginPath();
      ctx.moveTo(0, 252 + (i - 3) * 8);
      ctx.bezierCurveTo(130, 232 + (ty - 256) * 0.42, 290, 256 + (ty - 256) * 0.85, 505, ty);
      ctx.stroke();
    }
    // Discal cross-vein cell
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(155, 198);
    ctx.quadraticCurveTo(192, 246, 162, 302);
    ctx.stroke();

    // Luminous pearlescent white submarginal spots tucked gracefully inside the dark velvet rim
    const spotPositions = [
      [446, 78, 8.5],
      [458, 148, 10.5],
      [464, 222, 9.5],
      [458, 296, 9.0],
      [444, 370, 8.0],
      [426, 442, 7.0],
    ];
    for (const [sx, sy, sr] of spotPositions) {
      const sg = ctx.createRadialGradient(sx, sy, 1, sx, sy, sr * 1.4);
      sg.addColorStop(0, '#f0f9ff');
      sg.addColorStop(0.55, '#bae6fd');
      sg.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.ellipse(sx, sy, sr * 1.1, sr * 0.78, 0.15, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    clampToEdge = true;
    // Authentic bark-brown Morpho Butterfly underside with golden/black/white concentric ocelli eyespots!
    const grad = ctx.createLinearGradient(0, 256, 512, 256);
    grad.addColorStop(0.0, '#3a2214');
    grad.addColorStop(0.32, '#5a3822');
    grad.addColorStop(0.52, '#d6c6ac');
    grad.addColorStop(0.62, '#4d2e1b');
    grad.addColorStop(0.86, '#362014');
    grad.addColorStop(1.0, '#1e120a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle scalloped pale cream waves along outer margin
    ctx.strokeStyle = 'rgba(232, 214, 182, 0.55)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(432, 0);
    for (let y = 0; y <= 512; y += 32) {
      ctx.quadraticCurveTo(448, y + 16, 432, y + 32);
    }
    ctx.stroke();

    // Signature Morpho eyespot ocelli (golden halo + obsidian pupil + ivory highlight)
    for (const [ex, ey, er] of [
      [332, 132, 34],
      [348, 256, 42],
      [322, 386, 36],
    ]) {
      ctx.fillStyle = '#d9b56a';
      ctx.beginPath();
      ctx.arc(ex, ey, er, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#18100a';
      ctx.beginPath();
      ctx.arc(ex, ey, er * 0.72, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#6f2e18';
      ctx.beginPath();
      ctx.arc(ex, ey, er * 0.42, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(ex - er * 0.22, ey - er * 0.22, er * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft dark radiating veins
    ctx.strokeStyle = 'rgba(22, 12, 6, 0.48)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 256);
      ctx.quadraticCurveTo(180, 120 + i * 54, 512, 48 + i * 82);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (clampToEdge) {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  } else {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Remaps ShapeGeometry UVs cleanly into normalized [0..1] bounding-box space so
 * CanvasTexture wing markings, eyespots, and cobra hood patterns fit edge-to-edge.
 */
function normalizeShapeUVs(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  if (!bb) return geo;
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  if (!pos || !uv) return geo;
  const spanX = Math.max(0.0001, bb.max.x - bb.min.x);
  const spanY = Math.max(0.0001, bb.max.y - bb.min.y);
  for (let i = 0; i < pos.count; i++) {
    const u = (pos.getX(i) - bb.min.x) / spanX;
    const v = (pos.getY(i) - bb.min.y) / spanY;
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
  return geo;
}

function createDragonWingTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(28, 128, 12, 128, 128, 220);
  grad.addColorStop(0, '#c2512b');
  grad.addColorStop(0.38, '#7c2e22');
  grad.addColorStop(0.76, '#3d1c1d');
  grad.addColorStop(1, '#1f1215');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(24, 10, 12, 0.55)';
  for (let i = 0; i < 6; i++) {
    ctx.lineWidth = 2.6 - i * 0.25;
    ctx.beginPath();
    ctx.moveTo(0, 118 + i * 6);
    ctx.quadraticCurveTo(95, 70 + i * 30, 248, 22 + i * 44);
    ctx.stroke();

    ctx.lineWidth = 1.1;
    ctx.strokeStyle = 'rgba(235, 130, 62, 0.24)';
    ctx.beginPath();
    ctx.moveTo(20, 118 + i * 6);
    ctx.quadraticCurveTo(100, 74 + i * 30, 238, 28 + i * 44);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(24, 10, 12, 0.55)';
  }

  for (let i = 0; i < 800; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 180, 110, 0.08)' : 'rgba(12, 6, 8, 0.16)';
    ctx.fillRect((i * 47.3) % 256, (i * 89.7) % 256, 2, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds our curated 7-pet realistic 3D companion roster:
 * Dragon (Ember Drake), Lion (Atlas Lion - Adult), Eagle (Golden Eagle),
 * Phoenix/Chick (Solar Chick - Realistic Feathered), Snake (Emerald Viper),
 * Kappa (Japanese River Kappa), and Butterfly (Morpho Butterfly).
 */
export function buildCompanionPet3D(petId: Exclude<PetId, 'none'>): CompanionPetRig3D {
  const root = new THREE.Group();
  root.name = `companion_pet_${petId}`;

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = (t: THREE.CanvasTexture | null): THREE.CanvasTexture | null => {
    if (t) textures.push(t);
    return t;
  };

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const headPivot = new THREE.Group();
  const tailPivot = new THREE.Group();
  let wingLeftPivot: THREE.Group | null = null;
  let wingRightPivot: THREE.Group | null = null;
  let wingLeftOuterPivot: THREE.Group | null = null;
  let wingRightOuterPivot: THREE.Group | null = null;
  let forkedTongue: THREE.Group | null = null;
  let cobraHoodGroup: THREE.Group | null = null;
  const snakeSegments: THREE.Group[] = [];
  const legPivots: THREE.Group[] = [];

  const eyeDarkMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#10141a',
      roughness: 0.06,
      metalness: 0.12,
      clearcoat: 1.0,
    }),
  );
  const eyeAmberMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#e59918',
      emissive: new THREE.Color('#7a4408'),
      emissiveIntensity: 0.4,
      roughness: 0.08,
      metalness: 0.16,
      clearcoat: 1.0,
    }),
  );
  const collarGoldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#d4a246', roughness: 0.28, metalness: 0.85 }),
  );
  const catchlightMat = trackMat(new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  const socketRimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.72, metalness: 0.05 }),
  );

  const addEyes = (
    parent: THREE.Group,
    x: number,
    y: number,
    z: number,
    radius: number,
    mat: THREE.Material,
  ) => {
    const geo = trackGeo(new THREE.SphereGeometry(radius, 12, 10));
    const socketGeo = trackGeo(new THREE.SphereGeometry(radius * 1.18, 10, 8));
    const glintGeo = trackGeo(new THREE.SphereGeometry(radius * 0.28, 8, 6));
    for (const s of [-1, 1]) {
      const socket = new THREE.Mesh(socketGeo, socketRimMat);
      socket.position.set(s * x, y, z - radius * 0.24);
      parent.add(socket);

      const eye = new THREE.Mesh(geo, mat);
      eye.position.set(s * x, y, z);
      parent.add(eye);

      const glint = new THREE.Mesh(glintGeo, catchlightMat);
      glint.position.set(s * x + radius * 0.24, y + radius * 0.28, z + radius * 0.84);
      parent.add(glint);
    }
  };

  if (petId === 'dragon') {
    // 1. EMBER DRAKE — Armored Realistic Dragon (Kept per user preference, ~0.52m tall)
    const scaleTex = trackTex(createPetCoatTexture('scales'));
    const wingTex = trackTex(createDragonWingTexture());
    const bodyMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#9ad8c4', map: scaleTex, roughness: 0.34, metalness: 0.3 }),
    );
    const bellyMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#d4a668', roughness: 0.56, metalness: 0.16 }),
    );
    const hornMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#e6dcc5', roughness: 0.32, metalness: 0.16 }),
    );
    const wingMembraneMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#f2c4b3',
        map: wingTex,
        emissive: new THREE.Color('#6b2410'),
        emissiveIntensity: 0.36,
        roughness: 0.56,
        metalness: 0.06,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.96,
      }),
    );

    const torso = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.115, 0.28, 10, 14)), bodyMat);
    torso.rotation.x = Math.PI / 2;
    torso.position.set(0, 0.24, 0);
    bodyPivot.add(torso);

    const belly = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.088, 0.24, 8, 12)), bellyMat);
    belly.rotation.x = Math.PI / 2;
    belly.position.set(0, 0.20, 0.01);
    bodyPivot.add(belly);

    const spineGeo = trackGeo(new THREE.ConeGeometry(0.018, 0.068, 5));
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Mesh(spineGeo, hornMat);
      sp.position.set(0, 0.355 - i * 0.008, 0.13 - i * 0.055);
      sp.rotation.x = -0.35;
      bodyPivot.add(sp);
    }

    const neck = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.062, 0.14, 8, 10)), bodyMat);
    neck.position.set(0, 0.34, 0.18);
    neck.rotation.x = 0.42;
    bodyPivot.add(neck);

    headPivot.position.set(0, 0.43, 0.24);
    bodyPivot.add(headPivot);

    const skull = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.082, 14, 12)), bodyMat);
    skull.scale.set(0.92, 0.84, 1.18);
    headPivot.add(skull);

    const snout = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.044, 0.086, 8, 12)), bodyMat);
    snout.rotation.x = Math.PI / 2 + 0.08;
    snout.scale.set(1.06, 1.0, 0.78);
    snout.position.set(0, -0.008, 0.105);
    headPivot.add(snout);

    const lowerJaw = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.032, 0.072, 6, 10)), bellyMat);
    lowerJaw.rotation.x = Math.PI / 2;
    lowerJaw.scale.set(1.0, 1.0, 0.62);
    lowerJaw.position.set(0, -0.042, 0.095);
    headPivot.add(lowerJaw);

    const browGeo = trackGeo(new THREE.CapsuleGeometry(0.014, 0.048, 4, 8));
    const hornGeo = trackGeo(new THREE.ConeGeometry(0.019, 0.14, 8));
    for (const s of [-1, 1]) {
      const brow = new THREE.Mesh(browGeo, hornMat);
      brow.position.set(s * 0.046, 0.042, 0.045);
      brow.rotation.set(Math.PI / 2 - 0.18, s * 0.25, 0);
      headPivot.add(brow);
      const horn = new THREE.Mesh(hornGeo, hornMat);
      horn.position.set(s * 0.048, 0.072, -0.052);
      horn.rotation.set(-0.96, 0, s * -0.28);
      headPivot.add(horn);
    }
    addEyes(headPivot, 0.054, 0.016, 0.068, 0.018, eyeAmberMat);

    const collarBand = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.076, 0.01, 6, 18)), collarGoldMat);
    collarBand.rotation.x = Math.PI / 2 - 0.35;
    collarBand.position.set(0, 0.31, 0.16);
    bodyPivot.add(collarBand);

    const legGeo = trackGeo(new THREE.CapsuleGeometry(0.036, 0.13, 6, 8));
    const pawGeo = trackGeo(new THREE.SphereGeometry(0.042, 8, 6));
    for (const [lx, lz] of [[-0.095, 0.12], [0.095, 0.12], [-0.10, -0.13], [0.10, -0.13]]) {
      const lp = new THREE.Group();
      lp.position.set(lx, 0.19, lz);
      const leg = new THREE.Mesh(legGeo, bodyMat);
      leg.position.y = -0.085;
      lp.add(leg);
      const paw = new THREE.Mesh(pawGeo, hornMat);
      paw.scale.set(1.0, 0.55, 1.35);
      paw.position.set(0, -0.165, 0.02);
      lp.add(paw);
      bodyPivot.add(lp);
      legPivots.push(lp);
    }

    const innerMemShape = new THREE.Shape();
    innerMemShape.moveTo(0, 0);
    innerMemShape.quadraticCurveTo(0.09, 0.09, 0.17, 0.10);
    innerMemShape.lineTo(0.18, -0.09);
    innerMemShape.quadraticCurveTo(0.09, -0.05, 0, -0.11);
    innerMemShape.closePath();
    const innerMemGeo = trackGeo(new THREE.ShapeGeometry(innerMemShape, 6));

    const outerMemShape = new THREE.Shape();
    outerMemShape.moveTo(0, 0.10);
    outerMemShape.quadraticCurveTo(0.14, 0.16, 0.28, 0.04);
    outerMemShape.quadraticCurveTo(0.18, -0.01, 0.16, -0.11);
    outerMemShape.quadraticCurveTo(0.09, -0.04, 0.05, -0.14);
    outerMemShape.quadraticCurveTo(0.02, -0.08, 0, -0.09);
    outerMemShape.closePath();
    const outerMemGeo = trackGeo(new THREE.ShapeGeometry(outerMemShape, 8));

    const innerBoneGeo = trackGeo(new THREE.CapsuleGeometry(0.016, 0.17, 6, 8));
    const sparLongGeo = trackGeo(new THREE.CylinderGeometry(0.005, 0.011, 0.26, 6));
    const sparMidGeo = trackGeo(new THREE.CylinderGeometry(0.004, 0.009, 0.21, 6));

    for (const s of [-1, 1]) {
      const wpInner = new THREE.Group();
      wpInner.position.set(s * 0.088, 0.30, 0.04);
      const humerus = new THREE.Mesh(innerBoneGeo, bodyMat);
      humerus.rotation.z = s * -1.08;
      humerus.position.set(s * 0.09, 0.05, 0);
      wpInner.add(humerus);
      const innerMem = new THREE.Mesh(innerMemGeo, wingMembraneMat);
      innerMem.scale.x = s;
      innerMem.rotation.x = -0.18;
      wpInner.add(innerMem);

      const wpOuter = new THREE.Group();
      wpOuter.position.set(s * 0.17, 0.0, 0.0);
      const spar1 = new THREE.Mesh(sparLongGeo, bodyMat);
      spar1.position.set(s * 0.14, 0.075, 0);
      spar1.rotation.z = s * -1.78;
      wpOuter.add(spar1);
      const spar2 = new THREE.Mesh(sparMidGeo, bodyMat);
      spar2.position.set(s * 0.09, 0.0, -0.005);
      spar2.rotation.z = s * -2.28;
      wpOuter.add(spar2);
      const outerMem = new THREE.Mesh(outerMemGeo, wingMembraneMat);
      outerMem.scale.x = s;
      outerMem.rotation.x = -0.14;
      wpOuter.add(outerMem);

      wpInner.add(wpOuter);
      bodyPivot.add(wpInner);
      if (s === -1) {
        wingLeftPivot = wpInner;
        wingLeftOuterPivot = wpOuter;
      } else {
        wingRightPivot = wpInner;
        wingRightOuterPivot = wpOuter;
      }
    }

    tailPivot.position.set(0, 0.22, -0.20);
    bodyPivot.add(tailPivot);
    const tailSeg1 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.065, 0.42, 9)), bodyMat);
    tailSeg1.rotation.x = -Math.PI / 2 - 0.18;
    tailSeg1.position.set(0, -0.02, -0.20);
    tailPivot.add(tailSeg1);
    const spade = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.048, 0)), hornMat);
    spade.scale.set(1.15, 0.35, 1.65);
    spade.position.set(0, -0.05, -0.42);
    tailPivot.add(spade);
    root.scale.setScalar(1.14);
  } else if (petId === 'lion') {
    // 2. ATLAS LION — Realistic Heroic ADULT Male Lion (~0.68m tall, muscular build & thick sculpted mane!)
    const lionTex = trackTex(createPetCoatTexture('lion_fur'));
    const coatMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#d8a65a', map: lionTex, roughness: 0.72, metalness: 0.04 }),
    );
    const maneDarkMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#452814', roughness: 0.90, metalness: 0.03 }),
    );
    const maneMidMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#6b3f1e', roughness: 0.86, metalness: 0.03 }),
    );
    const muzzleMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#eedab0', roughness: 0.78, metalness: 0.02 }),
    );
    const noseMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#1d1614', roughness: 0.38, metalness: 0.12 }),
    );

    // Muscular wide feline barrel chest & tapered athletic waist/hindquarters
    const ribcage = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.145, 0.24, 12, 16)), coatMat);
    ribcage.rotation.x = Math.PI / 2;
    ribcage.position.set(0, 0.39, 0.10);
    bodyPivot.add(ribcage);

    const waist = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.118, 0.24, 10, 14)), coatMat);
    waist.rotation.x = Math.PI / 2;
    waist.position.set(0, 0.37, -0.14);
    bodyPivot.add(waist);

    // Sculpted Shoulder Blades
    const shGeo = trackGeo(new THREE.SphereGeometry(0.095, 12, 10));
    for (const s of [-1, 1]) {
      const sh = new THREE.Mesh(shGeo, coatMat);
      sh.scale.set(0.82, 1.18, 1.05);
      sh.position.set(s * 0.105, 0.42, 0.18);
      bodyPivot.add(sh);
    }

    // Thick layered shoulder cape mane
    const capeGeo = trackGeo(new THREE.ConeGeometry(0.155, 0.28, 10));
    const capeMane = new THREE.Mesh(capeGeo, maneDarkMat);
    capeMane.rotation.x = -Math.PI * 0.56;
    capeMane.position.set(0, 0.45, 0.12);
    bodyPivot.add(capeMane);

    headPivot.position.set(0, 0.49, 0.29);
    bodyPivot.add(headPivot);

    // Dense 3-ring realistic adult lion mane (inner chestnut crown, outer espresso ruff, deep chest bib)
    const lockGeo = trackGeo(new THREE.ConeGeometry(0.062, 0.16, 7));
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const lock = new THREE.Mesh(lockGeo, i % 2 === 0 ? maneDarkMat : maneMidMat);
      lock.position.set(Math.cos(a) * 0.112, Math.sin(a) * 0.114 - 0.01, -0.025);
      lock.rotation.z = a - Math.PI / 2;
      lock.rotation.x = -0.32;
      headPivot.add(lock);
    }
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const innerLock = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.062, 8, 8)), maneMidMat);
      innerLock.scale.set(0.95, 1.25, 1.15);
      innerLock.position.set(Math.cos(a) * 0.092, Math.sin(a) * 0.094, 0.018);
      headPivot.add(innerLock);
    }
    const chestBib = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.125, 0.26, 10)), maneDarkMat);
    chestBib.rotation.x = Math.PI + 0.14;
    chestBib.position.set(0, -0.14, -0.01);
    headPivot.add(chestBib);

    // Broad regal feline cranium, defined brow, heavy muzzle & black lion nose
    const skull = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.098, 14, 12)), coatMat);
    skull.scale.set(1.06, 0.94, 1.12);
    skull.position.set(0, 0.01, 0.045);
    headPivot.add(skull);

    const snout = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.092, 0.072, 0.118)), muzzleMat);
    snout.position.set(0, -0.024, 0.132);
    headPivot.add(snout);

    const lowerChin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.068, 0.032, 0.088)), coatMat);
    lowerChin.position.set(0, -0.066, 0.124);
    headPivot.add(lowerChin);

    const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.026, 10, 8)), noseMat);
    nose.scale.set(1.32, 0.72, 0.85);
    nose.position.set(0, 0.0, 0.188);
    headPivot.add(nose);

    // Dark-backed rounded adult ears tucked into mane
    const earGeo = trackGeo(new THREE.SphereGeometry(0.032, 10, 8));
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(earGeo, maneDarkMat);
      ear.scale.set(1.0, 1.0, 0.55);
      ear.position.set(s * 0.078, 0.098, 0.018);
      headPivot.add(ear);
    }
    addEyes(headPivot, 0.046, 0.024, 0.126, 0.017, eyeAmberMat);

    // 4 Powerful Adult Legs (upper muscular thigh/humerus + forearm + large padded paws)
    const upperLegGeo = trackGeo(new THREE.CapsuleGeometry(0.048, 0.16, 8, 10));
    const lowerLegGeo = trackGeo(new THREE.CapsuleGeometry(0.036, 0.17, 8, 10));
    const pawGeo = trackGeo(new THREE.SphereGeometry(0.052, 10, 8));
    for (const [lx, lz] of [[-0.105, 0.19], [0.105, 0.19], [-0.11, -0.22], [0.11, -0.22]]) {
      const lp = new THREE.Group();
      lp.position.set(lx, 0.34, lz);
      const upper = new THREE.Mesh(upperLegGeo, coatMat);
      upper.position.y = -0.09;
      lp.add(upper);
      const lower = new THREE.Mesh(lowerLegGeo, coatMat);
      lower.position.y = -0.22;
      lp.add(lower);
      const paw = new THREE.Mesh(pawGeo, muzzleMat);
      paw.scale.set(1.06, 0.58, 1.32);
      paw.position.set(0, -0.315, 0.022);
      lp.add(paw);
      bodyPivot.add(lp);
      legPivots.push(lp);
    }

    // Long powerful tail + dark espresso tuft
    tailPivot.position.set(0, 0.38, -0.29);
    bodyPivot.add(tailPivot);
    const tailShaft = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.021, 0.38, 6, 10)), coatMat);
    tailShaft.position.set(0, -0.06, -0.18);
    tailShaft.rotation.x = Math.PI / 2 - 0.36;
    tailPivot.add(tailShaft);
    const tuft = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.048, 0.125, 9)), maneDarkMat);
    tuft.rotation.x = -Math.PI / 2 - 0.36;
    tuft.position.set(0, -0.12, -0.39);
    tailPivot.add(tuft);
    root.scale.setScalar(1.04);
  } else if (petId === 'phoenix') {
    // 3. SOLAR CHICK — Redesigned Realistic Feathered Chick (~0.42m tall with layered wing feathers!)
    const featherTex = trackTex(createPetCoatTexture('chick_feather'));
    const bodyMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#f6d26a', map: featherTex, roughness: 0.78, metalness: 0.04 }),
    );
    const breastMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#fbe9a2', roughness: 0.84, metalness: 0.02 }),
    );
    const wingTipMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#c47420', roughness: 0.68, metalness: 0.06 }),
    );
    const combMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#dc452c', roughness: 0.56, metalness: 0.06 }),
    );
    const beakMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#d98a2b', roughness: 0.36, metalness: 0.1 }),
    );

    // Realistic plump oval bird body + soft feathered neck/breast contour
    const torso = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.118, 16, 14)), bodyMat);
    torso.scale.set(0.92, 0.96, 1.24);
    torso.position.set(0, 0.22, -0.01);
    bodyPivot.add(torso);

    const breast = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.094, 14, 12)), breastMat);
    breast.scale.set(0.94, 1.02, 1.05);
    breast.position.set(0, 0.22, 0.072);
    bodyPivot.add(breast);

    const neck = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.068, 0.07, 8, 12)), bodyMat);
    neck.position.set(0, 0.31, 0.075);
    neck.rotation.x = 0.28;
    bodyPivot.add(neck);

    headPivot.position.set(0, 0.37, 0.098);
    bodyPivot.add(headPivot);

    const skull = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.072, 14, 12)), bodyMat);
    skull.scale.set(0.96, 0.94, 1.06);
    headPivot.add(skull);

    // Two-part realistic tapered beak
    const upperBeak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.022, 0.074, 8)), beakMat);
    upperBeak.rotation.x = Math.PI / 2 + 0.18;
    upperBeak.scale.set(0.86, 1.0, 0.68);
    upperBeak.position.set(0, -0.008, 0.088);
    headPivot.add(upperBeak);
    const lowerBeak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.015, 0.056, 7)), beakMat);
    lowerBeak.rotation.x = Math.PI / 2 + 0.06;
    lowerBeak.scale.set(0.82, 1.0, 0.56);
    lowerBeak.position.set(0, -0.024, 0.078);
    headPivot.add(lowerBeak);

    // Sculpted layered crown comb / feathered head tuft
    for (let i = 0; i < 3; i++) {
      const tuft = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.014, 0.032 - i * 0.006, 6, 8)), combMat);
      tuft.position.set(0, 0.072 - i * 0.006, 0.012 - i * 0.024);
      tuft.rotation.x = -0.35 - i * 0.18;
      headPivot.add(tuft);
    }
    addEyes(headPivot, 0.048, 0.014, 0.048, 0.014, eyeDarkMat);

    // Layered multi-feather articulated wings (coverts + secondary + primary wing feathers!)
    const fGeo = trackGeo(new THREE.CapsuleGeometry(0.019, 0.125, 5, 8));
    for (const s of [-1, 1]) {
      const wp = new THREE.Group();
      wp.position.set(s * 0.098, 0.24, 0.02);

      const covert = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.058, 10, 8)), bodyMat);
      covert.scale.set(0.45, 0.92, 1.45);
      covert.position.set(s * 0.012, 0.01, -0.02);
      wp.add(covert);

      for (let f = 0; f < 5; f++) {
        const feather = new THREE.Mesh(fGeo, f >= 3 ? wingTipMat : bodyMat);
        feather.scale.set(0.65, 0.96 + f * 0.05, 0.28);
        feather.position.set(s * (0.024 + f * 0.014), -0.018 - f * 0.008, -0.018 - f * 0.022);
        feather.rotation.z = s * (-0.42 - f * 0.12);
        feather.rotation.x = -0.38 - f * 0.08;
        wp.add(feather);
      }
      bodyPivot.add(wp);
      if (s === -1) wingLeftPivot = wp;
      else wingRightPivot = wp;
    }

    // Layered feathered tail fan
    tailPivot.position.set(0, 0.22, -0.145);
    bodyPivot.add(tailPivot);
    const tailFGeo = trackGeo(new THREE.CapsuleGeometry(0.018, 0.12, 5, 8));
    for (let i = -2; i <= 2; i++) {
      const tf = new THREE.Mesh(tailFGeo, Math.abs(i) === 2 ? wingTipMat : bodyMat);
      tf.scale.set(0.85, 1.0, 0.28);
      tf.position.set(i * 0.022, 0.03, -0.068);
      tf.rotation.x = -Math.PI / 2 + 0.45;
      tf.rotation.z = i * -0.18;
      tailPivot.add(tf);
    }

    // Realistic bird legs + 3 forward splayed toes + rear hallux
    const legGeo = trackGeo(new THREE.CylinderGeometry(0.012, 0.01, 0.135, 8));
    const toeGeo = trackGeo(new THREE.CapsuleGeometry(0.006, 0.048, 4, 6));
    for (const lx of [-0.048, 0.048]) {
      const lp = new THREE.Group();
      lp.position.set(lx, 0.13, 0.01);
      const leg = new THREE.Mesh(legGeo, beakMat);
      leg.position.y = -0.06;
      lp.add(leg);
      for (const ang of [-0.45, 0, 0.45]) {
        const toe = new THREE.Mesh(toeGeo, beakMat);
        toe.rotation.x = Math.PI / 2;
        toe.rotation.z = ang;
        toe.position.set(Math.sin(ang) * 0.024, -0.124, Math.cos(ang) * 0.028);
        lp.add(toe);
      }
      bodyPivot.add(lp);
      legPivots.push(lp);
    }
    root.scale.setScalar(1.08);
  } else if (petId === 'kappa') {
    // 4. RIVER KAPPA — Japanese Folklore River Spirit (~0.56m tall)
    const shellTex = trackTex(createPetCoatTexture('kappa_shell'));
    const skinTex = trackTex(createPetCoatTexture('kappa_skin'));
    const skinMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#8ad492', map: skinTex, roughness: 0.48, metalness: 0.06 }),
    );
    const bellyMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#d7c982', roughness: 0.65, metalness: 0.04 }),
    );
    const shellMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#6b9e66', map: shellTex, roughness: 0.42, metalness: 0.16 }),
    );
    const rimMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#e6d8ad', roughness: 0.52, metalness: 0.08 }),
    );
    const waterMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#22d3ee',
        emissive: new THREE.Color('#0891b2'),
        emissiveIntensity: 0.45,
        roughness: 0.08,
        metalness: 0.12,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.88,
      }),
    );
    const hairMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#1b2b20', roughness: 0.82, metalness: 0.04 }),
    );
    const beakMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#d8a642', roughness: 0.36, metalness: 0.1 }),
    );

    const torso = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.115, 0.18, 10, 14)), skinMat);
    torso.position.set(0, 0.25, 0);
    bodyPivot.add(torso);

    const belly = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.105, 12, 10)), bellyMat);
    belly.scale.set(0.92, 1.15, 0.58);
    belly.position.set(0, 0.24, 0.072);
    bodyPivot.add(belly);

    // Sculpted hexagonal river-turtle carapace shell + pale rim
    const shell = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.145, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58)), shellMat);
    shell.rotation.x = -Math.PI / 2;
    shell.scale.set(0.94, 1.18, 0.68);
    shell.position.set(0, 0.27, -0.045);
    bodyPivot.add(shell);

    const shellRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.132, 0.018, 8, 18)), rimMat);
    shellRim.scale.set(0.96, 1.24, 1.0);
    shellRim.position.set(0, 0.27, -0.088);
    bodyPivot.add(shellRim);

    // Head with iconic Japanese water dish crown + bobbed dark hair fringe + duck beak
    headPivot.position.set(0, 0.44, 0.015);
    bodyPivot.add(headPivot);

    const skull = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.098, 14, 12)), skinMat);
    skull.scale.set(1.06, 0.88, 1.0);
    headPivot.add(skull);

    // Signature recessed water dish (Sara)
    const dishRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.068, 0.014, 8, 18)), rimMat);
    dishRim.rotation.x = Math.PI / 2;
    dishRim.position.set(0, 0.078, 0);
    headPivot.add(dishRim);

    const waterPool = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.062, 16)), waterMat);
    waterPool.rotation.x = -Math.PI / 2;
    waterPool.position.set(0, 0.076, 0);
    headPivot.add(waterPool);

    // Surrounding dark river-spirit hair fringe
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const strand = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.022, 0.075, 5)), hairMat);
      strand.position.set(Math.cos(a) * 0.086, 0.048, Math.sin(a) * 0.084);
      strand.rotation.x = Math.PI + Math.sin(a) * 0.25;
      strand.rotation.z = -Math.cos(a) * 0.25;
      headPivot.add(strand);
    }

    const beak = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.042, 0.082, 8)), beakMat);
    beak.rotation.x = Math.PI / 2 + 0.12;
    beak.scale.set(1.18, 1.0, 0.52);
    beak.position.set(0, -0.015, 0.098);
    headPivot.add(beak);
    addEyes(headPivot, 0.046, 0.018, 0.078, 0.016, eyeDarkMat);

    // 2 Webbed Arms + 2 Webbed Feet
    const armGeo = trackGeo(new THREE.CapsuleGeometry(0.028, 0.13, 6, 8));
    const handGeo = trackGeo(new THREE.BoxGeometry(0.062, 0.02, 0.072));
    for (const s of [-1, 1]) {
      const arm = new THREE.Mesh(armGeo, skinMat);
      arm.position.set(s * 0.145, 0.26, 0.02);
      arm.rotation.z = s * 0.52;
      bodyPivot.add(arm);
      const hand = new THREE.Mesh(handGeo, beakMat);
      hand.position.set(s * 0.195, 0.18, 0.045);
      bodyPivot.add(hand);
    }
    const legGeo = trackGeo(new THREE.CapsuleGeometry(0.032, 0.095, 6, 8));
    const footGeo = trackGeo(new THREE.BoxGeometry(0.072, 0.02, 0.115));
    for (const lx of [-0.068, 0.068]) {
      const lp = new THREE.Group();
      lp.position.set(lx, 0.14, 0.01);
      const leg = new THREE.Mesh(legGeo, skinMat);
      leg.position.y = -0.055;
      lp.add(leg);
      const foot = new THREE.Mesh(footGeo, beakMat);
      foot.position.set(0, -0.125, 0.032);
      lp.add(foot);
      bodyPivot.add(lp);
      legPivots.push(lp);
    }
    root.scale.setScalar(1.06);
  } else if (petId === 'snake') {
    // 5. KING COBRA — Sculpted Hooded Spectacled Cobra (~0.66m alert rearing stance)
    const cobraTex = trackTex(createPetCoatTexture('viper_scales'));
    const hoodBackTex = trackTex(createPetCoatTexture('cobra_hood_back'));
    const hoodFrontTex = trackTex(createPetCoatTexture('cobra_hood_front'));
    if (cobraTex) cobraTex.repeat.set(1.4, 3.6);

    const scaleMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#c9b88c',
        map: cobraTex,
        roughness: 0.34,
        metalness: 0.16,
      }),
    );
    const hoodBackMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#e5d4ae',
        map: hoodBackTex,
        roughness: 0.38,
        metalness: 0.12,
        side: THREE.DoubleSide,
      }),
    );
    const hoodFrontMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#f2e4c2',
        map: hoodFrontTex,
        roughness: 0.44,
        metalness: 0.08,
        side: THREE.DoubleSide,
      }),
    );
    const bellyMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#e5d3a2', roughness: 0.48, metalness: 0.06 }),
    );
    const fangMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.18, metalness: 0.12 }),
    );
    const mouthMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#45141a', roughness: 0.45, metalness: 0.05 }),
    );
    const tongueMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#dc2626',
        emissive: '#7f1d1d',
        emissiveIntensity: 0.42,
        roughness: 0.28,
      }),
    );
    const slitMat = trackMat(new THREE.MeshBasicMaterial({ color: '#09090b' }));

    // Continuous tapered coiled ground base using helical CatmullRomCurve3 (flush at y=0!)
    const coilPoints: THREE.Vector3[] = [];
    const totalPts = 42;
    for (let i = 0; i <= totalPts; i++) {
      const t = i / totalPts; // 0 = outer tail end, 1 = rising neck base
      const angle = t * Math.PI * 3.15 + 0.35;
      const radius = THREE.MathUtils.lerp(0.245, 0.055, Math.pow(t, 0.85));
      const y = t < 0.62 ? 0.036 + t * 0.038 : 0.06 + (t - 0.62) * 0.25;
      coilPoints.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius));
    }
    const coilCurve = new THREE.CatmullRomCurve3(coilPoints);
    const coilGeo = trackGeo(new THREE.TubeGeometry(coilCurve, 56, 0.036, 12, false));
    // Smoothly taper tube radius from slim outer tail to muscular rearing trunk
    const cPos = coilGeo.attributes.position;
    const centerPt = new THREE.Vector3();
    const vtx = new THREE.Vector3();
    const radialSegs = 12;
    const tubSegs = 56;
    for (let s = 0; s <= tubSegs; s++) {
      const u = s / tubSegs;
      coilCurve.getPointAt(u, centerPt);
      const scaleR = THREE.MathUtils.lerp(0.28, 1.18, Math.pow(u, 0.72));
      for (let r = 0; r <= radialSegs; r++) {
        const idx = s * (radialSegs + 1) + r;
        vtx.fromBufferAttribute(cPos, idx).sub(centerPt).multiplyScalar(scaleR).add(centerPt);
        // Flatten underside very slightly against ground plane for grounded weight
        if (u < 0.68 && vtx.y < 0.004) vtx.y = 0.004;
        cPos.setXYZ(idx, vtx.x, vtx.y, vtx.z);
      }
    }
    coilGeo.computeVertexNormals();
    const coilMesh = new THREE.Mesh(coilGeo, scaleMat);
    bodyPivot.add(coilMesh);

    // Rising articulated S-curve cobra spine with wide curved cream ventral scutes
    const baseRisePos = coilCurve.getPointAt(1);
    let parentSeg: THREE.Group = bodyPivot;
    const segSpecs = [
      { r: 0.042, h: 0.072, zOff: -0.014, xTilt: -0.22 },
      { r: 0.040, h: 0.074, zOff: -0.008, xTilt: -0.14 },
      { r: 0.039, h: 0.078, zOff: 0.004, xTilt: 0.08 },
      { r: 0.038, h: 0.082, zOff: 0.016, xTilt: 0.16 },
      { r: 0.036, h: 0.072, zOff: 0.016, xTilt: 0.10 },
      { r: 0.032, h: 0.060, zOff: 0.012, xTilt: -0.04 },
    ];
    for (let i = 0; i < segSpecs.length; i++) {
      const sp = segSpecs[i];
      const seg = new THREE.Group();
      if (i === 0) {
        seg.position.set(baseRisePos.x * 0.45, Math.max(0.14, baseRisePos.y), baseRisePos.z * 0.45);
      } else {
        seg.position.set(0, sp.h * 0.78, sp.zOff);
      }
      seg.rotation.x = sp.xTilt;

      const trunk = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(sp.r, sp.h * 0.72, 10, 14)),
        scaleMat,
      );
      trunk.scale.set(1.06, 1.0, 0.88);
      seg.add(trunk);

      // Curved pale-cream ventral belly plate facing forward (+Z)
      const ventral = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(sp.r * 0.96, sp.r * 0.99, sp.h * 1.15, 10, 1, false, -0.78, 1.56)),
        bellyMat,
      );
      ventral.position.z = sp.r * 0.14;
      seg.add(ventral);

      // Mount iconic flared Spectacled Cobra Hood on upper neck segment 3!
      if (i === 3) {
        cobraHoodGroup = new THREE.Group();
        cobraHoodGroup.position.set(0, 0.025, -0.01);

        const hoodShape = new THREE.Shape();
        hoodShape.moveTo(0, -0.145);
        hoodShape.bezierCurveTo(0.088, -0.115, 0.158, -0.025, 0.162, 0.055);
        hoodShape.bezierCurveTo(0.164, 0.118, 0.106, 0.168, 0.0, 0.172);
        hoodShape.bezierCurveTo(-0.106, 0.168, -0.164, 0.118, -0.162, 0.055);
        hoodShape.bezierCurveTo(-0.158, -0.025, -0.088, -0.115, 0, -0.145);
        hoodShape.closePath();

        // Dorsal flared hood plate with crisp twin Spectacle markings on back (-Z)
        const hoodBackGeo = normalizeShapeUVs(
          trackGeo(
            new THREE.ExtrudeGeometry(hoodShape, {
              depth: 0.014,
              bevelEnabled: true,
              bevelThickness: 0.008,
              bevelSize: 0.007,
              bevelSegments: 2,
              curveSegments: 16,
            }),
          ),
        );
        // Gently dish the hood forward around the cobra's throat for authentic 3D volume
        const hbPos = hoodBackGeo.attributes.position;
        for (let k = 0; k < hbPos.count; k++) {
          const hx = hbPos.getX(k);
          const hy = hbPos.getY(k);
          const hz = hbPos.getZ(k);
          const cupForward = (hx * hx) * 1.45 - Math.max(0, hy) * 0.08;
          hbPos.setZ(k, hz + cupForward);
        }
        hoodBackGeo.computeVertexNormals();
        const hoodBackMesh = new THREE.Mesh(hoodBackGeo, hoodBackMat);
        hoodBackMesh.position.set(0, 0.01, -0.022);
        cobraHoodGroup.add(hoodBackMesh);

        // Cream/banded throat shield slightly proud on the front face (+Z)
        const frontShape = new THREE.Shape();
        frontShape.moveTo(0, -0.138);
        frontShape.bezierCurveTo(0.082, -0.108, 0.148, -0.022, 0.152, 0.052);
        frontShape.bezierCurveTo(0.154, 0.110, 0.098, 0.158, 0.0, 0.162);
        frontShape.bezierCurveTo(-0.098, 0.158, -0.154, 0.110, -0.152, 0.052);
        frontShape.bezierCurveTo(-0.148, -0.022, -0.082, -0.108, 0, -0.138);
        frontShape.closePath();

        const hoodFrontGeo = normalizeShapeUVs(trackGeo(new THREE.ShapeGeometry(frontShape, 18)));
        const hfPos = hoodFrontGeo.attributes.position;
        for (let k = 0; k < hfPos.count; k++) {
          const hx = hfPos.getX(k);
          const hy = hfPos.getY(k);
          const cupForward = (hx * hx) * 1.45 - Math.max(0, hy) * 0.08;
          hfPos.setZ(k, cupForward + 0.017);
        }
        hoodFrontGeo.computeVertexNormals();
        const hoodFrontMesh = new THREE.Mesh(hoodFrontGeo, hoodFrontMat);
        hoodFrontMesh.position.set(0, 0.01, -0.014);
        cobraHoodGroup.add(hoodFrontMesh);

        // Subtle flared lateral rib ridges giving organic muscular definition
        for (const s of [-1, 1]) {
          for (let r = 0; r < 3; r++) {
            const rib = new THREE.Mesh(
              trackGeo(new THREE.CapsuleGeometry(0.008, 0.095 - r * 0.012, 4, 6)),
              scaleMat,
            );
            rib.position.set(s * (0.072 + r * 0.016), 0.022 + (r - 1) * 0.036, 0.004 + r * 0.003);
            rib.rotation.z = s * (-1.12 + r * 0.28);
            cobraHoodGroup.add(rib);
          }
        }

        seg.add(cobraHoodGroup);
      }

      parentSeg.add(seg);
      snakeSegments.push(seg);
      parentSeg = seg;
    }

    // Broad, flat-crowned regal King Cobra head with supraorbital brow shields, nostrils, fangs & forked tongue
    headPivot.position.set(0, 0.056, 0.022);
    parentSeg.add(headPivot);

    const cranium = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.054, 14, 12)), scaleMat);
    cranium.scale.set(1.16, 0.68, 1.32);
    cranium.position.set(0, 0.006, 0.036);
    headPivot.add(cranium);

    // Broad flat-topped snout shield (cobra profile is sturdy & rounded, not a sharp needle cone!)
    const snout = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.038, 0.068, 8, 12)), scaleMat);
    snout.rotation.x = Math.PI / 2;
    snout.scale.set(1.18, 1.0, 0.54);
    snout.position.set(0, 0.004, 0.092);
    headPivot.add(snout);

    // Sculpted overhanging supraorbital brow shields for fierce alert stare
    const browGeo = trackGeo(new THREE.CapsuleGeometry(0.012, 0.044, 6, 8));
    const nostrilGeo = trackGeo(new THREE.SphereGeometry(0.0055, 6, 6));
    for (const s of [-1, 1]) {
      const brow = new THREE.Mesh(browGeo, scaleMat);
      brow.rotation.x = Math.PI / 2 + 0.14;
      brow.rotation.z = s * 0.18;
      brow.position.set(s * 0.039, 0.022, 0.062);
      headPivot.add(brow);

      const nostril = new THREE.Mesh(nostrilGeo, slitMat);
      nostril.position.set(s * 0.022, 0.008, 0.132);
      headPivot.add(nostril);
    }

    // Dark mouth cavity + hinged lower ivory jaw
    const mouthCavity = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.056, 0.018, 0.088)), mouthMat);
    mouthCavity.position.set(0, -0.012, 0.084);
    headPivot.add(mouthCavity);

    const lowerJaw = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.028, 0.064, 8, 10)), bellyMat);
    lowerJaw.rotation.x = Math.PI / 2 - 0.16;
    lowerJaw.scale.set(1.18, 1.0, 0.42);
    lowerJaw.position.set(0, -0.024, 0.084);
    headPivot.add(lowerJaw);

    // Twin gleaming curved ivory venom fangs!
    const fangGeo = trackGeo(new THREE.ConeGeometry(0.006, 0.026, 7));
    for (const s of [-1, 1]) {
      const fang = new THREE.Mesh(fangGeo, fangMat);
      fang.rotation.x = Math.PI + 0.22;
      fang.position.set(s * 0.019, -0.014, 0.118);
      headPivot.add(fang);
    }

    // Fierce amber eyes with vertical dark slit pupils
    addEyes(headPivot, 0.041, 0.010, 0.066, 0.0125, eyeAmberMat);
    const pupilGeo = trackGeo(new THREE.CapsuleGeometry(0.0022, 0.012, 4, 6));
    for (const s of [-1, 1]) {
      const pupil = new THREE.Mesh(pupilGeo, slitMat);
      pupil.position.set(s * 0.041, 0.010, 0.077);
      headPivot.add(pupil);
    }

    // Animated flicking forked crimson tongue
    forkedTongue = new THREE.Group();
    forkedTongue.position.set(0, -0.014, 0.128);
    const stem = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.006, 0.003, 0.074)), tongueMat);
    stem.position.z = 0.036;
    forkedTongue.add(stem);
    for (const s of [-1, 1]) {
      const tip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.0045, 0.003, 0.032)), tongueMat);
      tip.position.set(s * 0.012, 0, 0.082);
      tip.rotation.y = s * 0.44;
      forkedTongue.add(tip);
    }
    headPivot.add(forkedTongue);

    // Subtle alert tail tip emerging at outer coil edge
    const tailAnchor = coilCurve.getPointAt(0);
    tailPivot.position.set(tailAnchor.x, 0.018, tailAnchor.z);
    bodyPivot.add(tailPivot);
    const tailTip = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.013, 0.14, 8)), scaleMat);
    tailTip.rotation.x = -Math.PI / 2;
    tailTip.rotation.z = 0.45;
    tailTip.position.set(0.02, 0, -0.055);
    tailPivot.add(tailTip);

    root.scale.setScalar(1.08);
  } else if (petId === 'butterfly') {
    // 6. BLUE MORPHO BUTTERFLY — Iridescent Dorsal + Bark-Brown Eyespot Underside (~0.54m wingspan)
    const wingTopTex = trackTex(createPetCoatTexture('morpho_wing'));
    const wingUnderTex = trackTex(createPetCoatTexture('morpho_wing_under'));

    const wingTopMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#e0f2fe',
        map: wingTopTex,
        emissive: new THREE.Color('#0284c7'),
        emissiveIntensity: 0.34,
        roughness: 0.22,
        metalness: 0.62,
        clearcoat: 0.9,
        iridescence: 0.72,
        iridescenceIOR: 1.4,
        side: THREE.FrontSide,
      }),
    );
    const wingUnderMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#e7dac6',
        map: wingUnderTex,
        roughness: 0.74,
        metalness: 0.08,
        side: THREE.BackSide,
      }),
    );
    const bodyMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#141a26', roughness: 0.68, metalness: 0.18 }),
    );
    const fuzzMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#26344a', roughness: 0.85, metalness: 0.05 }),
    );

    // Graceful hover height near operator shoulder
    bodyPivot.position.y = 0.56;

    // Segmented velvety thorax + pale dorsal iridescence patch
    const thorax = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.022, 0.072, 10, 14)), fuzzMat);
    thorax.rotation.x = Math.PI / 2;
    bodyPivot.add(thorax);

    // Ringed tapered abdomen
    for (let sIdx = 0; sIdx < 5; sIdx++) {
      const segR = 0.019 - sIdx * 0.0022;
      const abSeg = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(segR, 10, 8)), sIdx % 2 === 0 ? bodyMat : fuzzMat);
      abSeg.scale.set(0.95, 0.92, 1.55);
      abSeg.position.set(0, -0.008 - sIdx * 0.005, -0.052 - sIdx * 0.024);
      bodyPivot.add(abSeg);
    }

    // 6 slender tucked legs beneath thorax
    const legGeo = trackGeo(new THREE.CylinderGeometry(0.0018, 0.0014, 0.055, 5));
    for (const s of [-1, 1]) {
      for (let li = 0; li < 3; li++) {
        const leg = new THREE.Mesh(legGeo, bodyMat);
        leg.position.set(s * 0.016, -0.026, 0.018 - li * 0.018);
        leg.rotation.set(0.45 + li * 0.12, 0, s * -0.45);
        bodyPivot.add(leg);
      }
    }

    headPivot.position.set(0, 0.006, 0.058);
    bodyPivot.add(headPivot);
    const headMesh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.021, 12, 10)), bodyMat);
    headPivot.add(headMesh);
    addEyes(headPivot, 0.015, 0.002, 0.011, 0.010, eyeDarkMat);

    // Curled delicate proboscis
    const probCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.012, 0.016),
      new THREE.Vector3(0, -0.028, 0.032),
      new THREE.Vector3(0, -0.038, 0.022),
      new THREE.Vector3(0, -0.030, 0.016),
    ]);
    const probMesh = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(probCurve, 12, 0.0016, 5, false)), bodyMat);
    headPivot.add(probMesh);

    // Curved graceful clubbed antennae (TubeGeometry!)
    for (const s of [-1, 1]) {
      const antCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.008, 0.014, 0.014),
        new THREE.Vector3(s * 0.030, 0.048, 0.054),
        new THREE.Vector3(s * 0.058, 0.072, 0.098),
        new THREE.Vector3(s * 0.078, 0.088, 0.124),
      ]);
      const antMesh = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(antCurve, 14, 0.0018, 6, false)), bodyMat);
      headPivot.add(antMesh);

      const club = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.0038, 0.012, 6, 8)), bodyMat);
      club.position.set(s * 0.082, 0.091, 0.129);
      club.rotation.set(0.95, 0, s * -0.58);
      headPivot.add(club);
    }

    // Sweeping scalloped Morpho Forewing (x >= 0, mapped cleanly u: 0->1 from root to tip!)
    const foreShape = new THREE.Shape();
    foreShape.moveTo(0, 0.015);
    foreShape.bezierCurveTo(0.08, 0.145, 0.22, 0.235, 0.34, 0.195);
    foreShape.bezierCurveTo(0.365, 0.175, 0.352, 0.145, 0.338, 0.125);
    foreShape.bezierCurveTo(0.326, 0.105, 0.312, 0.078, 0.296, 0.062);
    foreShape.bezierCurveTo(0.282, 0.044, 0.264, 0.018, 0.242, 0.004);
    foreShape.bezierCurveTo(0.16, -0.024, 0.06, -0.022, 0, -0.008);
    foreShape.closePath();

    // Gently cambered sculpted wing helper so wings catch specular light naturally
    const buildWingGeo = (shape: THREE.Shape, camberHeight: number, zOffset: number, mirrorX: boolean) => {
      const geo = normalizeShapeUVs(trackGeo(new THREE.ShapeGeometry(shape, 18)));
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i);
        const y = p.getY(i);
        const z = Math.sin(Math.min(1, x / 0.35) * Math.PI) * camberHeight + y * 0.04 + zOffset;
        p.setXYZ(i, mirrorX ? -x : x, y, z);
      }
      if (mirrorX && geo.index) {
        const idx = geo.index.array;
        for (let i = 0; i < idx.length; i += 3) {
          const tmp = idx[i + 1];
          (idx as unknown as number[])[i + 1] = idx[i + 2];
          (idx as unknown as number[])[i + 2] = tmp;
        }
        geo.index.needsUpdate = true;
      }
      geo.computeVertexNormals();
      return geo;
    };

    const foreTopR = buildWingGeo(foreShape, 0.014, 0.0012, false);
    const foreUnderR = buildWingGeo(foreShape, 0.014, -0.0012, false);
    const foreTopL = buildWingGeo(foreShape, 0.014, 0.0012, true);
    const foreUnderL = buildWingGeo(foreShape, 0.014, -0.0012, true);

    // Scalloped rounded Hindwing
    const hindShape = new THREE.Shape();
    hindShape.moveTo(0, -0.006);
    hindShape.bezierCurveTo(0.09, -0.002, 0.21, -0.028, 0.256, -0.088);
    hindShape.bezierCurveTo(0.248, -0.118, 0.228, -0.146, 0.208, -0.172);
    hindShape.bezierCurveTo(0.184, -0.202, 0.146, -0.228, 0.104, -0.244);
    hindShape.bezierCurveTo(0.058, -0.246, 0.018, -0.208, 0.004, -0.132);
    hindShape.bezierCurveTo(-0.004, -0.082, -0.002, -0.036, 0, -0.006);
    hindShape.closePath();

    const hindTopR = buildWingGeo(hindShape, 0.010, 0.0005, false);
    const hindUnderR = buildWingGeo(hindShape, 0.010, -0.0018, false);
    const hindTopL = buildWingGeo(hindShape, 0.010, 0.0005, true);
    const hindUnderL = buildWingGeo(hindShape, 0.010, -0.0018, true);

    for (const s of [-1, 1]) {
      const wp = new THREE.Group();
      wp.position.set(s * 0.016, 0.012, 0.018);

      const foreTop = new THREE.Mesh(s === -1 ? foreTopL : foreTopR, wingTopMat);
      foreTop.rotation.x = -Math.PI / 2;
      wp.add(foreTop);

      const foreUnder = new THREE.Mesh(s === -1 ? foreUnderL : foreUnderR, wingUnderMat);
      foreUnder.rotation.x = -Math.PI / 2;
      wp.add(foreUnder);

      const hindTop = new THREE.Mesh(s === -1 ? hindTopL : hindTopR, wingTopMat);
      hindTop.rotation.x = -Math.PI / 2;
      wp.add(hindTop);

      const hindUnder = new THREE.Mesh(s === -1 ? hindUnderL : hindUnderR, wingUnderMat);
      hindUnder.rotation.x = -Math.PI / 2;
      wp.add(hindUnder);

      bodyPivot.add(wp);
      if (s === -1) wingLeftPivot = wp;
      else wingRightPivot = wp;
    }
    root.scale.setScalar(1.06);
  } else {
    // 7. GOLDEN EAGLE — Ultra-Realistic Sculpted Feathered Raptor (~0.84m wingspan, ZERO box wings!)
    const eagleTex = trackTex(createPetCoatTexture('eagle_feather'));
    const flightTex = trackTex(createPetCoatTexture('eagle_flight_feather'));

    const bodyMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#c4a684', map: eagleTex, roughness: 0.72, metalness: 0.06 }),
    );
    const goldNapeMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#dda746', roughness: 0.56, metalness: 0.14 }),
    );
    const darkCovertMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#3b2617', map: eagleTex, roughness: 0.76, metalness: 0.06 }),
    );
    const flightMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#c9b196',
        map: flightTex,
        roughness: 0.68,
        metalness: 0.06,
        side: THREE.DoubleSide,
      }),
    );
    const darkTipMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#7a634b',
        map: flightTex,
        roughness: 0.72,
        metalness: 0.05,
        side: THREE.DoubleSide,
      }),
    );
    const beakMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.28, metalness: 0.16 }),
    );
    const hornTipMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#1b1613', roughness: 0.24, metalness: 0.22 }),
    );
    const talonMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#141210', roughness: 0.16, metalness: 0.35 }),
    );

    // Helper: create a realistic tapered curved contour feather blade mapped to flightTex
    const makeFeatherGeo = (len: number, width: number, curveZ = 0.012) => {
      const s = new THREE.Shape();
      s.moveTo(0, 0);
      s.bezierCurveTo(width * 0.52, len * 0.16, width * 0.48, len * 0.74, width * 0.06, len);
      s.lineTo(-width * 0.06, len);
      s.bezierCurveTo(-width * 0.48, len * 0.74, -width * 0.52, len * 0.16, 0, 0);
      s.closePath();
      const g = normalizeShapeUVs(trackGeo(new THREE.ShapeGeometry(s, 8)));
      const p = g.attributes.position;
      const uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        const yNorm = p.getY(i) / Math.max(0.0001, len);
        p.setZ(i, Math.sin(yNorm * Math.PI) * curveZ - yNorm * yNorm * curveZ * 0.65);
        // CanvasTexture has flipY=true so top of texture (v=1) is feather root/quill, bottom (v=0) is dark tip
        if (uv) uv.setY(i, 1 - uv.getY(i));
      }
      if (uv) uv.needsUpdate = true;
      g.computeVertexNormals();
      return g;
    };

    // Majestic soaring eagle hovers cleanly above ground
    bodyPivot.position.y = 0.66;

    // Aerodynamic muscular feathered teardrop torso + broad chest
    const torso = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.102, 16, 14)), bodyMat);
    torso.scale.set(0.92, 0.86, 1.92);
    bodyPivot.add(torso);

    const chest = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.092, 14, 12)), bodyMat);
    chest.scale.set(0.95, 0.92, 1.15);
    chest.position.set(0, -0.008, 0.105);
    bodyPivot.add(chest);

    const neck = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.064, 0.095, 10, 14)), goldNapeMat);
    neck.position.set(0, 0.056, 0.165);
    neck.rotation.x = 0.72;
    bodyPivot.add(neck);

    // Signature Golden Eagle lance-shaped golden-amber hackle nape collar (14 layered feathers!)
    const hackleGeo = makeFeatherGeo(0.092, 0.032, 0.008);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const hackle = new THREE.Mesh(hackleGeo, i % 2 === 0 ? goldNapeMat : bodyMat);
      hackle.position.set(Math.sin(a) * 0.052, 0.068 + Math.cos(a) * 0.042, 0.145);
      hackle.rotation.x = -Math.PI / 2 - 0.36;
      hackle.rotation.y = Math.sin(a) * 0.25;
      hackle.rotation.z = -a;
      bodyPivot.add(hackle);
    }

    headPivot.position.set(0, 0.108, 0.228);
    bodyPivot.add(headPivot);

    const skull = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.062, 14, 12)), goldNapeMat);
    skull.scale.set(0.92, 0.86, 1.18);
    headPivot.add(skull);

    // Raptorial fleshy golden cere, arched upper mandible, obsidian hooked tip & lower mandible
    const cere = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.025, 10, 8)), beakMat);
    cere.scale.set(0.94, 0.88, 1.25);
    cere.position.set(0, 0.004, 0.062);
    headPivot.add(cere);

    const upperBeak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.022, 0.064, 9)), beakMat);
    upperBeak.rotation.x = Math.PI / 2 + 0.18;
    upperBeak.scale.set(0.84, 1.0, 0.92);
    upperBeak.position.set(0, -0.004, 0.088);
    headPivot.add(upperBeak);

    const beakHook = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.011, 0.036, 7)), hornTipMat);
    beakHook.rotation.x = Math.PI - 0.34;
    beakHook.position.set(0, -0.024, 0.118);
    headPivot.add(beakHook);

    const lowerBeak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.014, 0.044, 7)), hornTipMat);
    lowerBeak.rotation.x = Math.PI / 2 + 0.02;
    lowerBeak.scale.set(0.8, 1.0, 0.65);
    lowerBeak.position.set(0, -0.020, 0.080);
    headPivot.add(lowerBeak);

    // Fierce overhanging supraorbital brow ridges + golden-amber piercing eyes
    const browGeo = trackGeo(new THREE.CapsuleGeometry(0.0085, 0.042, 6, 8));
    for (const s of [-1, 1]) {
      const brow = new THREE.Mesh(browGeo, darkCovertMat);
      brow.position.set(s * 0.036, 0.024, 0.036);
      brow.rotation.x = Math.PI / 2 + 0.16;
      brow.rotation.z = s * -0.22;
      headPivot.add(brow);
    }
    addEyes(headPivot, 0.039, 0.009, 0.042, 0.012, eyeAmberMat);

    // Multi-layered feathered two-segment soaring wings (ZERO flat box slabs!)
    const covertGeo = makeFeatherGeo(0.115, 0.056, 0.010);
    const secGeo = makeFeatherGeo(0.225, 0.068, 0.014);
    const primGeos = [
      makeFeatherGeo(0.28, 0.046, 0.018),
      makeFeatherGeo(0.30, 0.048, 0.020),
      makeFeatherGeo(0.29, 0.048, 0.018),
      makeFeatherGeo(0.26, 0.050, 0.016),
      makeFeatherGeo(0.23, 0.052, 0.014),
      makeFeatherGeo(0.20, 0.054, 0.012),
    ];

    for (const s of [-1, 1]) {
      const wpInner = new THREE.Group();
      wpInner.position.set(s * 0.072, 0.048, 0.046);

      // Rounded feathered airfoil leading edge arm (humerus + radius shoulder bulge)
      const leadingArm = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.028, 0.21, 8, 12)), bodyMat);
      leadingArm.rotation.z = s * -Math.PI / 2;
      leadingArm.scale.set(0.68, 1.0, 1.45);
      leadingArm.position.set(s * 0.112, 0.008, 0.036);
      wpInner.add(leadingArm);

      // Overlapping row of secondary flight feathers sweeping smoothly backward (-Z)
      for (let f = 0; f < 6; f++) {
        const sec = new THREE.Mesh(secGeo, f < 2 ? flightMat : darkTipMat);
        sec.position.set(s * (0.032 + f * 0.036), 0.004 - f * 0.002, 0.032 - f * 0.003);
        sec.rotation.x = -Math.PI / 2 - 0.05;
        sec.rotation.z = s * (0.06 + f * 0.025);
        wpInner.add(sec);
      }

      // Row of rounded overlapping upper wing coverts + warm golden median shoulder bar
      for (let c = 0; c < 6; c++) {
        const cov = new THREE.Mesh(covertGeo, c < 3 ? goldNapeMat : darkCovertMat);
        cov.position.set(s * (0.028 + c * 0.036), 0.019 - c * 0.002, 0.040 - c * 0.003);
        cov.rotation.x = -Math.PI / 2 - 0.04;
        cov.rotation.z = s * (0.05 + c * 0.02);
        wpInner.add(cov);
      }

      // Outer wing wrist pivot with slotted fanned fingered primary feathers!
      const wpOuter = new THREE.Group();
      wpOuter.position.set(s * 0.225, 0.010, 0.012);

      const wristArm = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.020, 0.11, 8, 10)), darkCovertMat);
      wristArm.rotation.z = s * -Math.PI / 2;
      wristArm.scale.set(0.65, 1.0, 1.35);
      wristArm.position.set(s * 0.055, 0.004, 0.028);
      wpOuter.add(wristArm);

      // Fanned outer primary coverts concealing quill roots cleanly
      for (let c = 0; c < 4; c++) {
        const oc = new THREE.Mesh(covertGeo, darkCovertMat);
        oc.scale.set(0.85, 0.88, 1.0);
        oc.position.set(s * (0.012 + c * 0.028), 0.015, 0.032 - c * 0.008);
        oc.rotation.x = -Math.PI / 2 - 0.06;
        oc.rotation.z = s * (-0.36 - c * 0.14);
        wpOuter.add(oc);
      }

      // 6 individually fanned, slotted, sweeping Golden Eagle primary wingtip feathers
      for (let p = 0; p < 6; p++) {
        const prim = new THREE.Mesh(primGeos[p], p <= 3 ? darkTipMat : flightMat);
        const splayAngle = 1.24 - p * 0.21;
        prim.position.set(s * (0.088 - p * 0.012), 0.005 + (5 - p) * 0.005, 0.026 - p * 0.012);
        prim.rotation.x = -Math.PI / 2 - (p <= 2 ? 0.14 : 0.04); // slight heroic upturned wingtip!
        prim.rotation.z = s * -splayAngle;
        wpOuter.add(prim);
      }

      wpInner.add(wpOuter);
      bodyPivot.add(wpInner);
      if (s === -1) {
        wingLeftPivot = wpInner;
        wingLeftOuterPivot = wpOuter;
      } else {
        wingRightPivot = wpInner;
        wingRightOuterPivot = wpOuter;
      }
    }

    // 9-feather rounded raptor tail fan with golden-brown sub-terminal band & dark obsidian tip
    tailPivot.position.set(0, -0.015, -0.175);
    bodyPivot.add(tailPivot);
    const tailFeatherGeo = makeFeatherGeo(0.24, 0.062, 0.010);
    for (let i = -4; i <= 4; i++) {
      const lenFactor = 1.0 - Math.abs(i) * 0.055;
      const tf = new THREE.Mesh(tailFeatherGeo, Math.abs(i) <= 2 ? darkTipMat : flightMat);
      tf.scale.set(0.95, lenFactor, 1.0);
      tf.position.set(i * 0.018, 0.006 - Math.abs(i) * 0.002, 0.01);
      tf.rotation.x = -Math.PI / 2 + 0.08;
      tf.rotation.z = i * -0.16;
      tailPivot.add(tf);
    }

    // Feathered tarsus thighs ("trousers") + scaly golden raptor feet + 4 curved black talons each
    const thighGeo = trackGeo(new THREE.ConeGeometry(0.036, 0.105, 10));
    const shinGeo = trackGeo(new THREE.CylinderGeometry(0.012, 0.010, 0.068, 7));
    const toeGeo = trackGeo(new THREE.CapsuleGeometry(0.006, 0.036, 4, 6));
    const talonGeo = trackGeo(new THREE.ConeGeometry(0.0048, 0.024, 6));
    for (const lx of [-0.048, 0.048]) {
      const legGrp = new THREE.Group();
      legGrp.position.set(lx, -0.068, -0.025);
      legGrp.rotation.x = 0.65;

      const thigh = new THREE.Mesh(thighGeo, bodyMat);
      thigh.rotation.x = Math.PI;
      thigh.position.y = -0.032;
      legGrp.add(thigh);

      const shin = new THREE.Mesh(shinGeo, beakMat);
      shin.position.y = -0.095;
      legGrp.add(shin);

      for (const ang of [-0.52, 0, 0.52, Math.PI]) {
        const toe = new THREE.Mesh(toeGeo, beakMat);
        toe.rotation.x = Math.PI / 2 + 0.25;
        toe.rotation.z = ang;
        toe.position.set(Math.sin(ang) * 0.016, -0.128, Math.cos(ang) * 0.018);
        legGrp.add(toe);

        const talon = new THREE.Mesh(talonGeo, talonMat);
        talon.rotation.x = Math.PI - 0.55;
        talon.rotation.z = ang * 0.5;
        talon.position.set(Math.sin(ang) * 0.030, -0.144, Math.cos(ang) * 0.034);
        legGrp.add(talon);
      }
      bodyPivot.add(legGrp);
    }
    root.scale.setScalar(1.04);
  }

  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  const isFlyer = petId === 'butterfly' || petId === 'eagle';
  const isSnake = petId === 'snake';
  const isButterfly = petId === 'butterfly';
  const isChick = petId === 'phoenix';
  const baseBodyY = petId === 'eagle' ? 0.66 : petId === 'butterfly' ? 0.56 : 0;

  const update = (timeSec: number, moveSpeed = 0, excited = false) => {
    const moving = moveSpeed > 0.25;
    const rate = moving ? Math.min(13, 6 + moveSpeed * 1.4) : excited ? 5.2 : 2.3;

    if (isFlyer) {
      const bob = Math.sin(timeSec * (isButterfly ? 4.1 : 2.1)) * (isButterfly ? 0.092 : 0.064);
      bodyPivot.position.y = baseBodyY + bob;
      bodyPivot.rotation.z = Math.sin(timeSec * (isButterfly ? 1.9 : 1.4)) * (isButterfly ? 0.18 : 0.11);
      bodyPivot.rotation.x = moving ? 0.18 : Math.cos(timeSec * 1.8) * 0.055;
      if (isButterfly) {
        bodyPivot.position.x = Math.sin(timeSec * 1.55) * 0.045;
      }
    } else if (isSnake) {
      bodyPivot.position.y = 0;
      for (let i = 0; i < snakeSegments.length; i++) {
        const seg = snakeSegments[i];
        seg.rotation.z = Math.sin(timeSec * (moving ? 5.0 : 2.1) - i * 0.58) * (0.09 + i * 0.018);
        seg.rotation.x = Math.cos(timeSec * (moving ? 4.2 : 1.7) - i * 0.45) * 0.05;
      }
      if (cobraHoodGroup) {
        const flare = 1.0 + Math.sin(timeSec * (excited ? 4.6 : 1.85)) * (excited ? 0.09 : 0.045);
        cobraHoodGroup.scale.set(flare, 1.0, 1.0);
      }
      if (forkedTongue) {
        const cycle = (timeSec * 0.78) % 1;
        forkedTongue.visible = cycle > 0.68;
        forkedTongue.scale.z = cycle > 0.68 ? Math.sin(((cycle - 0.68) / 0.32) * Math.PI) * 1.28 : 0.01;
      }
    } else if (isChick) {
      bodyPivot.position.y = moving
        ? Math.abs(Math.sin(timeSec * rate)) * 0.052
        : Math.sin(timeSec * 2.6) * 0.008;
      // Realistic subtle chick pecking / alert scan
      const peck = !moving && Math.sin(timeSec * 1.35) > 0.72 ? 0.34 : 0;
      headPivot.rotation.x = Math.sin(timeSec * 2.2) * 0.08 + peck;
    } else {
      bodyPivot.position.y = moving
        ? Math.abs(Math.sin(timeSec * rate)) * 0.048
        : excited
          ? Math.abs(Math.sin(timeSec * 4.8)) * 0.04
          : Math.sin(timeSec * 2.0) * 0.008;
    }

    const breath = Math.sin(timeSec * 2.1) * 0.02;
    bodyPivot.scale.set(1 + breath * 0.4, 1 + breath, 1 + breath * 0.3);

    headPivot.rotation.y = Math.sin(timeSec * 1.15) * 0.22 + Math.sin(timeSec * 0.45) * 0.08;
    if (!isChick) {
      headPivot.rotation.x = Math.sin(timeSec * 1.8) * 0.065 + (excited ? -0.14 : 0);
    }
    headPivot.rotation.z = Math.sin(timeSec * 0.85) * 0.08;

    tailPivot.rotation.y = Math.sin(timeSec * (moving ? 6.4 : 2.6)) * 0.36;
    tailPivot.rotation.z = Math.cos(timeSec * 2.1) * 0.10;

    if (wingLeftPivot && wingRightPivot) {
      const flapAmp = isButterfly
        ? 0.96
        : moving || excited
          ? 0.56
          : petId === 'eagle'
            ? 0.26
            : 0.22;
      const flapFreq = isButterfly
        ? 10.6
        : moving || excited
          ? 6.2
          : petId === 'eagle'
            ? 1.95
            : 3.1;
      const innerFlap = Math.sin(timeSec * flapFreq) * flapAmp + (isButterfly ? 0.14 : 0.12);
      const outerFold = Math.sin(timeSec * flapFreq - 0.58) * (flapAmp * 0.62) - 0.06;
      wingLeftPivot.rotation.z = -innerFlap;
      wingRightPivot.rotation.z = innerFlap;
      if (wingLeftOuterPivot && wingRightOuterPivot) {
        wingLeftOuterPivot.rotation.z = -outerFold;
        wingRightOuterPivot.rotation.z = outerFold;
      }
    }

    for (let i = 0; i < legPivots.length; i++) {
      const phase = i === 0 || i === 3 ? 0 : Math.PI;
      legPivots[i].rotation.x = moving ? Math.sin(timeSec * rate + phase) * 0.46 : Math.sin(timeSec * 1.6 + phase) * 0.025;
    }
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { root, petId, update, dispose };
}
