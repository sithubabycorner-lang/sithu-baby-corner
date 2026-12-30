/* Sithu Baby Corner: homepage photos are sourced only from SBC Management. */
(function () {
  'use strict';
  var LAST_PHOTO_KEY = 'sbc_home_intro_last_photo_v1';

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
        if (/(^|\.)drive\.google\.com$/i.test(url.hostname)) {
          var match = url.pathname.match(/\/file\/d\/([^/]+)/i);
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
      } catch (e) { return []; }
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
    var rotationStarted = false;
    var firstManagedPhotoShown = false;
    var hasCachedPhoto = false;

    function addSlide(url) {
      if (!url || slides.some(function (item) { return item.dataset.photoUrl === url; })) return;
      var slide = document.createElement('div');
      slide.className = 'slide';
      slide.setAttribute('aria-hidden', 'true');
      slide.style.backgroundImage = 'url("' + url.replace(/"/g, '%22') + '")';
      slide.dataset.managementPhoto = String(slides.length + 1);
      slide.dataset.photoUrl = url;
      root.insertBefore(slide, shade);
      slides.push(slide);

      var dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'dot';
      dot.setAttribute('aria-label', 'Show management photo ' + slides.length);
      var dotIndex = slides.length - 1;
      dot.addEventListener('click', function () { show(dotIndex); });
      dotsRoot.appendChild(dot);
      root.dataset.photoCount = String(slides.length);
      return slide;
    }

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

    function startRotation() {
      if (rotationStarted || slides.length < 2) return;
      rotationStarted = true;
      rotation = window.setInterval(function () { show(current + 1); }, 7000);
    }

    // Reuse the last successfully displayed Management photo immediately on repeat visits.
    try {
      var lastPhoto = window.localStorage.getItem(LAST_PHOTO_KEY);
      if (lastPhoto && /^https?:\/\//i.test(lastPhoto)) {
        addSlide(lastPhoto);
        hasCachedPhoto = true;
        show(0);
      }
    } catch (e) {}

    async function loadManagedPhotos() {
      try {
        var payload = await window.sbcGetHomeIntroData();
        var data = payload && payload.data ? payload.data : payload;
        var managed = Array.isArray(data && data.photos) ? data.photos : [];
        if (!managed.length) throw new Error('SBC Management has no homepage photos configured.');

        // Display the first available Management photo immediately; do not wait for every slide.
        for (var i = 0; i < managed.length; i += 1) {
          var url = await loadPhoto(managed[i] && managed[i].imageUrl);
          if (!url) continue;
          try { window.localStorage.setItem(LAST_PHOTO_KEY, url); } catch (e) {}
          addSlide(url);
          if (!firstManagedPhotoShown) {
            var managedIndex = slides.findIndex(function (item) { return item.dataset.photoUrl === url; });
            if (managedIndex >= 0) {
              if (!hasCachedPhoto) {
                // Let the new slide paint in its inactive state, then use the same
                // opacity/zoom transition as every later slideshow photo.
                window.requestAnimationFrame(function () { show(managedIndex); });
              } else {
                show(managedIndex);
              }
            }
            firstManagedPhotoShown = true;
          }
        }

        if (!slides.length) throw new Error('SBC Management returned no usable homepage photos.');
        root.dataset.photoCount = String(slides.length);
        root.dataset.sbcPhotoManagementOnly = 'true';
        root.dataset.photoLoadError = '';
        startRotation();
      } catch (error) {
        if (slides.length) {
          root.dataset.sbcPhotoManagementOnly = 'true';
          root.dataset.photoLoadError = '';
          startRotation();
        } else {
          root.dataset.sbcPhotoManagementOnly = 'error';
          root.dataset.photoLoadError = String(error && error.message || error);
          console.error('SBC Management homepage photo loader:', error);
        }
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
