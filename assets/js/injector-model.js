// Форсунка Common Rail: точёные детали и «студийный» металл.
// Модель и шейдер металла перенесены из сайта, который ChatGPT собрал для Арсения (master-diesel-ufa/src: metal.js, models.js).
import * as T from 'three';
const PI = Math.PI, TAU = 2 * PI;

export const group = (parent, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); parent?.add(g); return g; };

// шум для царапин и зерна металла
const noiseCanvas = document.createElement('canvas'); noiseCanvas.width = noiseCanvas.height = 512;
{
  const ctx = noiseCanvas.getContext('2d'), im = ctx.createImageData(512, 512);
  let seed = 2026; const rand = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
  for (let y = 0; y < 512; y++) { const row = rand(); for (let x = 0; x < 512; x++) { im.data.set([rand() * 255, row * 255, rand() * 255, 255], (x + y * 512) * 4); } }
  ctx.putImageData(im, 0, 0);
}
const grit = new T.CanvasTexture(noiseCanvas); grit.wrapS = grit.wrapT = T.RepeatWrapping;

// гравировка на гайке распылителя
const ink = document.createElement('canvas'); ink.width = 2048; ink.height = 512;
{
  const c = ink.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, 2048, 512);
  c.fillStyle = '#eee'; c.textAlign = 'center';
  c.font = 'italic 900 112px Arial'; c.fillText('МАСТЕР ДИЗЕЛЬ', 1010, 182);
  c.font = 'bold 80px monospace'; c.fillText('0 445 120  /  CR', 1010, 296);
  c.font = '59px monospace'; c.fillText('UFA    •    TEST OK', 1010, 393);
}
const logo = new T.CanvasTexture(ink); logo.wrapS = T.RepeatWrapping;

