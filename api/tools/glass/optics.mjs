// MIT · Offline glass material. Opaque input and returned pixels use RGBA8.
const limit = (n, a = 0, b = 1) => n < a ? a : n > b ? b : n;
const mix = (a, b, t) => a + (b - a) * t;
const bell = (t, center, width) => Math.exp(-(((t - center) / width) ** 2));
const ease = (a, b, x) => {
  const t = limit((x-a) / (b-a));
  return t*t*(3-2*t);
};

// A few mip levels keep the relief sharp and the controls legible.
export function backdrop({ width, height, data }, viewportWidth = width, viewportHeight = height) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 2 || height < 2 ||
      width > 1920 || height > 1200 || data.length !== width * height * 4 ||
      !Number.isFinite(viewportWidth) || !Number.isFinite(viewportHeight) || Math.min(viewportWidth,viewportHeight) <= 0) throw Error("Expected an opaque RGBA backdrop");
  function blur(src, size) {
    const mid = new Uint8ClampedArray(src.length), out = new Uint8ClampedArray(src.length);
    for (let y=0; y<height; ++y) for (let c=0; c<3; ++c) {
      let sum = 0;
      for (let i=-size; i<width; ++i) {
        const left = limit(i-size-1,0,width-1), right = limit(i+size,0,width-1);
        if (i === -size) sum = src[y*width*4+c]*(2*size+1);
        sum += src[(y*width+right)*4+c] - src[(y*width+left)*4+c];
        if (i>=0) mid[(y*width+i)*4+c] = sum/(size*2+1);
      }
    }
    for (let x=0; x<width; ++x) for (let c=0; c<3; ++c) {
      let sum = 0;
      for (let i=-size; i<height; ++i) {
        const top = limit(i-size-1,0,height-1), bottom = limit(i+size,0,height-1);
        if (i === -size) sum = mid[x*4+c]*(2*size+1);
        sum += mid[(bottom*width+x)*4+c] - mid[(top*width+x)*4+c];
        if (i>=0) out[(i*width+x)*4+c] = sum/(size*2+1);
      }
    }
    return out;
  }
  const soft = blur(data,1);
  const planes = [data,soft,blur(soft,4),blur(blur(soft,6),11)];
  const scale = Math.max(viewportWidth/width,viewportHeight/height);
  // Reflections can reach outside the image, especially at the top rim.
  // Mirror the surroundings instead of stretching one row into a streak.
  function mirror(at, size) {
    const edge = size - 1;
    if (at >= 0 && at < edge) return at;
    const wrap = Math.abs(at) % (2 * edge);
    return Math.min(wrap > edge ? 2 * edge - wrap : wrap, edge - .001);
  }
  return (x,y,k,lod=0) => {
    x = mirror((x - viewportWidth / 2) / scale + (width - 1) / 2, width);
    y = mirror((y - viewportHeight / 2) / scale + (height - 1) / 2, height);
    const p = ((y|0)*width + (x|0))*4+k, q = p+width*4;
    const dx = x%1,dy = y%1;
    const a = planes[lod|0], b = planes[Math.min(3,(lod|0)+1)];
    const u = mix(mix(a[p],a[p+4],dx),mix(a[q],a[q+4],dx),dy);
    const v = mix(mix(b[p],b[p+4],dx),mix(b[q],b[q+4],dx),dy);
    return mix(u,v,lod%1);
  };
}

