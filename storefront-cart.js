/* SBC customer storefront shared cart storage. Session-only by design. */
(function () {
  const KEY = 'sbcCustomerCartV1';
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
  function read() {
    try { return clean(JSON.parse(sessionStorage.getItem(KEY) || '{}')); }
    catch (_) { return {}; }
  }
  function save(cart) {
    const safe = clean(cart);
    try { sessionStorage.setItem(KEY, JSON.stringify(safe)); } catch (_) {}
    return safe;
  }
  function set(code, quantity) {
    const cart = read();
    const key = String(code || '').trim();
    if (!key) return cart;
    const qty = Math.max(1, Math.min(1000, Math.floor(Number(quantity) || 1)));
    cart[key] = qty;
    return save(cart);
  }
  function remove(code) {
    const cart = read();
    delete cart[String(code || '').trim()];
    return save(cart);
  }
  function clear() { return save({}); }
  window.SBCStorefrontCart = { key: KEY, read, save, set, remove, clear, count: () => Object.keys(read()).length };
})();