const vtx = `
varying vec3 vN,vV,vP;
varying vec2 vUV;
void main(){
 vUV=uv;vP=position;
 vec4 p=modelViewMatrix*vec4(position,1.);
 vV=-p.xyz;
 vN=normalMatrix*normal;
 gl_Position=projectionMatrix*p;
}`;
const frag = `
varying vec3 vN,vV,vP;
varying vec2 vUV;
uniform sampler2D grime,stencil;
uniform vec3 tint;
uniform float rough,base,grain,label,shine,warm;
float strip(float x,float w,float f){return 1.-smoothstep(w,w+f,abs(x));}
void main(){
 vec3 N=normalize(vN),V=normalize(vV);
 if(!gl_FrontFacing)N=-N;
 vec2 t=vec2(vP.x+vP.z*.7,vP.y)*.65;
 vec3 bump=texture2D(grime,t).rgb-.5;
 float scratch=texture2D(grime,vec2(t.x*.23,t.y*.83)).g-.5;
 float dust=texture2D(grime,gl_FragCoord.xy/512.).b-.5;
 float granule=texture2D(grime,t*.17).r-.5;
 N=normalize(N+grain*(bump*.019+granule*.018+vec3(0.,scratch*.021,0.)));
 vec3 R=reflect(-V,N);
 float h=R.y*.74-R.x*.672;
 float k=R.x*.74+R.y*.672;
 float a=atan(h,R.z);
 float q=a+k*.21;
 float b=.022+rough*.52;
 float cv=clamp(dot(N,V),0.,1.);
 float rim=pow(1.-cv,3.);
 float ao=smoothstep(.0,.115,min(vUV.y,1.-vUV.y));
 vec3 sky=vec3(.025,.034,.05)+vec3(.095,.12,.15)*(.5+.5*R.y);
 sky+=vec3(.38,.435,.5)*strip(q-1.11,.35,.76);
 sky+=vec3(1.,1.,1.)*strip(q-1.39,.22,b+.09)*1.13;
 sky+=vec3(.76,.87,.95)*strip(q-.56,.038,b+.02)*.67;
 sky+=vec3(1.,.992,.98)*strip(q-2.37,.095,b+.1)*1.38;
 sky+=vec3(.6,.69,.8)*strip(q+.87,.099,b+.17)*.76;
 sky+=vec3(.39,.46,.54)*strip(q+.62,.024,b)*.72;
 sky+=vec3(.79,.8,.82)*strip(q+.17,.03,b+.095)*.32;
 sky*=.84+.16*smoothstep(-.4,.74,k);
 sky+=vec3(1.,.99,.96)*strip(R.y-.92,.04,b*.58)*.84;
 sky+=vec3(.5,.57,.67)*strip(k+.86,.052,b*.64)*.61;
 sky+=vec3(.81,.85,.9)*strip(k-.95,.014,b*.6)*.67;
 vec3 hot=mix(vec3(1.,.285,.051),vec3(.94,.66,.11),warm);
 sky+=hot*(strip(q+2.35,.17,b+.02)*1.7+strip(q+1.93,.48,b+.31)*.76);
 sky+=hot*strip(q-3.10,.045,b+.11)*.79;
 sky+=vec3(.64,.74,.85)*rim*.8;
 float diff=.12+.83*max(0.,dot(N,normalize(vec3(-.69,.67,.22))))+.33*max(0.,dot(N,normalize(vec3(.85,-.54,.12))));
 vec3 col=(sky*shine+diff*base)*tint;
 col*=1.+grain*(bump.x*.14+scratch*.11+granule*.12+dust*.071);
 col*=.83+.17*ao;
 col+=mix(vec3(.96,.43,.18),vec3(.94,.66,.11),warm)*rim*.45*max(0.,N.x-N.y);
 if(label>0.){
   float m=texture2D(stencil,vec2(vUV.x+.418,vUV.y)).r;
   col=mix(col,.19*col+vec3(.042),m*.97);
 }
 col=col/(.94+col*.35);
 col+=dust*(.013+.019*grain);
 gl_FragColor=vec4(col,1.);
}`;
// общий параметр «тёплого» отблеска: 0 — оранжевый, 1 — янтарный цвет сайта
export const warmth = { value: 0.55 };
function metal(tint = [1, 1, 1], rough = .22, base = .07, grain = 1, shine = 1, label = 0) {
  return new T.ShaderMaterial({
    vertexShader: vtx, fragmentShader: frag, side: T.DoubleSide,
    uniforms: { grime: { value: grit }, stencil: { value: logo }, tint: { value: new T.Vector3(...tint) }, rough: { value: rough }, base: { value: base }, grain: { value: grain }, shine: { value: shine }, label: { value: label }, warm: warmth },
  });
}
const m = {
  silver: metal([.94, .97, .99], .155, .10, .95, .94),
  brand: metal([1, 1, 1], .21, .12, 1.3, 1, 1),
  gloss: metal([.97, .985, .99], .055, .046, .56, 1.12),
  satin: metal([.95, .965, .98], .50, .33, 1.85, .66),
  dark: metal([.75, .8, .87], .29, .17, 1.4, .61),
  steel: metal([.69, .73, .77], .26, .088, 1.25, .84),
  carbon: metal([.55, .59, .63], .18, .065, 1.04, .53),
  black: metal([.44, .45, .47], .48, .105, 1.1, .32),
  rubber: metal([.44, .46, .48], .7, .10, .7, .14),
  copper: metal([1.27, .53, .2], .235, .23, 1, .99),
  gold: metal([1, .75, .41], .28, .2, 1, .98),
  red: metal([1.8, .29, .034], .255, .53, 1.25, .56),
  hole: new T.MeshBasicMaterial({ color: 0x040405 }),
};
function mesh(parent, g, mat, x = 0, y = 0, z = 0) { const o = new T.Mesh(g, mat); parent.add(o); o.position.set(x, y, z); return o; }
function lathe(g, p, mat = m.silver, segments = 96) { return mesh(g, new T.LatheGeometry(p.map(([y, r]) => new T.Vector2(r, y)), segments), mat); }
function sleeve(g, y1, y2, r, mat = m.silver, b = .018, hole = 0, seg = 96) {
  b = Math.min((y2 - y1) * .38, b, (r - hole) * .43);
  const pts = [[y1, hole], [y1, r - b], [y1 + b * .3, r - b * .36], [y1 + b, r], [y2 - b, r], [y2 - b * .29, r - b * .28], [y2, r - b], [y2, hole], [y1, hole]];
  if (!hole) pts.pop();
  const a = lathe(g, pts, mat, seg);
  const uv = a.geometry.attributes.uv, v = a.geometry.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setY(i, (v.getY(i) - y1) / (y2 - y1));
  return a;
}
function ring(g, y, r, t, mat = m.rubber) { const o = mesh(g, new T.TorusGeometry(r, t, 12, 96), mat, 0, y, 0); o.rotation.x = PI / 2; return o; }
function nut(g, y1, y2, r, mat = m.dark, b = .052, phase = .05) {
  const n = 144, v = [], uv = [], ix = [], h = y2 - y1;
  const rows = [[0, .001], [0, .81], [.12 * b, .84], [b, 1], [h - b, 1], [h - .12 * b, .84], [h, .81], [h, .001]];
  rows.forEach(([y, s], j) => {
    for (let i = 0; i <= n; i++) {
      const t = TAU * i / n, dt = t % (PI / 3) - PI / 6;
      const R = Math.min(s, .869 / Math.cos(dt)) * r;
      v.push(Math.sin(t + phase) * R, y + y1, Math.cos(t + phase) * R); uv.push(i / n, y / h);
      if (i && j) { const a = j * (n + 1) + i; ix.push(a - n - 2, a - 1, a - n - 1, a - n - 1, a - 1, a); }
    }
  });
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(v, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(ix); geo.computeVertexNormals();
  return mesh(g, geo, mat);
}
function thread(g, y1, y2, r, pitch, mat = m.steel) {
  const turns = (y2 - y1) / pitch, verts = [], uv = [], idx = [], n = 64;
  for (let i = 0; i < Math.floor(turns * n); i++) {
    const t = TAU * i / n;
    for (let j = 0; j < 4; j++) {
      const rr = j === 1 || j === 2 ? r : r - pitch * .50;
      verts.push(Math.sin(t) * rr, y1 + pitch * (i / n + [0, .36, .53, 1][j]), Math.cos(t) * rr); uv.push(i / n, j / 3);
      if (i && j) { const a = i * 4 + j; idx.push(a - 5, a - 1, a - 4, a - 4, a - 1, a); }
    }
  }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals(); mesh(g, geo, mat);
  sleeve(g, y1, y2, r - pitch * .49, m.carbon);
}
// скруглённый брусок (замена RoundedBoxGeometry)
function box(g, x, y, z, w, h, d, mat = m.black, b = .035) {
  b = Math.min(b, w / 2.2, h / 2.2, d / 2.2);
  const s = new T.Shape(), W = w / 2 - b, H = h / 2 - b;
  s.moveTo(-W, -H); s.lineTo(W, -H); s.lineTo(W, H); s.lineTo(-W, H); s.lineTo(-W, -H);
  const geo = new T.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 4 });
  geo.translate(0, 0, -(d - 2 * b) / 2);
  return mesh(g, geo, mat, x, y, z);
}
function coil(g, y1, y2, r, t, turns) {
  const p = []; for (let i = 0; i <= turns * 28; i++) { const a = TAU * i / 28; p.push(new T.Vector3(r * Math.cos(a), y1 + (y2 - y1) * i / (turns * 28), r * Math.sin(a))); }
  mesh(g, new T.TubeGeometry(new T.CatmullRomCurve3(p), p.length, t, 10, false), m.gloss);
}

