/* Sithu Baby Corner: homepage photos are sourced only from SBC Management. */
(function () {
  'use strict';

  function startPhotos() {
    var root = document.getElementById('sbc-home-photo-slider');
    if (!root) {
      if (!window.__sbcPhotoRetry) {
        window.__sbcPhotoRetry = true;
        document.addEventListener('DOMContentLoaded', startPhotos, { once: true });
      }
      return;
    }
    if (root.dataset.sbcPhotoManagementOnly === 'loading' ||
        root.dataset.sbcPhotoManagementOnly === 'true') return;

    root.dataset.sbcPhotoManagementOnly = 'loading';
    root.dataset.photoLoadError = '';
    var dotsRoot = root.querySelector('.dots');
    var shade = root.querySelector('.shade');
    if (!dotsRoot || !shade) {
      root.dataset.photoLoadError = 'Homepage photo slider markup is incomplete.';
      root.dataset.sbcPhotoManagementOnly = 'error';
      return;
    }

    function imageUrlOptions(raw) {
      var value = String(raw || '').trim();
      if (!value) return [];
      try {
        var url = new URL(value, window.location.href);
        if (url.protocol !== 'http:' && url.protocol !== 'https:') return [];
        if (/(^|\\.)drive\\.google\\.com$/i.test(url.hostname)) {
          var match = url.pathname.match(/\\/file\\/d\\/([^/]+)/i);
          var id = (match && match[1]) || url.searchParams.get('id') || '';
          if (id) {
            var encoded = encodeURIComponent(id);
            return [
              'https://drive.google.com/thumbnail?id=' + encoded + '&sz=w2000',
              'https://drive.google.com/uc?export=view&id=' + encoded,
              'https://lh3.googleusercontent.com/d/' + encoded
            ];
          }
        }
        return [url.href];
      } catch (e) {
        return [];
      }
    }

    function preload(url) {
      return new Promise(function (resolve) {
        var img = new Image();
        var finished = false;
        function done(result) {
          if (finished) return;
          finished = true;
          resolve(result);
        }
        img.onload = function () { done(url); };
        img.onerror = function () { done(''); };
        img.src = url;
        window.setTimeout(function () { done(''); }, 12000);
      });
    }

    async function loadPhoto(raw) {
      var options = imageUrlOptions(raw);
      for (var i = 0; i < options.length; i += 1) {
        var result = await preload(options[i]);
        if (result) return result;
      }
      return '';
    }

    var slides = [];
    var current = 0;
    var rotation = null;

    function show(index) {
      if (!slides.length) return;
      current = (index + slides.length) % slides.length;
      slides.forEach(function (slide, i) {
        var active = i === current;
        slide.classList.toggle('active', active);
        slide.setAttribute('aria-hidden', active ? 'false' : 'true');
      });
      dotsRoot.querySelectorAll('.dot').forEach(function (dot, i) {
        var active = i === current;
        dot.classList.toggle('active', active);
        dot.setAttribute('aria-current', active ? 'true' : 'false');
      });
    }

    async function loadManagedPhotos() {
      try {
        var response = await fetch('/api/homeintro?photos=' + Date.now(), {
          method: 'GET',
          cache: 'no-store',
          headers: { 'Accept': 'application/json' }
        });
        if (!response.ok) throw new Error('SBC Management photo request failed: HTTP ' + response.status);
        var payload = await response.json();
        var data = payload && payload.data ? payload.data : payload;
        var managed = Array.isArray(data && data.photos) ? data.photos : [];
        var loaded = await Promise.all(managed.map(function (item) {
          return loadPhoto(item && item.imageUrl);
        }));
        var valid = loaded.filter(Boolean);
        if (!valid.length) throw new Error('SBC Management returned no usable homepage photos.');

        root.querySelectorAll('.slide').forEach(function (slide) { slide.remove(); });
        slides = valid.map(function (url, i) {
          var slide = document.createElement('div');
          slide.className = 'slide';
          slide.setAttribute('aria-hidden', 'true');
          slide.style.backgroundImage = 'url("' + url.replace(/"/g, '%22') + '")';
          slide.dataset.managementPhoto = String(i + 1);
          root.insertBefore(slide, shade);
          return slide;
        });

        dotsRoot.replaceChildren();
        slides.forEach(function (_, i) {
          var dot = document.createElement('button');
          dot.type = 'button';
          dot.className = 'dot';
          dot.setAttribute('aria-label', 'Show management photo ' + (i + 1));
          dot.addEventListener('click', function () { show(i); });
          dotsRoot.appendChild(dot);
        });

        root.dataset.photoCount = String(slides.length);
        root.dataset.sbcPhotoManagementOnly = 'true';
        root.dataset.photoLoadError = '';
        show(0);
        if (slides.length > 1) {
          rotation = window.setInterval(function () { show(current + 1); }, 7000);
        }
      } catch (error) {
        root.dataset.sbcPhotoManagementOnly = 'error';
        root.dataset.photoLoadError = String(error && error.message || error);
        console.error('SBC Management homepage photo loader:', error);
      }
    }

    loadManagedPhotos();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startPhotos, { once: true });
  } else {
    startPhotos();
  }
})();
