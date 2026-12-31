/* ============================================================
   SYNTHESIZER ALIEN — Interactive Console Script
   - Animated Starfield Canvas
   - Real Web Audio API Cosmic Drone Synthesizer (user-triggered)
   - Lite YouTube Embeds + Theater Mode
   - Album / Mood / Search Filtering
   - Expandable Alien Origin Log
   ============================================================ */

(function () {
  const DATA = window.__SA_DATA__ || { albums: [], plugins: [], lore: [] };
  const allTracks = [];
  DATA.albums.forEach((album) => {
    album.tracks.forEach((track) => {
      allTracks.push({
        ...track,
        albumId: album.id,
        albumTitle: album.title,
        playlistUrl: album.playlistUrl,
        accent: album.accent
      });
    });
  });

  // --- Mobile Nav ---
  const navToggle = document.getElementById('nav-toggle');
  const navLinks = document.getElementById('nav-links');
  if (navToggle && navLinks) {
    navToggle.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', String(open));
    });
    navLinks.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => {
        navLinks.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // --- Starfield ---
  const canvas = document.getElementById('starfield');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (canvas && !reducedMotion) {
    const ctx = canvas.getContext('2d');
    let stars = [];
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      const count = Math.min(130, Math.floor((canvas.width * canvas.height) / 14000));
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: Math.random() * 1.45 + 0.3,
        a: Math.random() * 0.7 + 0.25,
        s: Math.random() * 0.015 + 0.004,
        tint: Math.random() > 0.8 ? '#22f3ff' : Math.random() > 0.85 ? '#f598ff' : '#dcecff'
      }));
    };
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const st of stars) {
        st.a += st.s;
        const alpha = 0.25 + Math.abs(Math.sin(st.a)) * 0.7;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = st.tint;
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      requestAnimationFrame(draw);
    };
    resize();
    window.addEventListener('resize', resize);
    draw();
  }

  // --- Lite YouTube Player & Theater Mode ---
  let activeVideoId = DATA.latestVideoId || (allTracks[0] && allTracks[0].id) || 'Kgvj2clrVEc';
  const playerMount = document.getElementById('featured-player');
  const theaterMount = document.getElementById('theater-backdrop');
  const theaterSlot = document.getElementById('theater-slot');
  const playerHomeSlot = document.getElementById('player-home-slot');
  const playerCard = document.getElementById('player-shell');
  const theaterBtn = document.getElementById('theater-toggle');

  const metaCode = document.getElementById('player-code');
  const metaAlbum = document.getElementById('player-album');
  const metaTitle = document.getElementById('player-title');
  const metaDesc = document.getElementById('player-desc');
  const metaDur = document.getElementById('player-dur');
  const metaDate = document.getElementById('player-date');
  const metaYt = document.getElementById('player-yt-link');
  const metaPl = document.getElementById('player-pl-link');

  function ytThumb(id) {
    return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
  }

  function mountLiteEmbed(container, track, autoplay = false) {
    if (!container || !track) return;
    if (autoplay) {
      container.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${track.id}?autoplay=1&rel=0&modestbranding=1" title="${escapeHtml(track.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>`;
      return;
    }
    container.innerHTML = `
      <img src="${ytThumb(track.id)}" alt="${escapeHtml(track.title)} thumbnail" loading="eager" />
      <button class="lite-play-btn" type="button" aria-label="Play ${escapeHtml(track.title)}">
        <span class="play-orb">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>
        </span>
        <span class="play-caption">Click to Play Transmission · ${escapeHtml(track.duration)}</span>
      </button>
    `;
    const btn = container.querySelector('.lite-play-btn');
    btn?.addEventListener('click', () => mountLiteEmbed(container, track, true));
  }

  function loadTrack(videoId, autoplay = false, scrollToPlayer = false) {
    const track = allTracks.find((t) => t.id === videoId) || allTracks[0];
    if (!track) return;
    activeVideoId = track.id;

    if (metaCode) metaCode.textContent = track.code;
    if (metaAlbum) metaAlbum.textContent = track.albumTitle;
    if (metaTitle) metaTitle.textContent = track.title;
    if (metaDesc) metaDesc.textContent = track.description;
    if (metaDur) metaDur.textContent = `Duration: ${track.duration}`;
    if (metaDate) metaDate.textContent = `Transmitted: ${track.published}`;
    if (metaYt) metaYt.href = `https://www.youtube.com/watch?v=${track.id}`;
    if (metaPl) metaPl.href = track.playlistUrl;

    mountLiteEmbed(playerMount, track, autoplay);

    document.querySelectorAll('.track-card').forEach((card) => {
      card.classList.toggle('is-active', card.dataset.videoId === track.id);
    });
    document.querySelectorAll('.switch-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.videoId === track.id);
    });

    if (scrollToPlayer) {
      document.getElementById('player')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  function setTheater(open) {
    if (!theaterMount || !playerCard || !playerHomeSlot || !theaterSlot) return;
    if (open) {
      theaterSlot.appendChild(playerCard);
      theaterMount.classList.add('active');
      document.body.classList.add('theater-open');
      if (theaterBtn) theaterBtn.textContent = 'Exit Theater Mode';
    } else {
      playerHomeSlot.appendChild(playerCard);
      theaterMount.classList.remove('active');
      document.body.classList.remove('theater-open');
      if (theaterBtn) theaterBtn.textContent = 'Theater Mode';
    }
  }

  theaterBtn?.addEventListener('click', () => {
    setTheater(!theaterMount.classList.contains('active'));
  });
  theaterMount?.addEventListener('click', (e) => {
    if (e.target === theaterMount) setTheater(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && theaterMount?.classList.contains('active')) setTheater(false);
  });

  // Wire initial lite play button
  const initialTrack = allTracks.find((t) => t.id === activeVideoId) || allTracks[0];
  if (initialTrack && playerMount) {
    const preBtn = playerMount.querySelector('.lite-play-btn');
    preBtn?.addEventListener('click', () => mountLiteEmbed(playerMount, initialTrack, true));
  }

  // Quick switch buttons
  document.querySelectorAll('.switch-btn').forEach((btn) => {
    btn.addEventListener('click', () => loadTrack(btn.dataset.videoId, false, false));
  });

  // Global play triggers (hero CTA, lore paired track)
  document.querySelectorAll('[data-play-id]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      loadTrack(el.dataset.playId, true, true);
    });
  });

  // --- Albums & Filters ---
  let currentAlbum = 'all';
  let currentMood = 'All';
  let currentSearch = '';

  const albumCards = document.querySelectorAll('.album-card');
  const moodChips = document.querySelectorAll('.mood-chip');
  const searchInput = document.getElementById('track-search');
  const tracksGrid = document.getElementById('tracks-grid');
  const resultCount = document.getElementById('result-count');

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function applyFilters() {
    const q = currentSearch.trim().toLowerCase();
    const filtered = allTracks.filter((t) => {
      const matchAlbum = currentAlbum === 'all' || t.albumId === currentAlbum;
      const matchMood = currentMood === 'All' || (t.moods || []).includes(currentMood);
      const matchQuery =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.albumTitle.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q);
      return matchAlbum && matchMood && matchQuery;
    });

    if (resultCount) {
      resultCount.textContent = `${filtered.length} ${filtered.length === 1 ? 'transmission' : 'transmissions'}`;
    }

    if (!tracksGrid) return;
    if (!filtered.length) {
      tracksGrid.innerHTML = `<div class="empty-state">No transmissions match that filter. Try clearing the search or choosing <strong>All</strong>.</div>`;
      return;
    }

    tracksGrid.innerHTML = filtered
      .map(
        (t) => `
      <article class="track-card${t.id === activeVideoId ? ' is-active' : ''}" data-video-id="${t.id}">
        <button class="track-thumb" type="button" data-load-track="${t.id}" aria-label="Load ${escapeHtml(t.title)} in player">
          <img src="${ytThumb(t.id)}" alt="${escapeHtml(t.title)}" loading="lazy" />
          <span class="track-code">${escapeHtml(t.code)}</span>
          <span class="track-dur">${escapeHtml(t.duration)}</span>
          <span class="track-overlay-play" aria-hidden="true">
            <span class="mini-orb">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
            </span>
          </span>
        </button>
        <div class="track-body">
          <span class="track-album-tag">${escapeHtml(t.albumTitle)} · ${escapeHtml(t.published)}</span>
          <h3>${escapeHtml(t.title)}</h3>
          <p>${escapeHtml(t.description)}</p>
          <div class="track-links">
            <button class="text-link" type="button" data-load-track="${t.id}">Play Here →</button>
            <a class="text-link" href="https://www.youtube.com/watch?v=${t.id}" target="_blank" rel="noopener noreferrer">YouTube ↗</a>
          </div>
        </div>
      </article>`
      )
      .join('');

    tracksGrid.querySelectorAll('[data-load-track]').forEach((btn) => {
      btn.addEventListener('click', () => loadTrack(btn.dataset.loadTrack, true, true));
    });
  }

  albumCards.forEach((card) => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('a')) return;
      const id = card.dataset.albumId;
      currentAlbum = currentAlbum === id ? 'all' : id;
      albumCards.forEach((c) => c.classList.toggle('active', c.dataset.albumId === currentAlbum));
      applyFilters();
      document.getElementById('transmissions')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  // Wire initial SSR track buttons
  tracksGrid?.querySelectorAll('[data-load-track]').forEach((btn) => {
    btn.addEventListener('click', () => loadTrack(btn.dataset.loadTrack, true, true));
  });

  moodChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      currentMood = chip.dataset.mood;
      moodChips.forEach((c) => c.classList.toggle('active', c === chip));
      if (currentMood === 'All') {
        currentAlbum = 'all';
        albumCards.forEach((c) => c.classList.remove('active'));
      }
      applyFilters();
    });
  });

  searchInput?.addEventListener('input', (e) => {
    currentSearch = e.target.value;
    applyFilters();
  });

  // Listening Mode SEO cards jump to filtered list
  document.querySelectorAll('[data-select-mood]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mood = btn.dataset.selectMood;
      currentAlbum = 'all';
      currentMood = mood;
      currentSearch = '';
      if (searchInput) searchInput.value = '';
      albumCards.forEach((c) => c.classList.remove('active'));
      moodChips.forEach((c) => c.classList.toggle('active', c.dataset.mood === mood));
      applyFilters();
      document.getElementById('transmissions')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  // Xenofader album deep-link
  document.querySelectorAll('[data-filter-album]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.filterAlbum;
      currentAlbum = id;
      currentMood = 'All';
      albumCards.forEach((c) => c.classList.toggle('active', c.dataset.albumId === id));
      moodChips.forEach((c) => c.classList.toggle('active', c.dataset.mood === 'All'));
      applyFilters();
      document.getElementById('transmissions')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  // --- XenoFader Category Filters & UI Lightbox ---
  const xfChips = document.querySelectorAll('.xf-chip');
  const xfCards = document.querySelectorAll('.plugin-card');
  xfChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const cat = chip.dataset.xfCat;
      xfChips.forEach((c) => c.classList.toggle('active', c === chip));
      xfCards.forEach((card) => {
        const show =
          cat === 'All' ||
          (cat === 'Featured' && card.dataset.xfFeatured === 'true') ||
          card.dataset.xfCat === cat;
        card.classList.toggle('is-hidden-xf', !show);
      });
    });
  });

  const lightbox = document.getElementById('plugin-lightbox');
  const lbImg = document.getElementById('lightbox-img');
  const lbCode = document.getElementById('lightbox-code');
  const lbTitle = document.getElementById('lightbox-title');
  const lbDesc = document.getElementById('lightbox-desc');
  const lbClose = document.getElementById('lightbox-close');

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('active');
    document.body.classList.remove('theater-open');
  }

  document.querySelectorAll('[data-zoom-img]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!lightbox || !lbImg) return;
      lbImg.src = btn.dataset.zoomImg;
      lbImg.alt = btn.dataset.zoomTitle || '';
      if (lbCode) lbCode.textContent = btn.dataset.zoomCode || '';
      if (lbTitle) lbTitle.textContent = btn.dataset.zoomTitle || '';
      if (lbDesc) lbDesc.textContent = btn.dataset.zoomDesc || '';
      lightbox.classList.add('active');
      document.body.classList.add('theater-open');
    });
  });

  lbClose?.addEventListener('click', closeLightbox);
  lightbox?.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && lightbox?.classList.contains('active')) closeLightbox();
  });

  // --- Alien Archive expand/collapse ---
  const loreToggle = document.getElementById('lore-toggle');
  const loreStory = document.getElementById('lore-story');
  loreToggle?.addEventListener('click', () => {
    const collapsed = loreStory.classList.toggle('is-collapsed');
    loreToggle.textContent = collapsed ? 'Read Full Transmission' : 'Collapse Log';
  });

  // --- Web Audio API Space Drone Console ---
  const droneBtn = document.getElementById('drone-toggle');
  const droneLabel = document.getElementById('drone-label');
  const freqButtons = document.querySelectorAll('.freq-pill');
  const cutoffSlider = document.getElementById('drone-cutoff');
  const volumeSlider = document.getElementById('drone-volume');
  const scopeCanvas = document.getElementById('drone-scope');
  const scopeCtx = scopeCanvas ? scopeCanvas.getContext('2d') : null;

  let audioCtx = null;
  let masterGain = null;
  let filterNode = null;
  let analyser = null;
  let oscs = [];
  let lfoOsc = null;
  let isDroneOn = false;
  let scopeAnim = null;

  const PRESETS = {
    '432': { label: '432 Hz Calm', base: 108, chord: [1, 1.5, 2], lfo: 0.14 },
    '528': { label: '528 Hz Nebula', base: 132, chord: [1, 1.25, 1.5, 2], lfo: 0.18 },
    '963': { label: '963 Hz Crown', base: 120.375, chord: [1, 1.5, 2, 4], lfo: 0.12 },
    'theta': { label: 'Theta 6 Hz Pulse', base: 96, chord: [1, 1.5, 2], lfo: 6.0 }
  };
  let currentPreset = '432';

  function drawIdleScope() {
    if (!scopeCtx || !scopeCanvas) return;
    const { width, height } = scopeCanvas;
    scopeCtx.clearRect(0, 0, width, height);
    scopeCtx.strokeStyle = 'rgba(34, 243, 255, 0.35)';
    scopeCtx.lineWidth = 1.5;
    scopeCtx.beginPath();
    scopeCtx.moveTo(0, height / 2);
    scopeCtx.lineTo(width, height / 2);
    scopeCtx.stroke();
  }
  drawIdleScope();

  function drawLiveScope() {
    if (!isDroneOn || !analyser || !scopeCtx || !scopeCanvas) return;
    const { width, height } = scopeCanvas;
    const data = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteTimeDomainData(data);
    scopeCtx.clearRect(0, 0, width, height);
    const grad = scopeCtx.createLinearGradient(0, 0, width, 0);
    grad.addColorStop(0, '#22f3ff');
    grad.addColorStop(1, '#e83aff');
    scopeCtx.strokeStyle = grad;
    scopeCtx.lineWidth = 2;
    scopeCtx.beginPath();
    const slice = width / data.length;
    let x = 0;
    for (let i = 0; i < data.length; i++) {
      const v = data[i] / 128.0;
      const y = (v * height) / 2;
      if (i === 0) scopeCtx.moveTo(x, y);
      else scopeCtx.lineTo(x, y);
      x += slice;
    }
    scopeCtx.stroke();
    scopeAnim = requestAnimationFrame(drawLiveScope);
  }

  function startDrone() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    if (!audioCtx) audioCtx = new AudioContextClass();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    stopNodes();
    const p = PRESETS[currentPreset];
    masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
    masterGain.gain.exponentialRampToValueAtTime(Number(volumeSlider?.value || 0.25) * 0.45 + 0.001, audioCtx.currentTime + 1.2);

    filterNode = audioCtx.createBiquadFilter();
    filterNode.type = 'lowpass';
    filterNode.frequency.setValueAtTime(Number(cutoffSlider?.value || 520), audioCtx.currentTime);
    filterNode.Q.setValueAtTime(2.6, audioCtx.currentTime);

    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;

    // Subtle cosmic LFO modulation on filter (or soft pulse for Theta 6 Hz)
    lfoOsc = audioCtx.createOscillator();
    const lfoGain = audioCtx.createGain();
    lfoOsc.frequency.setValueAtTime(p.lfo, audioCtx.currentTime);
    lfoGain.gain.setValueAtTime(currentPreset === 'theta' ? 140 : 180, audioCtx.currentTime);
    lfoOsc.connect(lfoGain);
    lfoGain.connect(filterNode.frequency);
    lfoOsc.start();

    oscs = p.chord.map((ratio, idx) => {
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = idx === 0 ? 'sine' : idx % 2 === 1 ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(p.base * ratio, audioCtx.currentTime);
      osc.detune.setValueAtTime((idx - 1) * 5.5, audioCtx.currentTime);
      g.gain.setValueAtTime(idx === 0 ? 0.34 : 0.14 / idx, audioCtx.currentTime);
      osc.connect(g);
      g.connect(filterNode);
      osc.start();
      return osc;
    });

    filterNode.connect(masterGain);
    masterGain.connect(analyser);
    analyser.connect(audioCtx.destination);

    isDroneOn = true;
    droneBtn?.classList.add('is-playing');
    if (droneBtn) droneBtn.setAttribute('aria-pressed', 'true');
    if (droneLabel) droneLabel.textContent = `ACTIVE · ${p.label}`;
    drawLiveScope();
  }

  function stopNodes() {
    oscs.forEach((o) => {
      try { o.stop(); o.disconnect(); } catch (_) {}
    });
    oscs = [];
    if (lfoOsc) {
      try { lfoOsc.stop(); lfoOsc.disconnect(); } catch (_) {}
      lfoOsc = null;
    }
    if (masterGain) {
      try { masterGain.disconnect(); } catch (_) {}
      masterGain = null;
    }
  }

  function stopDrone() {
    isDroneOn = false;
    if (scopeAnim) cancelAnimationFrame(scopeAnim);
    if (masterGain && audioCtx) {
      const now = audioCtx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(Math.max(masterGain.gain.value, 0.001), now);
      masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
      setTimeout(() => {
        if (!isDroneOn) stopNodes();
      }, 380);
    } else {
      stopNodes();
    }
    droneBtn?.classList.remove('is-playing');
    if (droneBtn) droneBtn.setAttribute('aria-pressed', 'false');
    if (droneLabel) droneLabel.textContent = 'DRONE STANDBY';
    drawIdleScope();
  }

  droneBtn?.addEventListener('click', () => {
    if (isDroneOn) stopDrone();
    else startDrone();
  });

  freqButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      currentPreset = btn.dataset.preset;
      freqButtons.forEach((b) => b.classList.toggle('active', b === btn));
      if (isDroneOn) startDrone();
      else if (droneLabel) droneLabel.textContent = `READY · ${PRESETS[currentPreset].label}`;
    });
  });

  cutoffSlider?.addEventListener('input', (e) => {
    if (filterNode && audioCtx) {
      filterNode.frequency.setTargetAtTime(Number(e.target.value), audioCtx.currentTime, 0.06);
    }
  });

  volumeSlider?.addEventListener('input', (e) => {
    if (masterGain && audioCtx && isDroneOn) {
      masterGain.gain.setTargetAtTime(Number(e.target.value) * 0.45 + 0.001, audioCtx.currentTime, 0.05);
    }
  });
})();