// pieces: [группа, сдвиг по оси при разборке]
export function buildInjectorMD() {
  const model = group(), pieces = {};
  const piece = (key, d) => { const gp = group(model); pieces[key] = { g: gp, d }; return gp; };
  let a = piece('nozzle', -1.97);
  lathe(a, [[-3.97, 0], [-3.96, .053], [-3.922, .097], [-3.91, .108], [-3.67, .108], [-3.65, .158], [-3.57, .196], [-3.55, .222], [-3.51, .24], [-3.04, .24], [-2.965, .297], [-2.67, .297], [-2.63, 0]], m.gloss);
  for (let i = 0; i < 8; i++) { const p = group(a, 0, -3.91, 0); p.rotation.y = i * PI / 4; mesh(p, new T.SphereGeometry(.012, 10, 6), m.hole, 0, 0, .104); }
  sleeve(a, -3.51, -3.42, .247, m.steel, .009); sleeve(a, -3.39, -3.31, .244, m.dark, .008);
  ring(a, -3.1, .238, .012, m.dark);
  sleeve(a, -2.985, -2.89, .353, m.satin); sleeve(a, -2.89, -2.62, .369, m.steel);
  sleeve(a, -2.635, -2.23, .287, m.gloss); sleeve(a, -2.235, -1.89, .084, m.steel);
  let b = piece('shield', -1.36);
  sleeve(b, -2.89, -2.756, .503, m.copper, .018, .366);
  ring(b, -2.8, .498, .009, m.red);
  b = piece('cap', -.83);
  sleeve(b, -2.75, -.995, .486, m.silver, .039, .334);
  sleeve(b, -2.693, -2.657, .49, m.gloss, .006);
  ring(b, -2.581, .483, .006, m.dark);
  sleeve(b, -2.55, -1.456, .496, m.brand, .01, .46);
  ring(b, -1.437, .487, .012, m.carbon);
  sleeve(b, -1.401, -1.369, .494, m.gloss, .005);
  nut(b, -1.358, -.844, .586, m.steel, .075, .15);
  sleeve(b, -.858, -.787, .51, m.gloss, .015, .29);
  const q = piece('needle', -.18);
  sleeve(q, -1.48, -.77, .237, m.silver);
  coil(q, -1.51, -.71, .265, .043, 8);
  sleeve(q, -.728, -.56, .331, m.steel); sleeve(q, -.6, .65, .245, m.gloss);
  a = piece('body', .32);
  sleeve(a, -.799, -.668, .482, m.carbon, .012, .33);
  sleeve(a, -.692, -.57, .572, m.satin, .014, .33);
  sleeve(a, -.576, .32, .55, m.dark, .009, .29);
  sleeve(a, -.561, -.412, .582, m.gloss, .009, .33);
  sleeve(a, -.401, -.19, .582, m.steel, .014, .33);
  ring(a, -.11, .567, .057, m.rubber);
  sleeve(a, -.04, .091, .578, m.silver, .012);
  sleeve(a, .091, .813, .564, m.silver, .032);
  sleeve(a, .785, .927, .663, m.dark, .02);
  ring(a, .895, .65, .015, m.gloss);
  sleeve(a, .917, 1.235, .575, m.steel, .03);
  nut(a, 1.22, 1.94, .773, m.steel, .045, .36);
  sleeve(a, 1.93, 2.104, .707, m.dark, .032);
  ring(a, 2.071, .689, .018, m.gloss);
  const port = group(a, 0, 1.56, 0); port.rotation.y = 0.24 - PI / 2; port.rotation.x = PI / 2 - .17;
  sleeve(port, .485, .775, .366, m.dark, .038);
  nut(port, .743, 1.062, .423, m.silver, .048);
  sleeve(port, 1.052, 1.207, .292, m.steel, .023);
  thread(port, 1.149, 1.627, .328, .063, m.silver);
  sleeve(port, 1.63, 1.72, .292, m.gloss, .02, .217);
  sleeve(port, 1.67, 1.727, .224, m.dark, .012, .132);
  sleeve(port, 1.67, 1.712, .121, m.hole);
  const z = piece('multi', 1.05);
  sleeve(z, 1.99, 2.767, .486, m.black, .039, .27);
  nut(z, 2.118, 2.692, .809, m.silver, .081, .035);
  sleeve(z, 2.703, 2.782, .687, m.gloss, .018, .25);
  sleeve(z, 2.786, 2.9, .661, m.carbon, .02, .31);
  ring(z, 2.858, .652, .025, m.rubber);
  sleeve(z, 2.908, 2.98, .633, m.copper, .012, .32);
  const c = piece('valve', 1.88);
  sleeve(c, 2.972, 3.575, .61, m.black, .058);
  sleeve(c, 2.993, 3.115, .659, m.carbon, .029);
  sleeve(c, 3.225, 3.265, .622, m.rubber, .01);
  sleeve(c, 3.313, 3.354, .622, m.rubber, .011);
  sleeve(c, 3.553, 3.774, .481, m.black, .048);
  sleeve(c, 3.766, 4.103, .216, m.steel, .013, .105);
  ring(c, 3.944, .223, .031, m.rubber); sleeve(c, 4.061, 4.167, .256, m.carbon, .02, .114);
  const plug = group(c, 0, 3.32, 0); plug.rotation.y = 1.09; plug.rotation.x = 1.01;
  box(plug, 0, .616, 0, .667, .63, .54, m.black, .08);
  box(plug, 0, .819, 0, .741, .21, .587, m.carbon, .06);
  for (const s of [-1, 1]) {
    box(plug, s * .326, 1.118, 0, .093, .774, .532, m.black);
    box(plug, 0, 1.118, s * .236, .67, .769, .084, m.black);
    box(plug, s * .133, 1.146, 0, .068, .469, .074, m.gold, .011);
  }
  box(plug, 0, 1.13, .321, .36, .484, .107, m.carbon);
  box(plug, 0, 1.237, .391, .283, .133, .05, m.black, .016);
  for (let i = -1; i < 2; i++) box(plug, 0, .931 + i * .064, .378, .281, .027, .02, m.rubber, .005);
  return { model, pieces, tip: new T.Vector3(0, -3.97, 0) };
}