export function crystal(read, { x, y, w, h, radius, scale = 1, mode = "water", depth = 1, light = false, taps=3 }) {
  if (typeof read !== "function" || ![x, y, w, h, scale, radius, depth].every(Number.isFinite)
      || Math.min(w, h, scale) <= 0 || Math.min(radius, depth) < 0 || depth > 8
      || !Number.isInteger(taps) || taps < 1 || taps > 4) throw Error("Invalid surface settings");
  const W = Math.round(w*scale), H = Math.round(h*scale);
  if (W < 1 || H < 1 || W > 1920 || H > 1200 || W*H > 1024*240) throw Error("Invalid glass dimensions");
  const pixels = new Uint8ClampedArray(W*H*4);
  const r = Math.min(radius,w/2,h/2);
  const band = (light ? 7.4 : 8.4)*Math.pow(h/68,.72);
  const isAmber = mode === "ember";
  const white = isAmber ? [255,251,229] : [239,252,255];
  const edge = isAmber ? [255,137,63] : [67,173,255];
  const ink = isAmber ? [37,16,34] : [5,23,47];
  const tint = isAmber ? [255,161,43] : [19,184,255];
  const shade = isAmber ? [112,49,46] : [9,67,119];
  const ambient = isAmber ? [201,75,29] : [36,131,242];
  function shadePoint(u,v,dst){
    const a=u-w/2, b=v-h/2, sx=Math.sign(a), sy=Math.sign(b);
    const qx=Math.abs(a)-w/2+r, qy=Math.abs(b)-h/2+r;
    let nx=Math.max(qx,0),ny=Math.max(qy,0);
    const m=Math.sqrt(nx*nx+ny*ny);
    const d=r-m-Math.min(Math.max(qx,qy),0);
    if(d<0)return;
    if(m>0){nx=nx/m*sx;ny=ny/m*sy;}
    else if(qx>qy)nx=sx;else ny=sy;
    const z=d/band, U=u/w,V=v/h;
    const bevel = ease(2.75,.02,z);
    const bend = depth * (band * (7.4 * bell(z,.04,.62) - 3.9 * bell(z,.85,.42) - .83 * bell(z,1.5,.63)));
    const ripple = Math.sin(U*11+V*1.4)*Math.cos(V*3+U*4);
    const lens = Math.min(1, depth);
    const rx = x + u - lens * a * (light ? .14 : .06) + nx * bend
      + depth * (ripple * 4 + nx * bevel * Math.sin(U * 15 + V * 3) * 6);
    const ry = y + v - lens * (.18 * b + .26 * h) + ny * bend
      + depth * (ripple * 5 + ny * bevel * Math.cos(U * 24) * 6);
    const dispersion = (bell(z,.55,.6)*5.1+bell(z,1.35,.32)*1.7)*depth;
    const lod = mix(h<50 ? 1.68 : .81,.18,bevel);
    // Mirror the landscape in the convex shoulder of the glass.
    const mx=x+u+nx*(60+50*z)+ny*(15*Math.sin(U*6+z*.5));
    const my=y+v-(1.11*h+108)+ny*(89*z-31)+nx*Math.sin(z*4.5)*41;
    const angle = Math.atan2(ny,nx);
    const along = U*11.5+V*4.8+angle*2;
    const facing = nx*-.71+ny*-.7;
    const fromLeft = Math.pow(Math.max(0,facing),4);
    const fromRight = Math.pow(Math.max(0,-facing),5);
    const power=.50+.50*Math.cos(along);
    const moon=bell(U,.115,.16),fire=bell(U,.69,.12);
    const fresnel=ease(.69,.03,z);
    const bright=limit(.05+fromLeft*.38+fromRight*.52+power*.48+moon*.42+fire*.14);
    const strip=bell(z,.118,.035+.071*bright);
    const lip=bell(z,.54,.17);
    const flash=bell(z,.24,.25)*(.2+.7*fromRight+.62*fromLeft+.21*power);
    const halo=bell(z,.83,.58);
    const sheen=bell(z,1.2+.15*Math.sin(along),.074)*(.34+.66*power);
    const dark=bell(z,.55,.26);
    const direct=bell(z,.09,.07);
    const focal=bell(z,.8+.12*Math.cos(along),.12+.21*power);
    const broad=bell(z,1.13,.71);
    const arc = Math.pow(Math.max(0,.56*nx+.8*ny),7)+.66*Math.pow(Math.max(0,-.46*nx-.8*ny),9);
    const veil = .21+.08*Math.sin(7.5*U-2*V)+.125*(1-V);
    const spec = Math.max(0,.38+.6*Math.sin(17*U-5*V+angle*2));
    for(let k=0;k<3;k++){
      const spread=(k-1)*dispersion;
      const scene=read(rx+nx*spread,ry+ny*spread,k,lod);
      const through=read(x+u,y+v,k,1.64);
      const reflection=read(mx+nx*spread,my+ny*spread,k,.95);
      const inside=read(x+u-9+nx*12,y+v-71+(2*V-1)*16,k,2.1);
      let core=scene*(.89+bevel*.26)+through*.1+ink[k]*.23+inside*(.13+veil*.1);
      core+=ambient[k]*(.06+.09*bell(U,.27,.14)+.03*(1-V));
      core+=white[k]*(.015+.024*(1-V));
      core*=(h<=50?.43:(.57+.37*ease(.19,.46,U)));
      if(isAmber && !light) core=mix(ink[k],core,h<=50?.71:.58)+.057*white[k];
      if(light){
        core=mix(tint[k],white[k],.06+.72*(1-V))*(.54+.22*bell(V,.49,.28))+scene*(.42+.08*bevel)+through*.18;
        core+=white[k]*(.065*ease(.48,.05,V))+.13*reflection*bell(V,.76,.26)+ambient[k]*(.22*(1-bevel));
      }
      // Fresnel reflection, a dark band inside the bevel and a second, focused reflection.
      const glint=mix(core,reflection*((isAmber?.63:1.03)+.6*spec),.27*broad+.39*fresnel);
      let c=glint*(1-(light ? .38 : .71)*dark-(light ? .11 : .29)*bell(z,1.55,.51));
      c+=edge[k]*(.23*halo+.13*fresnel)*(.23+.55*power+.29*arc);
      c+=white[k]*(.33*focal*arc+.08*broad*arc+.11*sheen);
      c+=reflection*(.43*focal+.12*broad*power);
      c+=white[k]*(.81*strip*bright+.25*flash+.09*direct*spec);
      c+=white[k]*.49*bell(z,.25,.16)*(fromLeft+fromRight)*spec;
      c+=edge[k]*.27*lip*bell(U,.19,.14);
      if(light)c+=shade[k]*(.12*fresnel+.14*broad);
      if(isAmber && light)c+=white[k]*(.085*bell(V,.34,.35))+(k===2 ? 29 : 0);
      const streak=bell(V,.78-.35*Math.sin(U*4.5-.3),.09);
      c+=white[k]*(.062*streak+.033*bell(U,.03+.035*V,.07));
      const a1=bell(U,.061-.042*Math.sin(V*2.4),.061),a2=bell(U,.929+.051*Math.sin(V*2.4),.081);
      c+=white[k]*(.21*a1*bell(V,.26,.12)+.13*a2*bell(V,.74,.09));
      if(!light) c+=reflection*(isAmber ? .21 : .37)*bell(z,.88,.4)*(.3+power);
      if(light) c=mix(c,shade[k]*.77+through*.16,.42*bell(z,.71,.25));
      dst[k]+=limit(c,0,255);
    }
    dst[3]++;
  }
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const sum=[0,0,0,0];
    for(let m=0;m<taps;m++)for(let n=0;n<taps;n++)
      shadePoint((i+(m+.5)/taps)*w/W,(j+(n+.5)/taps)*h/H,sum);
    const p=(j*W+i)*4;
    if(sum[3])for(let c=0;c<3;c++)pixels[p+c]=sum[c]/sum[3];
    pixels[p+3]=sum[3]*255/(taps*taps);
  }
  return {width:W,height:H,data:pixels};
}