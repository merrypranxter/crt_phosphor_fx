// crt_phosphor_fx — source.js
// Handles u_source input: a built-in animated test pattern, image upload, or webcam.
//
// The default source is a procedurally drawn signal (SMPTE-ish color bars, a scrolling
// marquee, a blinking cursor, a sweeping bright bar) rendered to a 2D canvas and uploaded as
// a texture every frame. The motion is deliberate — it is what makes the phosphor
// persistence and afterglow trails actually visible.

export class Source {
  constructor(gl, w, h) {
    this.gl = gl;
    this.mode = 'pattern'; // 'pattern' | 'image' | 'webcam'
    this.w = w;
    this.h = h;

    // Offscreen 2D canvas used to draw the procedural test pattern.
    this.c2d = document.createElement('canvas');
    this.c2d.width = w;
    this.c2d.height = h;
    this.ctx = this.c2d.getContext('2d');

    this.image = null;   // HTMLImageElement when in image mode
    this.video = null;   // HTMLVideoElement when in webcam mode

    this.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  }

  resize(w, h) {
    this.w = w;
    this.h = h;
    this.c2d.width = w;
    this.c2d.height = h;
  }

  fromImage(file) {
    const img = new Image();
    img.onload = () => { this.image = img; this.mode = 'image'; };
    img.src = URL.createObjectURL(file);
  }

  async fromWebcam() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      const v = document.createElement('video');
      v.srcObject = stream;
      v.muted = true;
      v.playsInline = true;
      await v.play();
      this.video = v;
      this.mode = 'webcam';
    } catch (e) {
      console.warn('webcam unavailable:', e);
    }
  }

  usePattern() {
    this.mode = 'pattern';
  }

  // --- procedural test signal ---------------------------------------------------------
  _drawPattern(t) {
    const ctx = this.ctx;
    const w = this.w, h = this.h;

    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);

    // SMPTE-style color bars across the top two thirds.
    const bars = ['#c0c0c0', '#c0c000', '#00c0c0', '#00c000', '#c000c0', '#c00000', '#0000c0'];
    const barH = h * 0.62;
    const bw = w / bars.length;
    bars.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.fillRect(i * bw, 0, bw + 1, barH);
    });

    // Castellation strip.
    const stripY = barH;
    const stripH = h * 0.08;
    for (let x = 0; x < w; x += bw / 2) {
      ctx.fillStyle = (Math.floor(x / (bw / 2)) % 2) ? '#000' : '#101a40';
      ctx.fillRect(x, stripY, bw / 2 + 1, stripH);
    }

    // Black lower third with a scrolling marquee + blinking cursor — the terminal vibe.
    const termY = stripY + stripH;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, termY, w, h - termY);

    const fs = Math.max(18, Math.floor(h * 0.05));
    ctx.font = `${fs}px monospace`;
    ctx.textBaseline = 'top';
    const msg = '>> THE PHOSPHOR REMEMBERS THE ELECTRON BEAM FOR 16 MILLISECONDS    ';
    const scroll = (t * 90) % (ctx.measureText(msg).width);
    ctx.fillStyle = '#ffcf6b';
    ctx.fillText(msg + msg, w - scroll, termY + fs * 0.6);

    // Blinking cursor.
    if (Math.floor(t * 2) % 2 === 0) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(w * 0.06, termY + fs * 2.0, fs * 0.6, fs);
    }

    // A bright moving dot — gives the afterglow a clean trail to chew on.
    const cx = w * (0.5 + 0.4 * Math.sin(t * 1.3));
    const cy = termY + (h - termY) * 0.5 + Math.sin(t * 3.1) * fs;
    const r = fs * 0.7;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Upload current source to GL texture. Call once per frame before the mask pass.
  update(t) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.tex);

    if (this.mode === 'image' && this.image) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.image);
    } else if (this.mode === 'webcam' && this.video && this.video.readyState >= 2) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.video);
    } else {
      this._drawPattern(t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.c2d);
    }
    return this.tex;
  }
}
