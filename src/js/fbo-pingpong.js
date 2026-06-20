// crt_phosphor_fx — fbo-pingpong.js
// Read A → Write B → Swap. The feedback engine behind phosphor persistence and the
// separable bloom blur. Each instance owns two framebuffer/texture pairs.

export class FBOPingPong {
  constructor(gl, w, h) {
    this.gl = gl;
    this.w = w;
    this.h = h;
    this.a = this._makeTarget();
    this.b = this._makeTarget();
    this.read = this.a;   // sample from here
    this.write = this.b;  // render into here
  }

  _makeTarget() {
    const gl = this.gl;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.w, this.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    return { tex, fbo };
  }

  swap() {
    [this.read, this.write] = [this.write, this.read];
  }

  resize(w, h) {
    this.gl.deleteTexture(this.a.tex);
    this.gl.deleteFramebuffer(this.a.fbo);
    this.gl.deleteTexture(this.b.tex);
    this.gl.deleteFramebuffer(this.b.fbo);
    this.w = w;
    this.h = h;
    this.a = this._makeTarget();
    this.b = this._makeTarget();
    this.read = this.a;
    this.write = this.b;
  }
}

// A plain single-target render buffer (no ping-pong), for the mask stage output.
export class FBO {
  constructor(gl, w, h) {
    this.gl = gl;
    this.w = w;
    this.h = h;
    this._make();
  }

  _make() {
    const gl = this.gl;
    this.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.w, this.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    this.fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  resize(w, h) {
    this.gl.deleteTexture(this.tex);
    this.gl.deleteFramebuffer(this.fbo);
    this.w = w;
    this.h = h;
    this._make();
  }
}
