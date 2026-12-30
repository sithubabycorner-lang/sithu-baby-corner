/* Sithu Baby Corner: subtle, non-blocking loading feedback. */
(function () {
  'use strict';
  var loadingPattern = /^(loading|please wait|fetching|updating|preparing)\b/i;

  function markStatus(node) {
    if (!node || node.nodeType !== 1) return;
    if (node.closest && node.closest('script,style,button,input,textarea,select')) return;
    var text = (node.children.length ? '' : node.textContent || '').trim();
    var shouldLoad = text.length > 0 && text.length < 100 && loadingPattern.test(text);
    node.classList.toggle('sbc-loading-status', shouldLoad);
  }

  function scan(root) {
    if (!root || root.nodeType !== 1) return;
    markStatus(root);
    root.querySelectorAll('*').forEach(markStatus);
  }

  function watchImages(root) {
    if (!root || root.nodeType !== 1) return;
    root.querySelectorAll('img').forEach(function (img) {
      function ready() { img.classList.add('sbc-image-ready'); }
      if (img.complete && img.naturalWidth > 0) ready();
      else {
        img.addEventListener('load', ready, { once: true });
        img.addEventListener('error', ready, { once: true });
      }
    });
  }

  function init() {
    scan(document.body);
    watchImages(document.body);
    var observer = new MutationObserver(function (records) {
      records.forEach(function (record) {
        if (record.type === 'characterData') {
          markStatus(record.target.parentElement);
        }
        record.addedNodes.forEach(function (node) {
          if (node.nodeType === 1) {
            scan(node);
            watchImages(node);
          } else if (node.nodeType === 3 && node.parentElement) {
            markStatus(node.parentElement);
          }
        });
        if (record.type === 'childList' && record.target.nodeType === 1) {
          markStatus(record.target);
        }
      });
    });
    observer.observe(document.body, { subtree: true, childList: true, characterData: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
