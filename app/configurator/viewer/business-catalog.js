export const catalog={
 currency:'CNY',basePrice:8000,
 colors:[{id:'walnut',name:'Natural brown',hex:'#986a42'},{id:'ivory',name:'Warm white',hex:'#e6e0d4'},{id:'red',name:'Crimson',hex:'#a62e36'},{id:'blue',name:'Deep blue',hex:'#285b7e'},{id:'black',name:'Graphite',hex:'#292d2e'}],
 batteries:[{id:'20',name:'48V 20Ah',meta:'Standard configuration'},{id:'35',name:'48V 35Ah',meta:'Extended capacity'}],
 motors:[{id:'750',name:'750W',meta:'Standard configuration'},{id:'1000',name:'1000W',meta:'Custom power option'},{id:'1200',name:'1200W',meta:'Custom power option'}],
 wheels:[{id:'original',name:'Original black',hex:'#222728',meta:'Black spoked wheels'},{id:'graphite',name:'Gunmetal',hex:'#72797c',meta:'Metallic grey finish'},{id:'silver',name:'Satin silver',hex:'#c1c5c6',meta:'Silver finish'}],
 materials:[{id:'wood',name:'Wood grain',meta:'Texture & soft clearcoat'},{id:'paint',name:'Matte paint',meta:'A soft, low-gloss finish'},{id:'metal',name:'Satin metal',meta:'A subtle metallic sheen'}],
 trims:[{id:'brown',name:'Caramel brown',meta:'Saddle & grips'},{id:'black',name:'Classic black',meta:'Saddle & grips'}],
 products:[
 {id:'frame-lock',name:'Frame lock',chineseName:'Frame lock',source:'procedural',description:'An illustrative parking-security accessory. Fit and specification require confirmation.'},
 {id:'alarm',name:'Sound alarm',chineseName:'Sound alarm',source:'procedural',description:'An illustrative compact alarm. Fit and specification require confirmation.'},
 {id:'rear-carrier',name:'Rear carrier',chineseName:'Rear carrier',source:'cad',nodeId:117,description:'Rear carrier shown using the original model component. Final capacity and fit are confirmed with PXID.'},
 {id:'front-carrier',name:'Front carrier',chineseName:'Front carrier',source:'procedural',description:'An illustrative front carrier for light everyday items. Fit and specification require confirmation.'},
 {id:'side-bag',name:'Commuter bag',chineseName:'Commuter bag',source:'procedural',sides:true,requires:['rear-carrier'],description:'An illustrative side bag, shown on the left, right or both sides. Requires a rear carrier.'},
 {id:'phone-mount',name:'Phone mount',chineseName:'Phone mount',source:'procedural',description:'An illustrative handlebar phone holder. Fit and specification require confirmation.'},
 {id:'bottle-kit',name:'Bottle kit',chineseName:'Bottle kit',source:'procedural',description:'An illustrative bottle and holder. Fit and specification require confirmation.'},
 {id:'mirror-set',name:'Mirror set',chineseName:'Mirror set',source:'procedural',description:'Illustrative rear-view mirrors. Fit and specification require confirmation.'}
 ]
};
// Temporary working amounts requested by the owner. Replace this one data block
// with the final price list; UI, RFQ, email and exports all use it.
const optionPrices={colors:{walnut:0,ivory:0,red:199,blue:199,black:0},batteries:{20:0,35:1299},motors:{750:0,1000:499,1200:899},wheels:{original:0,graphite:199,silver:299},materials:{wood:0,paint:0,metal:399},trims:{brown:0,black:99}};
for(const [collection,prices]of Object.entries(optionPrices))for(const item of catalog[collection]){item.price=prices[item.id];item.code=({colors:'CLR',batteries:'BAT',motors:'MOT',wheels:'WHL',materials:'FIN',trims:'TRM'})[collection]+'-'+item.id.toUpperCase();}
catalog.categories=[{id:'security',name:'Security & protection'},{id:'utility',name:'Carriers & bags'},{id:'extras',name:'Ride essentials'}];
const productData={'frame-lock':[129,'security','Rear frame mount'],alarm:[99,'security','Seatpost mount'],'rear-carrier':[299,'utility','Original P5 rear carrier'],'front-carrier':[259,'utility','Front fork mount'],'side-bag':[199,'utility','Left, right or both sides'],'phone-mount':[99,'extras','Handlebar mount'],'bottle-kit':[79,'extras','Frame mount'],'mirror-set':[149,'extras','Pair of handlebar mirrors']};
for(const p of catalog.products){[p.price,p.category,p.meta]=productData[p.id];p.code='ACC-'+p.id.toUpperCase();}
export const defaults=()=>({color:'walnut',battery:'20',motor:'750',wheels:'original',material:'wood',trim:'brown',selected:[],bagSide:'left'});
export function normalize(input={}){const s=defaults();for(const [k,c]of Object.entries({color:'colors',battery:'batteries',motor:'motors',wheels:'wheels',material:'materials',trim:'trims'}))if(catalog[c].some(o=>o.id===input[k]))s[k]=input[k];s.selected=catalog.products.filter(o=>Array.isArray(input.selected)&&input.selected.includes(o.id)).map(o=>o.id);if(s.selected.includes('side-bag')&&!s.selected.includes('rear-carrier'))s.selected.push('rear-carrier');if(['left','right','both'].includes(input.bagSide))s.bagSide=input.bagSide;return s;}
export const money=value=>'¥'+Number(value).toLocaleString('en-US',{maximumFractionDigits:0});
export const normalizeQuantity=value=>Math.max(1,Math.min(100000,Math.round(Number(value)||1)));
export function configLines(state){
 const map={color:['colors','Panel color'],battery:['batteries','Battery'],motor:['motors','Motor'],wheels:['wheels','Wheel finish'],material:['materials','Surface finish'],trim:['trims','Saddle & grips']};
 const lines=[{category:'Model',name:'PXID Antelope P5',code:'P5-BASE',spec:'Complete bicycle',unitPrice:catalog.basePrice,unitsPerBike:1,price:catalog.basePrice}];
 for(const [key,[collection,category]]of Object.entries(map)){const item=catalog[collection].find(o=>o.id===state[key]);lines.push({category,name:item.name,code:item.code,spec:item.meta||'Panel finish',unitPrice:item.price,unitsPerBike:1,price:item.price});}
 for(const p of catalog.products.filter(p=>state.selected.includes(p.id))){const units=p.sides&&state.bagSide==='both'?2:1;lines.push({category:'Accessory',name:p.name+(p.sides?' · '+({left:'Left',right:'Right',both:'Both sides'})[state.bagSide]:''),code:p.code,spec:p.meta,unitPrice:p.price,unitsPerBike:units,price:p.price*units,productId:p.id});}
 return lines;
}
export const calculateTotal=state=>configLines(state).reduce((sum,line)=>sum+line.price,0);
