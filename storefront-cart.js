/* SBC customer storefront shared cart storage. Session-only by design. */
(function () {
  const KEY = 'sbcCustomerCartV1';
  const VARIANT_KEY = 'sbcCustomerCartVariantsV1';
  function clean(value) {
    const source = value && typeof value === 'object' ? value : {};
    const result = {};
    Object.keys(source).forEach(key => {
      const code = String(key || '').trim();
      const quantity = Number(source[key]);
      if (code && Number.isInteger(quantity) && quantity > 0) result[code] = Math.min(quantity, 1000);
    });
    return result;
  }
  function read() { try { return clean(JSON.parse(sessionStorage.getItem(KEY) || '{}')); } catch (_) { return {}; } }
  function save(cart) { const safe=clean(cart);try{sessionStorage.setItem(KEY,JSON.stringify(safe));}catch(_){}return safe; }
  function readVariants(){try{const v=JSON.parse(sessionStorage.getItem(VARIANT_KEY)||'{}');return v&&typeof v==='object'?v:{};}catch(_){return {};}}
  function saveVariants(value){const src=value&&typeof value==='object'?value:{},safe={};Object.keys(src).forEach(code=>{const v=src[code];if(v&&typeof v==='object')safe[String(code)]={colour:String(v.colour||''),style:String(v.style||''),size:String(v.size||'')};});try{sessionStorage.setItem(VARIANT_KEY,JSON.stringify(safe));}catch(_){}return safe;}
  function setVariant(code,kind,value){const all=readVariants(),key=String(code||'').trim();if(!key||!['colour','style','size'].includes(kind))return all;all[key]=Object.assign({},all[key]||{},{[kind]:String(value||'')});return saveVariants(all);}
  function set(code,quantity){const cart=read(),key=String(code||'').trim();if(!key)return cart;cart[key]=Math.max(1,Math.min(1000,Math.floor(Number(quantity)||1)));return save(cart);}
  function remove(code){const key=String(code||'').trim(),cart=read(),variants=readVariants();delete cart[key];delete variants[key];saveVariants(variants);return save(cart);}
  function clear(){saveVariants({});return save({});}
  window.SBCStorefrontCart={key:KEY,read,save,set,remove,clear,readVariants,saveVariants,setVariant,count:()=>Object.values(read()).reduce((n,q)=>n+Number(q||0),0)};
})();