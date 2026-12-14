/* ==========================================================================
   Mapa interactivo de zonas y tarifas
   - Geometría: data/zonas-geo.js (límites oficiales IGN, generado)
   - Tarifas:   data/tarifas.js   (archivo central editable)
   ========================================================================== */
(function () {
    'use strict';

    const SVG_NS = 'http://www.w3.org/2000/svg';
    const root = document.querySelector('[data-mapa]');
    if (!root) return;

    const geo = window.FIXY_ZONAS_GEO;
    const data = window.FIXY_TARIFAS;
    const stage = root.querySelector('.mapa-stage');
    const svg = root.querySelector('[data-mapa-svg]');

    if (!geo || !data) {
        // Respaldo: si no cargan los datos, se muestra la imagen original.
        stage.innerHTML = '<img src="./Mapa2026.png" alt="Mapa de zonas y tarifas de Fixy" class="mapa-fallback">';
        return;
    }

    const track = function (e, p) { if (window.fixyTrack) window.fixyTrack(e, p); };
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fmt = new Intl.NumberFormat('es-AR');
    const money = (n) => '$' + fmt.format(n);
    const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

    const niveles = {};
    data.niveles.forEach((n, i) => { niveles[n.id] = { monto: n.monto, index: i }; });

    // Zonas que existen en ambos archivos
    const zonas = Object.keys(data.zonas)
        .filter(id => geo.zonas[id])
        .map(id => Object.assign({ id: id }, data.zonas[id], geo.zonas[id], {
            monto: data.zonas[id].monto || niveles[data.zonas[id].nivel].monto
        }));
    const byId = {};
    zonas.forEach(z => { byId[z.id] = z; });

    if (window.console) {
        Object.keys(data.zonas).forEach(id => { if (!geo.zonas[id]) console.warn('[mapa] Zona sin geometría:', id); });
        Object.keys(geo.zonas).forEach(id => { if (!data.zonas[id]) console.warn('[mapa] Zona sin tarifa:', id); });
    }

    // ---------------------------------------------------------------- SVG
    const [vx, vy, vw, vh] = geo.viewBox;
    const PAD = 14;
    const FULL = { x: vx - PAD, y: vy - PAD, w: vw + PAD * 2, h: vh + PAD * 2 };
    let view = Object.assign({}, FULL);

    svg.setAttribute('viewBox', `${FULL.x} ${FULL.y} ${FULL.w} ${FULL.h}`);
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');

    const gZonas = document.createElementNS(SVG_NS, 'g');
    const gOutline = document.createElementNS(SVG_NS, 'g');
    const gLabels = document.createElementNS(SVG_NS, 'g');
    const gPin = document.createElementNS(SVG_NS, 'g');
    gLabels.setAttribute('aria-hidden', 'true');
    svg.append(gZonas, gOutline, gLabels, gPin);

    const isDarkLevel = (nivel) => niveles[nivel].index <= 1;

    zonas.forEach(z => {
        const p = document.createElementNS(SVG_NS, 'path');
        p.setAttribute('d', z.d);
        p.setAttribute('class', `zona lvl-${z.nivel}`);
        p.setAttribute('tabindex', '0');
        p.setAttribute('role', 'button');
        p.setAttribute('aria-pressed', 'false');
        p.setAttribute('aria-label', `${z.nombre}: ${money(z.monto)} por paquete`);
        p.dataset.id = z.id;
        gZonas.appendChild(p);
        z.path = p;

        const t = document.createElementNS(SVG_NS, 'text');
        t.setAttribute('x', z.label[0]);
        t.setAttribute('y', z.label[1]);
        t.setAttribute('class', `zona-label ${isDarkLevel(z.nivel) ? 'on-dark' : 'on-light'}`);
        // dos líneas: nombre y valor por paquete (como en el mapa original, los valores quedan a la vista)
        const tName = document.createElementNS(SVG_NS, 'tspan');
        tName.setAttribute('x', z.label[0]);
        tName.setAttribute('dy', '-0.58em');
        tName.textContent = z.id.indexOf('la-matanza') === 0 ? 'La Matanza' : z.nombre;
        const tPrice = document.createElementNS(SVG_NS, 'tspan');
        tPrice.setAttribute('x', z.label[0]);
        tPrice.setAttribute('dy', '1.22em');
        tPrice.setAttribute('class', 'zona-precio');
        tPrice.textContent = money(z.monto);
        t.append(tName, tPrice);
        z.labelName = tName.textContent;
        gLabels.appendChild(t);
        z.text = t;
    });

    // Depósito
    const dep = geo.deposito;
    gPin.setAttribute('class', 'deposito-pin');
    gPin.innerHTML =
        `<circle class="pin-ring" cx="${dep.x}" cy="${dep.y}" r="9"></circle>` +
        `<circle class="pin-dot" cx="${dep.x}" cy="${dep.y}" r="5"></circle>` +
        `<text x="${dep.x + 12}" y="${dep.y}" dominant-baseline="central">Depósito Fixy</text>`;
    gPin.setAttribute('role', 'img');
    gPin.setAttribute('aria-label', 'Depósito de Fixy: Fernández 1957, Parque Avellaneda, CABA');
    const pinRing = gPin.querySelector('.pin-ring');
    const pinDot = gPin.querySelector('.pin-dot');
    const pinText = gPin.querySelector('text');
    const depZona = byId['caba'] || null;

    // ---------------------------------------------------------------- Vista
    function pxPerUnit() {
        const r = svg.getBoundingClientRect();
        if (!r.width || !r.height) return 1;
        return Math.min(r.width / view.w, r.height / view.h);
    }

    function applyView() {
        svg.setAttribute('viewBox', `${view.x} ${view.y} ${view.w} ${view.h}`);
        const k = pxPerUnit();
        const scale = FULL.w / view.w;
        svg.classList.toggle('is-zoomed', scale > 1.05);

        // rótulos: tamaño constante en pantalla; se muestran si entran en su zona
        const fs = 12.5 / k;
        gLabels.setAttribute('font-size', fs.toFixed(2));
        gLabels.style.strokeWidth = (3 / k).toFixed(2);
        zonas.forEach(z => {
            const avail = z.r * 2 * k;
            const needed = Math.min(z.labelName.length * 7.2, 150);
            z.text.classList.toggle('is-hidden', avail < Math.max(needed * 0.95, 44));
        });

        // el rótulo de la zona del depósito se corre hacia arriba para que el pin no tape el valor
        if (depZona) depZona.text.setAttribute('y', (depZona.label[1] - 15 / k).toFixed(2));

        pinRing.setAttribute('r', (11 / k).toFixed(2));
        pinDot.setAttribute('r', (6 / k).toFixed(2));
        pinText.setAttribute('font-size', (12 / k).toFixed(2));
        pinText.setAttribute('x', (dep.x + 15 / k).toFixed(2));
        pinText.style.strokeWidth = (3 / k).toFixed(2);
        pinText.style.display = scale >= 2.2 ? '' : 'none';

        positionTooltip();
    }

    let anim = null;
    function setView(target, animate) {
        target = clampView(target);
        if (anim) cancelAnimationFrame(anim);
        if (!animate || reduceMotion) { view = target; applyView(); return; }
        const from = Object.assign({}, view);
        const t0 = performance.now();
        const dur = 380;
        const step = (now) => {
            const t = Math.min(1, (now - t0) / dur);
            const e = 1 - Math.pow(1 - t, 3);
            view = {
                x: from.x + (target.x - from.x) * e,
                y: from.y + (target.y - from.y) * e,
                w: from.w + (target.w - from.w) * e,
                h: from.h + (target.h - from.h) * e
            };
            applyView();
            if (t < 1) anim = requestAnimationFrame(step);
        };
        anim = requestAnimationFrame(step);
    }

    function aspect() {
        const r = svg.getBoundingClientRect();
        return r.width && r.height ? r.width / r.height : FULL.w / FULL.h;
    }

    // Ajusta la caja a la proporción del contenedor y la mantiene dentro de límites razonables.
    function clampView(v) {
        const a = aspect();
        let { x, y, w, h } = v;
        const cx = x + w / 2, cy = y + h / 2;
        if (w / h > a) h = w / a; else w = h * a;
        const minW = FULL.w / 14;
        const maxW = Math.max(FULL.w, FULL.h * a) * 1.02;
        if (w < minW) { h = h * minW / w; w = minW; }
        if (w > maxW) { h = h * maxW / w; w = maxW; }
        x = cx - w / 2; y = cy - h / 2;
        const fullW = Math.max(FULL.w, FULL.h * a), fullH = fullW / a;
        const fx = FULL.x + FULL.w / 2 - fullW / 2, fy = FULL.y + FULL.h / 2 - fullH / 2;
        if (w <= fullW) x = Math.min(Math.max(x, fx), fx + fullW - w); else x = fx + (fullW - w) / 2;
        if (h <= fullH) y = Math.min(Math.max(y, fy), fy + fullH - h); else y = fy + (fullH - h) / 2;
        return { x, y, w, h };
    }

    function fitBox(b, pad) {
        pad = pad || 0.18;
        const w = b[2] * (1 + pad * 2), h = b[3] * (1 + pad * 2);
        return { x: b[0] - b[2] * pad, y: b[1] - b[3] * pad, w: Math.max(w, FULL.w / 10), h: Math.max(h, FULL.h / 10) };
    }

    function unionBox(list) {
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        list.forEach(z => {
            x0 = Math.min(x0, z.bbox[0]); y0 = Math.min(y0, z.bbox[1]);
            x1 = Math.max(x1, z.bbox[0] + z.bbox[2]); y1 = Math.max(y1, z.bbox[1] + z.bbox[3]);
        });
        return [x0, y0, x1 - x0, y1 - y0];
    }

    function zoomBy(f, cx, cy) {
        if (cx === undefined) { cx = view.x + view.w / 2; cy = view.y + view.h / 2; }
        const w = view.w / f, h = view.h / f;
        setView({ x: cx - (cx - view.x) / f, y: cy - (cy - view.y) / f, w: w, h: h }, true);
        markInteraction('zoom');
    }

    // Vista inicial: núcleo del AMBA (zonas de los tres primeros niveles); "Todas" muestra la cobertura completa.
    function homeView() {
        const core = zonas.filter(z => niveles[z.nivel].index <= 2);
        return fitBox(unionBox(core), 0.04);
    }

    function resetView() {
        setRegion('todas', false);
        setLevel(null);
        setView(homeView(), true);
    }

    // ---------------------------------------------------------------- Estado
    let selected = null;
    let region = 'todas';
    let level = null;
    let interacted = false;

    function markInteraction(tipo) {
        if (interacted) return;
        interacted = true;
        track('mapa_interaccion', { tipo: tipo });
    }

    const result = root.querySelector('[data-result]');
    const infoEmpty = root.querySelector('[data-result-default]');
    const infoZone = root.querySelector('[data-result-zone]');
    const infoRegion = root.querySelector('[data-info-region]');
    const infoName = root.querySelector('[data-info-name]');
    const infoPrice = root.querySelector('[data-info-price]');
    const infoNote = root.querySelector('[data-info-note]');
    const tooltip = root.querySelector('[data-tooltip]');

    function select(id, opts) {
        opts = opts || {};
        const z = byId[id];
        if (!z) return;
        if (selected) {
            selected.path.classList.remove('is-selected');
            selected.path.setAttribute('aria-pressed', 'false');
            selected.text.classList.remove('on-sun');
            selected.text.classList.add(isDarkLevel(selected.nivel) ? 'on-dark' : 'on-light');
        }
        selected = z;
        z.path.classList.add('is-selected');
        z.path.setAttribute('aria-pressed', 'true');
        z.text.classList.remove('on-dark', 'on-light');
        z.text.classList.add('on-sun');
        // traer al frente y dibujar contorno
        gZonas.appendChild(z.path);
        gOutline.innerHTML = '';
        const o = document.createElementNS(SVG_NS, 'path');
        o.setAttribute('d', z.d);
        o.setAttribute('class', 'zona-outline');
        gOutline.appendChild(o);

        // Si la zona está atenuada por un filtro, se quita el filtro
        if (z.path.classList.contains('is-dim')) { setRegion('todas', false); setLevel(null); }

        infoEmpty.hidden = true;
        infoZone.hidden = false;
        infoRegion.textContent = (data.regiones[z.region] || '') === z.nombre ? 'Ciudad Autónoma de Buenos Aires' : (data.regiones[z.region] || '');
        infoName.textContent = z.nombre;
        infoPrice.textContent = money(z.monto);
        if (z.aproximado && data.notas && data.notas['la-matanza']) {
            infoNote.textContent = data.notas['la-matanza'] + ' Consultá tu dirección en la charla.';
            infoNote.hidden = false;
        } else {
            infoNote.hidden = true;
        }
        result.dataset.nivel = z.nivel;
        result.classList.add('has-zone');
        markLegend();
        // reiniciar animación del resultado
        infoZone.style.animation = 'none'; void infoZone.offsetWidth; infoZone.style.animation = '';

        if (opts.zoom) setView(fitBox(z.bbox, 0.6), true); else applyView();
        track('mapa_consulta_localidad', { localidad: z.nombre, tarifa: z.monto });
        markInteraction('seleccion');
    }

    function deselect() {
        if (!selected) return;
        selected.path.classList.remove('is-selected');
        selected.path.setAttribute('aria-pressed', 'false');
        selected.text.classList.remove('on-sun');
        selected.text.classList.add(isDarkLevel(selected.nivel) ? 'on-dark' : 'on-light');
        selected = null;
        gOutline.innerHTML = '';
        infoZone.hidden = true;
        infoEmpty.hidden = false;
        delete result.dataset.nivel;
        result.classList.remove('has-zone');
        markLegend();
        positionTooltip();
    }

    // Etiqueta flotante: solo al pasar el cursor (la zona elegida se muestra en la tarjeta de resultado).
    let hovered = null;
    let hoverPos = null;

    function positionTooltip() {
        const z = hovered;
        if (!z || !hoverPos) { tooltip.hidden = true; return; }
        const s = stage.getBoundingClientRect();
        const px = hoverPos.x - s.left;
        const py = hoverPos.y - s.top - 6;
        if (px < 0 || py < 0 || px > s.width || py > s.height) { tooltip.hidden = true; return; }
        tooltip.innerHTML = `<strong></strong><span></span> por paquete`;
        tooltip.querySelector('strong').textContent = z.nombre;
        tooltip.querySelector('span').textContent = money(z.monto);
        tooltip.hidden = false;
        const tw = tooltip.offsetWidth;
        const clampedX = Math.min(Math.max(px, tw / 2 + 8), s.width - tw / 2 - 8);
        tooltip.style.left = clampedX + 'px';
        tooltip.style.top = Math.max(py, tooltip.offsetHeight + 20) + 'px';
    }

    function applyDim() {
        zonas.forEach(z => {
            const inRegion = region === 'todas' || z.region === region;
            const inLevel = !level || z.nivel === level;
            z.path.classList.toggle('is-dim', !(inRegion && inLevel));
            z.text.classList.toggle('is-filtered', !(inRegion && inLevel));
        });
        if (selected && selected.path.classList.contains('is-dim')) deselect();
    }

    // ---------------------------------------------------------------- Filtros por región
    const chips = root.querySelectorAll('[data-region]');
    function setRegion(r, zoom) {
        region = r;
        chips.forEach(c => {
            const on = c.dataset.region === r;
            c.classList.toggle('is-active', on);
            c.setAttribute('aria-pressed', String(on));
        });
        applyDim();
        if (zoom) {
            if (r === 'todas') setView(FULL, true);
            else {
                // Para cada región se encuadra su núcleo (zonas de tarifa más baja) y se incluyen las demás si entran.
                const list = zonas.filter(z => z.region === r);
                const core = list.filter(z => niveles[z.nivel].index <= 2);
                setView(fitBox(unionBox(core.length ? core : list), 0.12), true);
            }
        }
    }
    chips.forEach(c => c.addEventListener('click', () => {
        setRegion(c.dataset.region, true);
        track('mapa_filtro_region', { region: c.dataset.region });
        markInteraction('filtro');
    }));

    // ---------------------------------------------------------------- Leyenda
    const legend = root.querySelector('[data-leyenda]');
    data.niveles.forEach(n => {
        const li = document.createElement('li');
        const b = document.createElement('button');
        b.type = 'button';
        b.dataset.level = n.id;
        b.setAttribute('aria-pressed', 'false');
        b.innerHTML = `<span class="swatch" style="background:var(--lvl-${niveles[n.id].index + 1})"></span><span class="escala-monto">${money(n.monto)}</span>`;
        b.setAttribute('aria-label', `Resaltar zonas de ${money(n.monto)} por paquete`);
        b.addEventListener('click', () => {
            setLevel(level === n.id ? null : n.id);
            markInteraction('leyenda');
        });
        li.appendChild(b);
        legend.appendChild(li);
    });
    function setLevel(l) {
        level = l;
        legend.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.level === l)));
        applyDim();
        markLegend();
    }
    // La escala marca el valor de la zona elegida (o el filtrado desde la escala)
    function markLegend() {
        const cur = selected ? selected.nivel : level;
        legend.classList.toggle('has-current', !!cur);
        legend.querySelectorAll('button').forEach(b => b.classList.toggle('is-current', b.dataset.level === cur));
    }
    const montos = data.niveles.map(n => n.monto);
    root.querySelector('[data-result-range]').innerHTML =
        `<strong>${money(Math.min.apply(null, montos))}</strong> a <strong>${money(Math.max.apply(null, montos))}</strong> <span>según la zona</span>`;

    // ---------------------------------------------------------------- Controles
    root.querySelectorAll('[data-zoom]').forEach(b => b.addEventListener('click', () => {
        const a = b.dataset.zoom;
        if (a === 'in') zoomBy(1.6);
        else if (a === 'out') zoomBy(1 / 1.6);
        else { resetView(); markInteraction('reset'); }
    }));

    // Teclado sobre las zonas
    gZonas.addEventListener('keydown', (e) => {
        const p = e.target.closest('.zona');
        if (!p) return;
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(p.dataset.id); }
    });

    // ---------------------------------------------------------------- Puntero: arrastre, pellizco y toque
    const pointers = new Map();
    let dragStart = null;
    let pinchStart = null;
    let moved = false;

    function toSvg(clientX, clientY) {
        const r = svg.getBoundingClientRect();
        const k = pxPerUnit();
        const offX = (r.width - view.w * k) / 2, offY = (r.height - view.h * k) / 2;
        return { x: view.x + (clientX - r.left - offX) / k, y: view.y + (clientY - r.top - offY) / k };
    }

    svg.addEventListener('pointerdown', (e) => {
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        moved = false;
        if (pointers.size === 1) {
            dragStart = { x: e.clientX, y: e.clientY, view: Object.assign({}, view) };
        } else if (pointers.size === 2) {
            const [a, b] = Array.from(pointers.values());
            pinchStart = { dist: Math.hypot(a.x - b.x, a.y - b.y), view: Object.assign({}, view), center: toSvg((a.x + b.x) / 2, (a.y + b.y) / 2) };
            dragStart = null;
        }
    });

    svg.addEventListener('pointermove', (e) => {
        if (!pointers.has(e.pointerId)) return;
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pointers.size === 2 && pinchStart) {
            const [a, b] = Array.from(pointers.values());
            const f = Math.hypot(a.x - b.x, a.y - b.y) / (pinchStart.dist || 1);
            const v = pinchStart.view, c = pinchStart.center;
            setView({ x: c.x - (c.x - v.x) / f, y: c.y - (c.y - v.y) / f, w: v.w / f, h: v.h / f }, false);
            moved = true;
            markInteraction('pellizco');
            return;
        }
        if (dragStart) {
            const dx = e.clientX - dragStart.x, dy = e.clientY - dragStart.y;
            if (!moved && Math.hypot(dx, dy) < 6) return;
            // En pantallas táctiles sin zoom, el desplazamiento vertical queda para la página.
            if (e.pointerType === 'touch' && !svg.classList.contains('is-zoomed')) return;
            moved = true;
            svg.classList.add('is-dragging');
            if (!svg.hasPointerCapture(e.pointerId)) svg.setPointerCapture(e.pointerId);
            const k = pxPerUnit();
            setView({ x: dragStart.view.x - dx / k, y: dragStart.view.y - dy / k, w: dragStart.view.w, h: dragStart.view.h }, false);
            markInteraction('arrastre');
        }
    });

    function endPointer(e) {
        const wasTap = !moved && pointers.size === 1 && e.type === 'pointerup';
        pointers.delete(e.pointerId);
        if (pointers.size < 2) pinchStart = null;
        if (pointers.size === 0) { dragStart = null; svg.classList.remove('is-dragging'); }
        if (wasTap) {
            const target = document.elementFromPoint(e.clientX, e.clientY);
            const p = target && target.closest ? target.closest('.zona') : null;
            if (p) select(p.dataset.id); else deselect();
        }
    }
    svg.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse' || svg.classList.contains('is-dragging')) return;
        const p = e.target.closest ? e.target.closest('.zona') : null;
        hovered = p ? byId[p.dataset.id] : null;
        hoverPos = { x: e.clientX, y: e.clientY };
        positionTooltip();
    });
    svg.addEventListener('mouseleave', () => { hovered = null; positionTooltip(); });

    // Clic fuera del mapa (fuera de localidades, controles y panel) quita la selección
    document.addEventListener('click', (e) => {
        if (!selected) return;
        const t = e.target;
        if (t.closest && (t.closest('.zona') || t.closest('.mapa-controles') || t.closest('.mapa-panel'))) return;
        if (stage.contains(t)) return; // dentro del mapa lo resuelve el manejo de toques
        deselect();
    });

    svg.addEventListener('pointerup', endPointer);
    svg.addEventListener('pointercancel', endPointer);
    svg.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') endPointer(e); });

    // Rueda: solo con Ctrl/⌘ para no secuestrar el scroll de la página
    svg.addEventListener('wheel', (e) => {
        if (!(e.ctrlKey || e.metaKey)) return;
        e.preventDefault();
        const c = toSvg(e.clientX, e.clientY);
        const f = Math.exp(-e.deltaY * 0.0022);
        setView({ x: c.x - (c.x - view.x) / f, y: c.y - (c.y - view.y) / f, w: view.w / f, h: view.h / f }, false);
        markInteraction('rueda');
    }, { passive: false });

    // Doble toque / doble clic para acercar
    svg.addEventListener('dblclick', (e) => {
        e.preventDefault();
        const c = toSvg(e.clientX, e.clientY);
        zoomBy(1.8, c.x, c.y);
    });

    // ---------------------------------------------------------------- Inicio
    function init() {
        view = clampView(homeView());
        applyView();
    }
    if ('ResizeObserver' in window) {
        new ResizeObserver(() => { view = clampView(view); applyView(); }).observe(stage);
    } else {
        window.addEventListener('resize', () => { view = clampView(view); applyView(); });
    }
    init();
})();
