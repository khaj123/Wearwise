/* Shared wearwise demo data and matching rules.
   Loaded by the app (index.html) and by the browser extension (extension/data.js is a copy made by build.py).
   All products, prices and ratings are illustrative sample data. */
var WEARWISE_DATA = (function () {
  const items = [
    {id:'shirt',kind:'shirt',name:'Cream linen shirt',brand:'Nobody’s Child',source:'Vinted',seller:'@hannah_rewears',price:18,rrp:65,delivery:3.49,category:'Tops',material:'Linen',composition:'100% linen',size:'10',condition:'Excellent',styles:['Casual','Minimal','Classic'],desc:'A relaxed cream linen shirt with a button-through front. An easy everyday layer.'},
    {id:'knit',kind:'knit',name:'Oatmeal wool jumper',brand:'Albaray',source:'Depop',seller:'@slowknits',price:24,rrp:75,delivery:3.49,category:'Knitwear',material:'Wool',composition:'Wool',size:'M',condition:'Very good',styles:['Casual','Vintage','Minimal','Cottagecore'],desc:'A soft oatmeal knit with a relaxed silhouette and ribbed cuffs.'},
    {id:'jeans',kind:'jeans',name:'Dark wash straight jeans',brand:'Levi’s',source:'eBay',seller:'denim_depot_uk',price:22,rrp:90,delivery:3.49,category:'Denim',material:'Cotton',composition:'Cotton denim',size:'28',condition:'Good',styles:['Casual','Vintage','Y2K','Streetwear'],desc:'Classic straight-leg denim in a dark indigo wash.'},
    {id:'tee',kind:'tee',name:'Organic cotton tee',brand:'Kowtow',source:'Kowtow',seller:'Kowtow',price:45,rrp:45,delivery:0,category:'Tops',material:'Cotton',composition:'Organic cotton',size:'10',condition:'New',verified:true,rating:5,styles:['Casual','Minimal','Classic'],desc:'A timeless organic cotton tee with a clean, relaxed fit.'},
    {id:'slip',kind:'dress',name:'Rose slip midi dress',brand:'People Tree',source:'People Tree',seller:'People Tree',price:95,rrp:95,delivery:0,category:'Dresses',material:'Viscose',composition:'TENCEL™ lyocell',size:'10',condition:'New',verified:true,rating:5,styles:['Occasionwear','Minimal','Romantic'],desc:'A fluid midi-length slip dress in a dusty rose shade.'},
    {id:'olive',kind:'coat',name:'Olive wool overcoat',brand:'& Other Stories',source:'Vinted',seller:'@closet.clearout',price:46,rrp:160,delivery:3.99,category:'Outerwear',material:'Wool',composition:'Recycled wool blend',size:'M',condition:'Excellent',styles:['Smart','Classic','Vintage'],desc:'An olive tailored wool coat, perfect for layering.'},
    {id:'boots',kind:'shoes',name:'Brown leather boots',brand:'Vagabond',source:'Vinted',seller:'@walkthisway',price:38,rrp:120,delivery:3.49,category:'Shoes',material:'Leather',composition:'Leather',size:'UK 5',condition:'Good',styles:['Casual','Vintage','Classic'],desc:'Rich brown leather ankle boots with a comfortable block heel.'},
    {id:'scarf',kind:'scarf',name:'Rust silk scarf',brand:'Vintage',source:'eBay',seller:'retro_rails',price:9,rrp:45,delivery:2.99,category:'Accessories',material:'Silk',composition:'Silk',size:'One size',condition:'Excellent',styles:['Vintage','Classic','Y2K','Cottagecore'],desc:'A rust-toned silk scarf for a little colour and texture.'}
  ];
  const initialWardrobe = [
    {id:'w1',img:'shirt',kind:'shirt',name:'Cream linen shirt',category:'Tops',worn:15,colour:'Cream'},
    {id:'w2',img:'jeans',kind:'jeans',name:'Vintage straight jeans',category:'Denim',worn:22,colour:'Blue'},
    {id:'w3',img:'knit',kind:'knit',name:'Oatmeal knit jumper',category:'Knitwear',worn:18,colour:'Oatmeal'},
    {id:'w4',img:'boots',kind:'shoes',name:'Brown leather boots',category:'Shoes',worn:30,colour:'Brown'},
    {id:'w5',img:'scarf',kind:'scarf',name:'Rust silk scarf',category:'Accessories',worn:8,colour:'Rust'},
    {id:'w6',img:'tote',kind:'bag',name:'Canvas tote',category:'Bags',worn:12,colour:'Cream'},
    {id:'w7',img:'dress',kind:'dress',name:'Floral midi dress',category:'Dresses',worn:3,colour:'Mauve'}
  ];
  /* Clothing type keywords, checked in order (e.g. "t-shirt" before "shirt"). */
  const kinds = [
    ['dress',/\b(dress|gown|pinafore)\b/i],
    ['tee',/\b(t-?shirt|tee|vest top|tank)\b/i],
    ['shirt',/\b(shirt|blouse|overshirt)\b/i],
    ['knit',/\b(jumper|sweater|knit|knitted|cardigan|hoodie|sweatshirt|pullover)\b/i],
    ['jeans',/\b(jeans?|denim)\b/i],
    ['trousers',/\b(trousers|pants|chinos|joggers|leggings)\b/i],
    ['coat',/\b(coat|jacket|trench|parka|blazer|overcoat|puffer)\b/i],
    ['shoes',/\b(boots?|shoes?|trainers|sneakers|loafers|heels|sandals)\b/i],
    ['scarf',/\b(scarf|shawl)\b/i],
    ['bag',/\b(bag|tote|handbag|backpack)\b/i]
  ];
  const categoryKind = {Tops:'shirt',Knitwear:'knit',Dresses:'dress',Denim:'jeans',Outerwear:'coat',Shoes:'shoes',Bags:'bag',Accessories:'scarf'};
  const kindOf = (text, category) => {
    for (const [k, re] of kinds) if (re.test(text || '')) return k;
    return categoryKind[category] || '';
  };
  const money = n => `£${Number(n).toFixed(Number(n) % 1 ? 2 : 0)}`;
  const total = p => p.price + (p.delivery || 0);
  /* Every enabled preference must pass. `original` is the original item's total cost. */
  const match = (prefs, notifications, p, original) => {
    const f = prefs || {};
    if (notifications && notifications.browser === false) return {ok:false,reason:'Browser shopping assistant notifications are off.'};
    if (!f.second && !p.verified) return {ok:false,reason:'Second-hand options are turned off.'};
    if (f.price && total(p) >= original) return {ok:false,reason:'The alternative is not cheaper including delivery.'};
    if (f.style && (!f.styles?.length || !f.styles.some(s => p.styles.includes(s)))) return {ok:false,reason:'The alternative does not match your selected styles.'};
    if (f.material && (!f.materials?.length || !f.materials.includes(p.material))) return {ok:false,reason:'The alternative does not match your selected materials.'};
    const reasons = [];
    if (total(p) < original) reasons.push(`${money(original - total(p))} cheaper including delivery`);
    reasons.push(p.verified ? 'Verified sustainable brand' : 'Second-hand · nothing newly made');
    if (f.style) reasons.push('Matches your ' + f.styles.find(s => p.styles.includes(s)) + ' style');
    if (f.material) reasons.push('Matches your ' + p.material.toLowerCase() + ' preference');
    return {ok:true,reasons};
  };
  /* Sustainable brands shown in the app: new items only, Good On You rating Great (5/5). Sample ratings. */
  const greatBrands = [...new Set(items.filter(i => i.verified && i.rating === 5).map(i => i.brand))];
  return {items, initialWardrobe, greatBrands, kindOf, match, money, total, KEY:'wearwise-research-v1'};
})();
