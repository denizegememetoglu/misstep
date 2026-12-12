// Prints WCAG contrast ratios for the Misstep palette (used to fill docs/DESIGN.md).
const lum = (h) => { const c = [1,3,5].map(i => parseInt(h.slice(i,i+2),16)/255).map(v => v<=0.03928 ? v/12.92 : ((v+0.055)/1.055)**2.4); return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2]; };
const cr = (a,b) => { const [x,y]=[lum(a),lum(b)].sort((p,q)=>q-p); return ((x+0.05)/(y+0.05)).toFixed(2); };
const L = { paper:"#F5F1E8", surface:"#FFFEFB", ink:"#1B2030", ink2:"#474C5C", ink3:"#646A7A", edge:"#847D6D", red:"#B3261E", redw:"#FBEDEA", green:"#16693A", greenw:"#E7F3EA", amber:"#7F5208", amberw:"#FAF0D6", focus:"#2457D6" };
const D = { paper:"#13151B", surface:"#1B1E26", ink:"#EDE9DF", ink2:"#BABECA", ink3:"#9096A6", edge:"#6B7286", red:"#FF9C92", redw:"#3A2125", green:"#82DBA3", greenw:"#17301F", amber:"#F0C66E", amberw:"#33290F", focus:"#8DB4FF" };
for (const [n,P] of [["light",L],["dark",D]]) {
  console.log("--",n);
  for (const k of ["ink","ink2","ink3"]) console.log(k,"on surface",cr(P[k],P.surface),"on paper",cr(P[k],P.paper));
  console.log("red on surface",cr(P.red,P.surface),"red on redw",cr(P.red,P.redw),"ink on redw",cr(P.ink,P.redw));
  console.log("green on surface",cr(P.green,P.surface),"green on greenw",cr(P.green,P.greenw));
  console.log("amber on surface",cr(P.amber,P.surface),"amber on amberw",cr(P.amber,P.amberw));
  console.log("edge on surface (UI 3:1)",cr(P.edge,P.surface),"on paper",cr(P.edge,P.paper),"focus on surface",cr(P.focus,P.surface),"focus on paper",cr(P.focus,P.paper));
  console.log("button: surface on ink",cr(P.surface,P.ink));
}
