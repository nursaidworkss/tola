// Сцена: поток нитей сплетается в куртку. WebGL2 без библиотек, модель лежит в assets/jacket.bin
(() => {
  const cv = document.getElementById("scene"), gl = cv.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" }), still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  // Цель сцены: x,y сдвиг куртки на экране, s масштаб, ry поворот, m сплетение 0..1, r ткань 0..1, w ветер, f резкость потока, t надпись, d яркость потока
  const S = window.SCENE = { ok: false, ready: null, goal: { x: 0, y: 0, s: 1, ry: 0, m: 0, r: 0, w: .15, f: 1, t: 1, d: 1 }, cur: { x: 0, y: 0, s: 1, ry: -.9, m: 0, r: 0, w: .15, f: 1, t: 0, d: 1 }, drag: 0, color() { }, frames: 0 };
  if (!gl) return;
  const half = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"), NT = 160, NP = 128, BG = innerWidth < 700 ? 90 : 170;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, "#version 300 es\nprecision highp float;precision highp int;" + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; };
  const prog = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
  const CAM = `uniform vec2 uAsp,uOff;uniform float uS,uRy,uTime,uWind;const float CZ=5.2;
  vec3 rot(vec3 p){float c=cos(uRy),s=sin(uRy);return vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);}
  vec4 proj(vec3 p){float w=CZ-p.z;return vec4(p.xy*uAsp,((w-1.)/14.*2.-1.)*w,w);}
  vec3 place(vec3 p){return rot(p)*uS+vec3(uOff,0);}
  vec3 flut(vec3 p){float k=uWind*uWind;p.z+=k*.028*sin(p.y*9.+p.x*5.-uTime*9.)*smoothstep(.7,-1.,p.y);p.x+=k*.016*sin(p.y*12.-uTime*11.)*smoothstep(.7,-1.,p.y);return p;}
  float h(float n){return fract(sin(n*127.1+3.7)*43758.547);}`;
  const FLOW = `uniform vec3 uA,uB,uC;uniform float uM,uGlow,uR;
  // поток: широкая S-образная река, которая входит сверху справа и уходит вниз
  vec3 river(float u,float id,float bg){float r=h(id),q=h(id+91.),k=h(id+47.);float x=mix(4.6,-4.6,u),sp=mix(.16,1.15,pow(abs(u-.5)*2.,1.4))*mix(1.,1.35,bg);
    float a=r*6.283+u*3.+uTime*.12;vec3 p=vec3(x,1.5*sin(u*6.283+.35)-(u-.5)*1.1,mix(-.9,-1.7,bg)+.5*cos(u*6.283));
    p.y+=(sqrt(q)*sin(a)+.14*sin(u*14.*(.4+k)-uTime*(.5+uWind*2.5)+q*6.))*sp;p.z+=sqrt(q)*cos(a)*sp*.7;
    float w=smoothstep(.2,.75,uWind)*bg*step(k,.62);vec3 v=vec3(x,(q-.5)*3.6+.10*sin(u*16.-uTime*3.+r*6.),(r-.42)*2.2);vec3 e=(v-vec3(uOff,0))/(vec3(1.12,1.18,.62)*uS);float l=length(e);if(l<1.3)v=vec3(uOff,0)+normalize(e+vec3(0,.0001,.12))*(1.3-.3*l/1.3+.0)*vec3(1.12,1.18,.62)*uS;return mix(p,v,w);}`;
  let A, J, TX, B, C, vao, vaoJ, nIdx = 0;
  try {
    A = prog(CAM + FLOW + `uniform highp sampler2D uJ;uniform vec2 uRes;uniform float uPx;out vec3 vC;out float vE;
    vec3 jk(int i,int j){return texelFetch(uJ,ivec2(clamp(j,0,${NP - 1}),i),0).xyz*1.36531;}
    vec3 at(int seg,float id,out float m){float bg=step(${NT}.,id),u=float(seg)/${NP - 1}.;vec3 p=river(u,id,bg);m=0.;if(bg<.5){float dl=h(id+13.);m=clamp((uM*2.05-dl*.65-abs(u-.5)*.8)/.6,0.,1.);m=m*m*(3.-2.*m);vec3 q=place(flut(jk(int(id),seg)));float s=sin(m*3.14159);float an=s*2.2*(dl-.3);vec3 d=q-vec3(uOff,0);d.xz=mat2(cos(an),-sin(an),sin(an),cos(an))*d.xz;q=vec3(uOff,0)+d*(1.+s*.55);p=mix(p,q,m);}return p;}
    void main(){int seg=gl_VertexID>>1;float side=float(gl_VertexID&1)*2.-1.,id=float(gl_InstanceID);float m,m2;vec3 p=at(seg,id,m);int sg=seg<${NP - 1}?1:-1;vec3 p2=at(seg+sg,id,m2);vec4 a=proj(p),b=proj(p2);vec2 d=(b.xy/b.w-a.xy/a.w)*uRes*float(sg);d/=max(length(d),.0001);
      float k=h(id+47.),q=h(id+91.),u=float(seg)/${NP - 1}.;float w=mix(.8,2.2,k*k)*mix(1.,.72,m)*uPx*5./a.w;a.xy+=vec2(-d.y,d.x)*side*w/uRes*2.*a.w;a.z-=.004*a.w*m;gl_Position=a;
      float pul=pow(fract(u*(1.+k)-uTime*(.10+.12*q+uWind*.5)+q),18.);float dens=mix(1.6,.7,smoothstep(0.,.8,abs(u-.5)*2.));float bri=((.05+.5*k*k*k*k)*dens+pul*1.5)*uGlow;
      vec3 c=mix(uB,uA,clamp(k*.9+pul,0.,1.));if(q>.74){c=mix(uC*1.5,uA,pul*.4);bri*=1.4;}
      float onJ=mix(.34+.3*k+pul*1.8,.025+pul*.75,uR);bri=mix(bri,onJ,m)+sin(m*3.14159)*.5;bri*=mix(smoothstep(0.,.04,u)*smoothstep(1.,.96,u),1.,m);vC=c*bri;vE=side;}`,
      `in vec3 vC;in float vE;out vec4 o;void main(){float a=1.-vE*vE;o=vec4(vC*a*a,1);}`);
    J = prog(CAM + `layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;out vec3 vP,vW,vN;out float vAO;void main(){vec3 p=flut(aP*1.36531);vP=aP*1.36531;vW=place(p);vN=rot(aN.xyz);vAO=aN.w;gl_Position=proj(vW);}`,
      `in vec3 vP,vW,vN;in float vAO;out vec4 o;uniform vec3 uA,uB,uC,uK;uniform float uR,uTime;uniform vec2 uOff;
      float hs(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5);}float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
      vec3 env(vec3 r){float a=r.y-.32*sin(r.x*2.6+.6)-.1;vec3 c=uA*1.5*exp(-a*a*26.)*(.35+.65*smoothstep(-.6,.7,r.x));float b=r.y+.45*r.x+.35;c+=uC*.9*exp(-b*b*20.);c+=vec3(.95,1.,.98)*.9*smoothstep(.55,.98,r.y);c+=vec3(.55)*smoothstep(.86,.97,dot(r,normalize(vec3(-.55,.35,.75))))*1.3+vec3(.045)*smoothstep(-.1,.9,dot(r,normalize(vec3(-.4,.6,.7))));return c;}
      void main(){float cut=uR*2.6-1.3,edge=(vP.y+.18*ns(vP*7.)+.10*sin(vP.x*9.))-cut;if(edge>0.)discard;
        vec3 n=normalize(vN);if(!gl_FrontFacing&&dot(n,vec3(0,0,1))<0.)n=n;vec3 v=normalize(vec3(uOff*.0,5.2)-vW);
        vec3 g=vec3(ns(vP*26.),ns(vP*26.+9.),ns(vP*26.+17.))-.5;n=normalize(n+g*.07);
        bool rib=vP.y<-.875||(abs(vP.x)>.6&&vP.y<-.70);bool zip=abs(vP.x)<.012&&vP.z>.05;
        float ndv=max(dot(n,v),0.),fr=pow(1.-ndv,4.);vec3 r=reflect(-v,n);
        vec3 l1=normalize(vec3(-.5,.75,.7)),l2=normalize(vec3(.9,.35,-.25)),l3=normalize(vec3(-.95,-.05,-.3));
        float d1=max(dot(n,l1)*.8+.2,0.),d2=max(dot(n,l2),0.),d3=max(dot(n,l3),0.);
        vec3 k=rib?uK*.55:uK;vec3 c=k*(d1*2.1+.16+uA*d2*2.4+uC*d3*2.)+vec3(.012,.014,.013)*d1*d1*(rib?.5:1.);
        float gl=rib?.06:mix(.17,.95,fr);c+=env(r)*gl;c+=(uA*pow(max(dot(n,l2)*.6+.4,0.),3.)+uC*pow(max(dot(n,l3)*.6+.4,0.),3.))*fr*1.5;
        float sp=pow(max(dot(r,l1),0.),rib?8.:70.);c+=vec3(1.)*sp*(rib?.03:.5);if(zip){float t=step(.5,fract(vP.y*42.));c=mix(vec3(.02),vec3(.75)*(.25+env(r)),t);}
        float ao=clamp(vAO,0.,1.);c*=mix(.16,1.,ao*sqrt(ao));c+=uA*2.6*exp(edge*16.)*step(.001,1.-uR);o=vec4(c,1);}`);
    TX = prog(CAM + `uniform vec2 uSz;out vec2 v;void main(){v=vec2(gl_VertexID&1,gl_VertexID>>1);vec3 p=vec3((v-.5)*uSz,-1.5);p.y+=.12;gl_Position=proj(p);}`, `in vec2 v;out vec4 o;uniform sampler2D uT;uniform float uV;uniform vec3 uA;void main(){float a=texture(uT,vec2(v.x,1.-v.y)).r;o=vec4(mix(vec3(.27),uA*.4,.15)*a*uV,1);}`);
    const Q = `out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0,1);}`;
    B = prog(Q, `in vec2 v;out vec4 o;uniform sampler2D uT;uniform vec2 uD;void main(){vec3 c=texture(uT,v).rgb*.196;c+=(texture(uT,v+uD*1.41).rgb+texture(uT,v-uD*1.41).rgb)*.297;c+=(texture(uT,v+uD*3.29).rgb+texture(uT,v-uD*3.29).rgb)*.0945;c+=(texture(uT,v+uD*5.18).rgb+texture(uT,v-uD*5.18).rgb)*.0104;o=vec4(c,1);}`);
    C = prog(Q, `in vec2 v;out vec4 o;uniform sampler2D uT,uM,uL;void main(){vec3 s=texture(uT,v).rgb,m=texture(uM,v).rgb,l=texture(uL,v).rgb;vec3 c=s+m*.34+l*.42;c=1.-exp(-c*1.3);vec2 q=v-.5;c*=1.-dot(q,q)*.55;float g=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5);o=vec4(pow(c,vec3(.94))+(g-.5)/170.,1);}`);
  } catch (e) { console.warn("scene", e); return; }
  vao = gl.createVertexArray(); vaoJ = gl.createVertexArray();
  const tex = (nearest) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, nearest ? gl.NEAREST : gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return t; };
  const jt = tex(true), tt = tex(false);
  S.ready = fetch("assets/jacket.bin?v=1").then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(b => {
    const [nv, ni, T, M] = new Uint32Array(b, 0, 4); let o = 16; const al = n => { const s = o; o += Math.ceil(n / 4) * 4; return s; }, p = new Int16Array(b, al(nv * 6), nv * 3), n = new Int8Array(b, al(nv * 4), nv * 4), ix = new Uint16Array(b, al(ni * 2), ni), t = new Int16Array(b, al(T * M * 8), T * M * 4);
    gl.bindVertexArray(vaoJ); for (const [i, d, s, ty] of [[0, p, 3, gl.SHORT], [1, n, 4, gl.BYTE]]) { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, ty, true, 0, 0); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); gl.bindVertexArray(null);
    const f = new Float32Array(T * M * 4); for (let i = 0; i < f.length; i++) f[i] = t[i] / 32767; gl.bindTexture(gl.TEXTURE_2D, jt); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, M, T, 0, gl.RGBA, gl.FLOAT, f); nIdx = ni; dirty = true;
  });
  let ta = 1; const word = () => { const c = document.createElement("canvas"), x = c.getContext("2d"); c.width = 2048; c.height = 620; x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "alphabetic"; let s = 760; do { s -= 10; x.font = `700 ${s}px Geologica,Inter,sans-serif`; } while (x.measureText("TOLA").width > 2000); x.fillText("TOLA", 1024, 575); ta = 2048 / 620; gl.bindTexture(gl.TEXTURE_2D, tt); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c); dirty = true; };
  let vw = 1, vh = 1, scale = Math.min(devicePixelRatio || 1, 1.5), T = [], db, dirty = true;
  const target = (w, h, depth) => { const t = tex(false), f = gl.createFramebuffer(); w = Math.max(2, w | 0); h = Math.max(2, h | 0); half ? gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null) : gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); if (depth) { db = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, db); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, db); } return { t, f, w, h }; };
  // сглаживание: рисуем крупнее и сводим вниз при выводе
  const size = () => { vw = document.documentElement.clientWidth; vh = innerHeight; const w = vw * scale | 0, h = vh * scale | 0; cv.width = w; cv.height = h; T.forEach(x => { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); }); if (db) gl.deleteRenderbuffer(db); const ss = vw < 700 ? 1.25 : 1.4; T = [target(w * ss, h * ss, 1), target(w / 4, h / 4), target(w / 4, h / 4), target(w / 10, h / 10), target(w / 10, h / 10)]; dirty = true; };
  const hex = c => [1, 3, 5].map(i => (parseInt(c.slice(i, i + 2), 16) / 255) ** 1.7), pack = c => [hex(c.a), hex(c.b), hex(c.c), [...c.k]]; let col = pack(TOLA.colors[0]), to = pack(TOLA.colors[0]), time = 3, last = 0, slow = 0; S.color = c => { to = pack(c); dirty = true; };
  const bind = (t, u, l) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(l, u); }, pass = t => { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.f : null); gl.viewport(0, 0, t ? t.w : cv.width, t ? t.h : cv.height); };
  const blur = (s, a, b, k) => { gl.useProgram(B.p); pass(a); bind(s.t, 0, B.u.uT); gl.uniform2f(B.u.uD, k / a.w, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); pass(b); bind(a.t, 0, B.u.uT); gl.uniform2f(B.u.uD, 0, k / a.h); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  function draw() {
    const c = S.cur, asp = vw / vh, F = 2.35 * Math.min(1, Math.max(.62, asp / .85)), ax = F / asp, ay = F;
    const cam = P => { gl.useProgram(P.p); const u = P.u; gl.uniform2f(u.uAsp, ax, ay); gl.uniform2f(u.uOff, c.x * 5.2 / ax, c.y * 5.2 / ay); gl.uniform1f(u.uS, c.s); gl.uniform1f(u.uRy, c.ry + S.drag); gl.uniform1f(u.uTime, time); gl.uniform1f(u.uWind, c.w); gl.uniform3fv(u.uA, col[0]); gl.uniform3fv(u.uB, col[1]); gl.uniform3fv(u.uC, col[2]); gl.uniform1f(u.uR, c.r); };
    pass(T[0]); gl.depthMask(true); gl.clearColor(.002, .003, .002, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);
    if (nIdx && c.r > .002) { gl.bindVertexArray(vaoJ); cam(J); gl.uniform3fv(J.u.uK, col[3]); gl.drawElements(gl.TRIANGLES, nIdx, gl.UNSIGNED_SHORT, 0); }
    gl.bindVertexArray(vao); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    if (c.t > .01) { cam(TX); bind(tt, 0, TX.u.uT); const w = 6.7 / ax * .94 * 2; gl.uniform2f(TX.u.uSz, w, w / ta); gl.uniform1f(TX.u.uV, c.t); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    cam(A); bind(jt, 0, A.u.uJ); gl.uniform2f(A.u.uRes, vw, vh); gl.uniform1f(A.u.uPx, Math.max(1, 1.1 / scale)); gl.uniform1f(A.u.uM, nIdx ? c.m : 0); gl.uniform1f(A.u.uGlow, c.d); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, NP * 2, NT + BG);
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(true); blur(T[0], T[1], T[2], 1.5); blur(T[2], T[1], T[2], 2.2); blur(T[2], T[3], T[4], 1.6); blur(T[4], T[3], T[4], 2.6);
    pass(null); gl.useProgram(C.p); bind(T[0].t, 0, C.u.uT); bind(T[2].t, 1, C.u.uM); bind(T[4].t, 2, C.u.uL); gl.drawArrays(gl.TRIANGLES, 0, 3); S.frames++;
  }
  const RATE = { m: 1.05, r: 1.5, ry: 2.6, x: 3, y: 3, s: 3, w: 3, t: 2.4, d: 3, f: 3 };
  S.step = dt => { let mv = 0; const c = S.cur, g = S.goal; for (const k in g) { const d = g[k] - c[k]; mv += Math.abs(d); if (k === "m" || k === "r") c[k] += still ? d : Math.sign(d) * Math.min(Math.abs(d), dt * (k === "m" ? .42 : .55)); else c[k] += d * (still ? 1 : 1 - Math.exp(-dt * RATE[k])); } col.forEach((v, i) => v.forEach((_, j) => { const d = to[i][j] - v[j]; mv += Math.abs(d); v[j] += d * (still ? 1 : 1 - Math.exp(-dt * 3)); })); if (!still) time += dt; return mv > .002; };
  function loop(now) { requestAnimationFrame(loop); const dt = now - last; last = now; if (document.hidden) return; if (dt > 34 && dt < 250) slow++; else slow = Math.max(0, slow - 1); if (slow > 45 && scale > .7) { slow = 0; scale = Math.max(.7, scale * .78); size(); } S.onframe?.(Math.min(dt, 250) / 1000); const mv = S.step(Math.min(dt, 250) / 1000); if (!still || mv || dirty) { dirty = false; draw(); } }
  let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { if (document.documentElement.clientWidth !== vw || Math.abs(innerHeight - vh) > 90 || innerWidth > 900) size(); }, 100); });
  cv.addEventListener("webglcontextlost", e => { e.preventDefault(); setTimeout(() => location.reload(), 600); }, { once: true });
  S.redraw = () => { dirty = true; }; size(); word(); document.fonts?.load("700 100px Geologica").then(word, () => { }); S.ok = true; requestAnimationFrame(loop);
})();
