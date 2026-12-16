// Animated "data aurora" background for the home hero: a slow domain-warped gradient in the
// institute colours (navy → burgundy glow), fine flowing contour lines and film grain.
// WebGL only; without it (or with reduced motion) the still image underneath stays visible.
// Pauses when off screen or when the tab is hidden.

const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FRAG = `
precision mediump float;
uniform vec2 r; uniform float t;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p*=2.02;a*=.5;}return v;}
void main(){
  vec2 uv=gl_FragCoord.xy/r; vec2 p=uv*vec2(r.x/r.y,1.)*1.6;
  float s=t*.035;
  vec2 q=vec2(fbm(p+s),fbm(p+vec2(5.2,1.3)-s));
  float f=fbm(p+2.2*q+vec2(1.7,9.2)+s*.6);
  vec3 navy=vec3(.035,.13,.25), deep=vec3(.06,.22,.42), sky=vec3(.61,.76,.93), burg=vec3(.6,.11,.29);
  vec3 c=mix(navy,deep,smoothstep(.25,.85,f));
  c=mix(c,burg,smoothstep(.55,.95,q.y*f*1.6)*.75*smoothstep(.15,.9,uv.x));
  float lines=abs(fract(f*9.-t*.02)-.5);
  c+=sky*smoothstep(.04,0.,lines)*.10*smoothstep(.2,1.,uv.x);
  c*=.72+.38*smoothstep(0.,.9,uv.x);
  c+=(h(gl_FragCoord.xy+fract(t)*91.)-.5)*.045;
  gl_FragColor=vec4(c,1.);
}`;

export function mountShader(container) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.createElement('canvas');
  canvas.className = 'shader-bg';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
  const vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return;
  const prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uR = gl.getUniformLocation(prog, 'r'), uT = gl.getUniformLocation(prog, 't');
  container.prepend(canvas);

  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 1.5) * 0.75; // soft image; keeps the GPU cost low
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr)), hh = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== hh) { canvas.width = w; canvas.height = hh; gl.viewport(0, 0, w, hh); }
    gl.uniform2f(uR, w, hh);
  };
  let raf = 0, visible = true, start = performance.now() - 40000;
  const frame = (now) => {
    resize(); gl.uniform1f(uT, (now - start) / 1000); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!reduce && visible && !document.hidden) raf = requestAnimationFrame(frame); else raf = 0;
  };
  const kick = () => { if (!raf && !reduce && visible && !document.hidden) raf = requestAnimationFrame(frame); };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }).observe(container);
  document.addEventListener('visibilitychange', kick);
  addEventListener('resize', () => { if (reduce) frame(performance.now()); });
  requestAnimationFrame((now) => { frame(now); canvas.classList.add('is-ready'); });
}
