/* Kyber Run — original stylized pilot portraits, drawn entirely with canvas
 * paths. One flight-helmet / droid silhouette per archetype, accented with the
 * pilot's trail colour. All shapes are original primitives; no external art is
 * used. Each drawer works in a space centred at (0,0), roughly [-s/2, s/2]. */
const Portraits = (() => {

  function bg(ctx, s, color) {
    const g = ctx.createRadialGradient(0, -s * 0.05, s * 0.1, 0, 0, s * 0.62);
    g.addColorStop(0, 'rgba(255,255,255,0.10)');
    g.addColorStop(0.5, 'rgba(20,26,44,0.9)');
    g.addColorStop(1, 'rgba(6,8,18,1)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, s * 0.02);
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.55;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function glow(ctx, x, y, r, color) {
    ctx.save();
    ctx.shadowBlur = r * 3;
    ctx.shadowColor = color;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // A curved reflective visor band, glowing in the pilot's colour.
  function visor(ctx, s, c, y, w, h) {
    ctx.save();
    ctx.fillStyle = '#0a0e1a';
    ctx.beginPath();
    ctx.ellipse(0, y, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = s * 0.14; ctx.shadowColor = c;
    const g = ctx.createLinearGradient(-w, y, w, y);
    g.addColorStop(0, 'rgba(255,255,255,0.05)');
    g.addColorStop(0.5, c);
    g.addColorStop(1, 'rgba(255,255,255,0.05)');
    ctx.fillStyle = g; ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.ellipse(0, y, w * 0.82, h * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const faces = {
    // rounded patrol flight helmet, full visor
    vanguard(ctx, s, c) {
      ctx.fillStyle = '#e6e9ef';
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.46);
      ctx.quadraticCurveTo(s * 0.34, -s * 0.42, s * 0.32, s * 0.06);
      ctx.quadraticCurveTo(s * 0.3, s * 0.34, 0, s * 0.4);
      ctx.quadraticCurveTo(-s * 0.3, s * 0.34, -s * 0.32, s * 0.06);
      ctx.quadraticCurveTo(-s * 0.34, -s * 0.42, 0, -s * 0.46);
      ctx.fill();
      ctx.fillStyle = '#b7bdc9';
      ctx.fillRect(-s * 0.32, -s * 0.02, s * 0.64, s * 0.06);   // brow band
      visor(ctx, s, c, s * 0.12, s * 0.24, s * 0.16);
      ctx.fillStyle = '#9aa0ac';                                 // chin vent
      ctx.fillRect(-s * 0.05, s * 0.28, s * 0.1, s * 0.09);
    },
    // sleek racing helmet, angled visor, oxygen line
    ace(ctx, s, c) {
      ctx.fillStyle = '#20242e';
      ctx.beginPath();
      ctx.moveTo(-s * 0.3, -s * 0.2);
      ctx.quadraticCurveTo(-s * 0.18, -s * 0.48, s * 0.12, -s * 0.44);
      ctx.quadraticCurveTo(s * 0.36, -s * 0.4, s * 0.34, s * 0.02);
      ctx.quadraticCurveTo(s * 0.32, s * 0.36, 0, s * 0.42);
      ctx.quadraticCurveTo(-s * 0.3, s * 0.36, -s * 0.32, s * 0.04);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = c; ctx.globalAlpha = 0.7; ctx.lineWidth = s * 0.02;
      ctx.beginPath(); ctx.moveTo(-s * 0.26, -s * 0.16); ctx.quadraticCurveTo(0, -s * 0.34, s * 0.28, -s * 0.12); ctx.stroke();
      ctx.globalAlpha = 1;
      // slanted visor
      ctx.save();
      ctx.translate(0, s * 0.04); ctx.rotate(-0.12);
      visor(ctx, s, c, 0, s * 0.26, s * 0.13);
      ctx.restore();
      // oxygen hose
      ctx.strokeStyle = '#4a4f5b'; ctx.lineWidth = s * 0.045; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(s * 0.18, s * 0.24); ctx.quadraticCurveTo(s * 0.4, s * 0.3, s * 0.34, s * 0.44); ctx.stroke();
    },
    // navigator helmet with a HUD monocle over one eye
    navigator(ctx, s, c) {
      ctx.fillStyle = '#2a3350';
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.44);
      ctx.quadraticCurveTo(s * 0.32, -s * 0.36, s * 0.3, s * 0.1);
      ctx.quadraticCurveTo(s * 0.26, s * 0.36, 0, s * 0.4);
      ctx.quadraticCurveTo(-s * 0.26, s * 0.36, -s * 0.3, s * 0.1);
      ctx.quadraticCurveTo(-s * 0.32, -s * 0.36, 0, -s * 0.44);
      ctx.fill();
      ctx.fillStyle = '#161a26';                                 // shadowed face
      ctx.beginPath(); ctx.ellipse(0, s * 0.08, s * 0.19, s * 0.22, 0, 0, Math.PI * 2); ctx.fill();
      glow(ctx, -s * 0.08, s * 0.04, s * 0.03, c);
      // HUD monocle ring
      ctx.save();
      ctx.strokeStyle = c; ctx.shadowBlur = s * 0.1; ctx.shadowColor = c; ctx.lineWidth = s * 0.028;
      ctx.beginPath(); ctx.arc(s * 0.1, s * 0.03, s * 0.09, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * 0.19, s * 0.03); ctx.lineTo(s * 0.3, -s * 0.05); ctx.stroke();
      ctx.restore();
      glow(ctx, s * 0.1, s * 0.03, s * 0.02, c);
    },
    // rugged head, headset + scarf
    smuggler(ctx, s, c) {
      ctx.fillStyle = '#c79a6a';
      ctx.beginPath(); ctx.ellipse(0, s * 0.02, s * 0.21, s * 0.26, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7a5a38';                                 // tousled hair
      ctx.beginPath();
      ctx.moveTo(-s * 0.22, -s * 0.06);
      ctx.quadraticCurveTo(-s * 0.1, -s * 0.36, s * 0.14, -s * 0.28);
      ctx.quadraticCurveTo(s * 0.26, -s * 0.22, s * 0.2, -s * 0.04);
      ctx.quadraticCurveTo(s * 0.05, -s * 0.16, -s * 0.22, -s * 0.06);
      ctx.fill();
      glow(ctx, -s * 0.08, s * 0.0, s * 0.026, c);
      glow(ctx, s * 0.08, s * 0.0, s * 0.026, c);
      ctx.strokeStyle = '#3a2f22'; ctx.lineWidth = s * 0.02; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-s * 0.06, s * 0.14); ctx.lineTo(s * 0.06, s * 0.14); ctx.stroke(); // smirk
      // headset boom
      ctx.fillStyle = '#31363f';
      ctx.beginPath(); ctx.arc(-s * 0.22, s * 0.02, s * 0.06, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#31363f'; ctx.lineWidth = s * 0.03;
      ctx.beginPath(); ctx.moveTo(-s * 0.2, s * 0.05); ctx.quadraticCurveTo(-s * 0.02, s * 0.2, s * 0.02, s * 0.1); ctx.stroke();
      glow(ctx, -s * 0.22, s * 0.02, s * 0.02, c);
      // scarf
      ctx.fillStyle = '#8a2f2f';
      ctx.beginPath();
      ctx.moveTo(-s * 0.2, s * 0.24); ctx.quadraticCurveTo(0, s * 0.5, s * 0.2, s * 0.24);
      ctx.quadraticCurveTo(0, s * 0.34, -s * 0.2, s * 0.24); ctx.fill();
    },
    // astromech dome — a piloting droid
    droid(ctx, s, c) {
      ctx.fillStyle = '#cdd1d8';
      ctx.beginPath(); ctx.arc(0, s * 0.04, s * 0.3, Math.PI, 0); ctx.lineTo(s * 0.3, s * 0.34);
      ctx.lineTo(-s * 0.3, s * 0.34); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#eceff3';
      ctx.beginPath(); ctx.arc(0, s * 0.04, s * 0.3, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#12141b';                                 // main photoreceptor
      ctx.beginPath(); ctx.arc(0, -s * 0.06, s * 0.1, 0, Math.PI * 2); ctx.fill();
      glow(ctx, 0, -s * 0.06, s * 0.05, c);
      ctx.fillStyle = c; ctx.globalAlpha = 0.7;                  // side logic ports
      ctx.fillRect(-s * 0.24, s * 0.12, s * 0.1, s * 0.06);
      ctx.fillRect(s * 0.14, s * 0.12, s * 0.1, s * 0.06);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#9aa0aa'; ctx.lineWidth = s * 0.015;    // antenna
      ctx.beginPath(); ctx.moveTo(0, -s * 0.26); ctx.lineTo(0, -s * 0.44); ctx.stroke();
      glow(ctx, 0, -s * 0.44, s * 0.02, c);
    },
    // cracked, jagged combat helmet
    renegade(ctx, s, c) {
      ctx.fillStyle = '#181420';
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.46);
      ctx.lineTo(s * 0.3, -s * 0.22);
      ctx.lineTo(s * 0.26, s * 0.18);
      ctx.lineTo(s * 0.12, s * 0.42);
      ctx.lineTo(-s * 0.14, s * 0.4);
      ctx.lineTo(-s * 0.28, s * 0.12);
      ctx.lineTo(-s * 0.3, -s * 0.22);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#3a2436'; ctx.lineWidth = s * 0.02;      // fracture lines
      ctx.beginPath(); ctx.moveTo(-s * 0.02, -s * 0.42); ctx.lineTo(s * 0.06, -s * 0.14);
      ctx.lineTo(-s * 0.02, s * 0.02); ctx.stroke();
      // angry slit visor
      ctx.save();
      ctx.shadowBlur = s * 0.14; ctx.shadowColor = c; ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(-s * 0.2, -s * 0.02); ctx.lineTo(-s * 0.02, -s * 0.08);
      ctx.lineTo(s * 0.2, -s * 0.02); ctx.lineTo(s * 0.02, s * 0.04);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    },
    // battered veteran helmet with chin guard
    veteran(ctx, s, c) {
      ctx.fillStyle = '#3b3550';
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.44);
      ctx.quadraticCurveTo(s * 0.34, -s * 0.34, s * 0.3, s * 0.02);
      ctx.quadraticCurveTo(s * 0.28, s * 0.28, s * 0.12, s * 0.4);
      ctx.lineTo(-s * 0.12, s * 0.4);
      ctx.quadraticCurveTo(-s * 0.28, s * 0.28, -s * 0.3, s * 0.02);
      ctx.quadraticCurveTo(-s * 0.34, -s * 0.34, 0, -s * 0.44);
      ctx.fill();
      ctx.strokeStyle = '#5a5470'; ctx.lineWidth = s * 0.02;      // battle scoring
      ctx.beginPath(); ctx.moveTo(s * 0.1, -s * 0.36); ctx.lineTo(s * 0.2, -s * 0.1); ctx.stroke();
      // T visor
      ctx.fillStyle = '#0b0e15';
      ctx.beginPath();
      ctx.moveTo(-s * 0.17, -s * 0.1); ctx.lineTo(s * 0.17, -s * 0.1);
      ctx.lineTo(s * 0.17, s * 0.0); ctx.lineTo(s * 0.05, s * 0.0);
      ctx.lineTo(s * 0.05, s * 0.24); ctx.lineTo(-s * 0.05, s * 0.24);
      ctx.lineTo(-s * 0.05, s * 0.0); ctx.lineTo(-s * 0.17, s * 0.0);
      ctx.closePath(); ctx.fill();
      ctx.save(); ctx.shadowBlur = s * 0.1; ctx.shadowColor = c;
      ctx.fillStyle = c; ctx.fillRect(-s * 0.16, -s * 0.09, s * 0.32, s * 0.02); ctx.restore();
    },
    // sleek hood with a narrow glowing visor slit
    seeker(ctx, s, c) {
      ctx.fillStyle = '#12233a';
      ctx.beginPath();
      ctx.moveTo(-s * 0.34, s * 0.44);
      ctx.quadraticCurveTo(-s * 0.46, -s * 0.3, 0, -s * 0.46);
      ctx.quadraticCurveTo(s * 0.46, -s * 0.3, s * 0.34, s * 0.44);
      ctx.quadraticCurveTo(0, s * 0.24, -s * 0.34, s * 0.44);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#091422';                                 // inner shadow
      ctx.beginPath();
      ctx.moveTo(-s * 0.22, s * 0.3);
      ctx.quadraticCurveTo(-s * 0.3, -s * 0.16, 0, -s * 0.3);
      ctx.quadraticCurveTo(s * 0.3, -s * 0.16, s * 0.22, s * 0.3);
      ctx.quadraticCurveTo(0, s * 0.16, -s * 0.22, s * 0.3);
      ctx.fill();
      // narrow visor slit
      ctx.save();
      ctx.shadowBlur = s * 0.16; ctx.shadowColor = c; ctx.strokeStyle = c;
      ctx.lineWidth = s * 0.04; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-s * 0.13, -s * 0.02); ctx.lineTo(s * 0.13, -s * 0.02); ctx.stroke();
      ctx.restore();
    },
  };

  function draw(ctx, faceType, cx, cy, size, color) {
    ctx.save();
    ctx.translate(cx, cy);
    bg(ctx, size, color);
    (faces[faceType] || faces.vanguard)(ctx, size, color);
    ctx.restore();
  }

  return { draw };
})();
