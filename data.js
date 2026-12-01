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
    {id:'scarf',kind:'scarf',name:'Rust silk scarf',brand:'Vintage',source:'eBay',seller:'retro_rails',price:9,rrp:45,delivery:2.99,category:'Accessories',material:'Silk',composition:'Silk',size:'One size',condition:'Excellent',styles:['Vintage','Classic','Y2K','Cottagecore'],desc:'A rust-toned silk scarf for a little colour and texture.'},
    {id:'hoodie_sage',kind:'knit',name:'Sage cotton hoodie',brand:'Arket',source:'Vinted',seller:'@greenrails',price:14,rrp:55,delivery:3.49,category:'Tops',material:'Cotton',composition:'Organic cotton',size:'S',condition:'Very good',styles:['Casual','Streetwear','Sporty','Minimal'],desc:'A soft brushed-back hoodie in a muted sage green.'},
    {id:'dress_lilac',kind:'dress',name:'Lilac floral tea dress',brand:'Monki',source:'Vinted',seller:'@petal.preloved',price:16,rrp:45,delivery:3.49,category:'Dresses',material:'Viscose',composition:'Viscose',size:'10',condition:'Excellent',styles:['Cottagecore','Vintage','Romantic','Casual'],desc:'A puff-sleeve floral tea dress in lilac, made for spring.'},
    {id:'slip_mauve',kind:'dress',name:'Mauve satin slip dress',brand:'& Other Stories',source:'Depop',seller:'@nightout.closet',price:18,rrp:69,delivery:3.49,category:'Dresses',material:'Viscose',composition:'Satin-finish viscose',size:'8',condition:'Very good',styles:['Occasionwear','Romantic','Y2K','Minimal'],desc:'A cowl-neck satin slip dress in a soft mauve.'},
    {id:'olive_camel',kind:'coat',name:'Camel wool coat',brand:'Whistles',source:'Vinted',seller:'@capsule.edit',price:34,rrp:199,delivery:3.99,category:'Outerwear',material:'Wool',composition:'Wool blend',size:'M',condition:'Good',styles:['Smart','Classic','Minimal','Vintage'],desc:'A long double-breasted camel coat that goes with everything.'},
    {id:'tee_used',kind:'tee',name:'Pre-loved organic tee',brand:'Kowtow',source:'Depop',seller:'@basics.again',price:12,rrp:45,delivery:2.99,category:'Tops',material:'Cotton',composition:'Organic cotton',size:'10',condition:'Very good',styles:['Casual','Minimal','Classic'],desc:'The same timeless organic cotton tee, worn a handful of times.'},
    {id:'jeans_black',kind:'jeans',name:'Organic black straight jeans',brand:'MUD Jeans',source:'MUD Jeans',seller:'MUD Jeans',price:99,rrp:99,delivery:0,category:'Denim',material:'Cotton',composition:'Organic & recycled cotton',size:'28',condition:'New',verified:true,rating:5,styles:['Casual','Minimal','Streetwear'],desc:'Straight-leg jeans made with recycled denim and organic cotton.'}
  ];
  /* Fictional high-street products used by the demo shop and the in-app assistant preview. */
  const retail = [
    {id:'trench',name:'Long belted trench coat',price:59.99,img:'coat',material:'68% cotton, 32% polyester',desc:'A long double-breasted trench with a tie belt.'},
    {id:'shirt',name:'Linen blend relaxed shirt',price:35.99,img:'original',material:'55% linen, 45% viscose',desc:'A relaxed shirt in a breathable linen blend.'},
    {id:'hoodie',name:'Grey cotton hoodie',price:30,img:'hoodie',material:'80% cotton, 20% polyester',desc:'A soft brushed-back hoodie with a kangaroo pocket.'},
    {id:'knit',name:'Rust chunky knit jumper',price:39.99,img:'knit_rust',material:'70% acrylic, 30% wool',desc:'A cosy chunky knit in a warm rust tone.'},
    {id:'jeans',name:'Light wash straight jeans',price:45.99,img:'jeans_light',material:'99% cotton, 1% elastane',desc:'Classic straight-leg jeans in a light wash.'},
    {id:'dress',name:'Floral midi dress',price:49.99,img:'dress',material:'100% polyester',desc:'A puff-sleeve floral midi dress.'},
    {id:'slip',name:'Black satin slip dress',price:45.99,img:'slip_black',material:'100% polyester',desc:'A cowl-neck satin slip dress for evenings out.'},
    {id:'boots',name:'Black leather ankle boots',price:79.99,img:'boots_black',material:'Leather upper, rubber sole',desc:'Block-heel ankle boots with a side zip.'},
    {id:'scarf',name:'Navy silk-feel scarf',price:25.99,img:'scarf_navy',material:'100% polyester',desc:'A soft square scarf in deep navy.'}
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
  /* Every enabled preference must pass; returns the cheapest qualifying alternative of the same kind. */
  const alternatives = (prefs, notifications, kind, original) => items.filter(i => i.kind === kind)
    .map(item => ({item, m: match(prefs, notifications, item, original)}))
    .sort((a, b) => (b.m.ok - a.m.ok) || (total(a.item) - total(b.item)));
  return {items, retail, alternatives, initialWardrobe, greatBrands, kindOf, match, money, total, KEY:'wearwise-research-v1'};
})();
