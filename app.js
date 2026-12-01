(function () {
  'use strict';

  var STORAGE_KEY = 'concretecalc_boq_items_v1';
  var SAND_DENSITY = 1400;
  var GRAVEL_DENSITY = 1350;

  var CONCRETE_GRADES = [
    {
      id: 'K-175',
      label: 'K-175',
      fcMpa: "fc' 14.5 MPa",
      cementKgPerM3: 326,
      sandKgPerM3: 760,
      gravelKgPerM3: 1029,
      waterLitersPerM3: 215,
      readyMixPricePerM3: 890000,
      application: 'Lantai kerja, rabat beton, sloof rumah tinggal ringan 1 lantai'
    },
    {
      id: 'K-225',
      label: 'K-225',
      fcMpa: "fc' 19.3 MPa",
      cementKgPerM3: 371,
      sandKgPerM3: 698,
      gravelKgPerM3: 1047,
      waterLitersPerM3: 215,
      readyMixPricePerM3: 945000,
      application: 'Struktur rumah tinggal 2 lantai, pelat lantai, balok, kolom standar'
    },
    {
      id: 'K-250',
      label: 'K-250',
      fcMpa: "fc' 21.7 MPa",
      cementKgPerM3: 384,
      sandKgPerM3: 692,
      gravelKgPerM3: 1039,
      waterLitersPerM3: 215,
      readyMixPricePerM3: 985000,
      application: 'Struktur ruko, gedung bertingkat rendah, pelat dak beton bertulang'
    },
    {
      id: 'K-300',
      label: 'K-300',
      fcMpa: "fc' 26.4 MPa",
      cementKgPerM3: 413,
      sandKgPerM3: 681,
      gravelKgPerM3: 1021,
      waterLitersPerM3: 215,
      readyMixPricePerM3: 1050000,
      application: 'Kolom beban berat, gedung bertingkat menengah, jalan lingkungan'
    },
    {
      id: 'K-350',
      label: 'K-350',
      fcMpa: "fc' 31.2 MPa",
      cementKgPerM3: 448,
      sandKgPerM3: 667,
      gravelKgPerM3: 1000,
      waterLitersPerM3: 215,
      readyMixPricePerM3: 1135000,
      application: 'Lantai gudang industri, jalan beton berat, jembatan & precast'
    },
    {
      id: 'SITE_123',
      label: 'Site Mix 1:2:3',
      fcMpa: '± K-175 Praktis',
      cementKgPerM3: 290,
      sandKgPerM3: 680,
      gravelKgPerM3: 1020,
      waterLitersPerM3: 200,
      readyMixPricePerM3: 850000,
      application: 'Pengecoran manual di lapangan (kolom praktis, lintel, pondasi pagar)'
    }
  ];

  var ELEMENT_LABELS = {
    slab: 'Pelat Lantai',
    beam: 'Balok / Sloof',
    column_rect: 'Kolom Persegi',
    column_round: 'Kolom Bulat',
    footing: 'Pondasi Tapak',
    stairs: 'Tangga Beton'
  };

  var DEFAULT_DIMENSIONS = {
    lengthM: 6,
    widthM: 4,
    thicknessCm: 12,
    heightM: 3.5,
    sectionWidthCm: 25,
    sectionDepthCm: 40,
    diameterCm: 35,
    pedestalWidthCm: 30,
    pedestalDepthCm: 30,
    slopeHeightCm: 20,
    stairWidthM: 1.1,
    stepCount: 16,
    riserCm: 18,
    treadCm: 28,
    waistCm: 15
  };

  var DEFAULT_PRICES = {
    cementPerBag: 68000,
    sandPerM3: 320000,
    gravelPerM3: 350000,
    readyMixPerM3: 945000
  };

  var state = {
    activeTab: 'calculator',
    elementType: 'slab',
    dimensions: Object.assign({}, DEFAULT_DIMENSIONS),
    quantity: 1,
    gradeId: 'K-225',
    wastePercent: 5,
    bagWeightKg: 50,
    prices: Object.assign({}, DEFAULT_PRICES),
    showPriceEditor: false,
    searchQuery: '',
    typeFilter: 'all',
    projectItems: []
  };

  function formatNumber(val, decimals) {
    return new Intl.NumberFormat('id-ID', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    }).format(val);
  }

  function formatIDR(amount) {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0
    }).format(Math.round(amount));
  }

  function getGrade(gradeId) {
    for (var i = 0; i < CONCRETE_GRADES.length; i++) {
      if (CONCRETE_GRADES[i].id === gradeId) return CONCRETE_GRADES[i];
    }
    return CONCRETE_GRADES[1];
  }

  function calculateConcrete(elementType, d, quantity, gradeId, wastePercent, bagWeightKg, prices) {
    var safeQty = Math.max(1, quantity || 1);
    var safeWaste = Math.max(0, Math.min(50, wastePercent || 0));
    var grade = getGrade(gradeId);
    var unitVolumeM3 = 0;
    var formulaLabel = '';

    if (elementType === 'slab') {
      var p = Math.max(0, d.lengthM);
      var l = Math.max(0, d.widthM);
      var t = Math.max(0, d.thicknessCm) / 100;
      unitVolumeM3 = p * l * t;
      formulaLabel = 'V = ' + p.toFixed(2) + ' m × ' + l.toFixed(2) + ' m × ' + t.toFixed(2) + ' m';
    } else if (elementType === 'beam') {
      var bp = Math.max(0, d.lengthM);
      var bb = Math.max(0, d.sectionWidthCm) / 100;
      var bh = Math.max(0, d.sectionDepthCm) / 100;
      unitVolumeM3 = bp * bb * bh;
      formulaLabel = 'V = ' + bp.toFixed(2) + ' m × ' + bb.toFixed(2) + ' m × ' + bh.toFixed(2) + ' m';
    } else if (elementType === 'column_rect') {
      var cb = Math.max(0, d.sectionWidthCm) / 100;
      var cd = Math.max(0, d.sectionDepthCm) / 100;
      var ct = Math.max(0, d.heightM);
      unitVolumeM3 = cb * cd * ct;
      formulaLabel = 'V = ' + cb.toFixed(2) + ' m × ' + cd.toFixed(2) + ' m × ' + ct.toFixed(2) + ' m';
    } else if (elementType === 'column_round') {
      var r = Math.max(0, d.diameterCm) / 100 / 2;
      var rt = Math.max(0, d.heightM);
      unitVolumeM3 = Math.PI * r * r * rt;
      formulaLabel = 'V = π × (' + r.toFixed(3) + ' m)² × ' + rt.toFixed(2) + ' m';
    } else if (elementType === 'footing') {
      var fp = Math.max(0, d.lengthM);
      var fl = Math.max(0, d.widthM);
      var tPad = Math.max(0, d.thicknessCm) / 100;
      var a1 = fp * fl;
      var vPad = a1 * tPad;
      var tSlope = Math.max(0, d.slopeHeightCm) / 100;
      var pTop = Math.max(0, d.pedestalWidthCm) / 100;
      var lTop = Math.max(0, d.pedestalDepthCm) / 100;
      var a2 = pTop * lTop;
      var vFrustum = tSlope > 0 ? (tSlope / 3) * (a1 + a2 + Math.sqrt(a1 * a2)) : 0;
      unitVolumeM3 = vPad + vFrustum;
      formulaLabel = tSlope > 0
        ? 'V = (' + fp.toFixed(2) + '×' + fl.toFixed(2) + '×' + tPad.toFixed(2) + ') + ⅓×' + tSlope.toFixed(2) + '×(A₁+A₂+√(A₁A₂))'
        : 'V = ' + fp.toFixed(2) + ' m × ' + fl.toFixed(2) + ' m × ' + tPad.toFixed(2) + ' m';
    } else if (elementType === 'stairs') {
      var sw = Math.max(0, d.stairWidthM);
      var n = Math.max(1, Math.round(d.stepCount));
      var riserM = Math.max(0, d.riserCm) / 100;
      var treadM = Math.max(0, d.treadCm) / 100;
      var waistM = Math.max(0, d.waistCm) / 100;
      var slopePerStep = Math.sqrt(riserM * riserM + treadM * treadM);
      unitVolumeM3 = (n * slopePerStep * waistM * sw) + (n * 0.5 * riserM * treadM * sw);
      formulaLabel = 'V = (' + n + ' × ' + slopePerStep.toFixed(2) + '×' + waistM.toFixed(2) + '×' + sw.toFixed(2) + ') + anak tangga';
    }

    var netVolumeM3 = unitVolumeM3 * safeQty;
    var wasteVolumeM3 = netVolumeM3 * (safeWaste / 100);
    var totalVolumeM3 = netVolumeM3 + wasteVolumeM3;
    var totalLiters = totalVolumeM3 * 1000;

    var cementKg = totalVolumeM3 * grade.cementKgPerM3;
    var cementBags = Math.ceil(cementKg / bagWeightKg);
    var sandKg = totalVolumeM3 * grade.sandKgPerM3;
    var sandM3 = sandKg / SAND_DENSITY;
    var gravelKg = totalVolumeM3 * grade.gravelKgPerM3;
    var gravelM3 = gravelKg / GRAVEL_DENSITY;
    var waterLiters = totalVolumeM3 * grade.waterLitersPerM3;

    var trucks7M3 = totalVolumeM3 > 0 ? Math.ceil((totalVolumeM3 / 7) * 10) / 10 : 0;
    var trucks3M3 = totalVolumeM3 > 0 ? Math.ceil((totalVolumeM3 / 3) * 10) / 10 : 0;

    var estimatedSiteMixCost =
      cementBags * prices.cementPerBag +
      sandM3 * prices.sandPerM3 +
      gravelM3 * prices.gravelPerM3;

    var estimatedReadyMixCost = totalVolumeM3 * prices.readyMixPerM3;

    return {
      netVolumeM3: netVolumeM3,
      wasteVolumeM3: wasteVolumeM3,
      totalVolumeM3: totalVolumeM3,
      totalLiters: totalLiters,
      cementKg: cementKg,
      cementBags: cementBags,
      sandKg: sandKg,
      sandM3: sandM3,
      gravelKg: gravelKg,
      gravelM3: gravelM3,
      waterLiters: waterLiters,
      trucks7M3: trucks7M3,
      trucks3M3: trucks3M3,
      estimatedSiteMixCost: estimatedSiteMixCost,
      estimatedReadyMixCost: estimatedReadyMixCost,
      formulaLabel: formulaLabel
    };
  }

  function buildSummarySpec(elementType, d) {
    if (elementType === 'slab') return d.lengthM + 'm × ' + d.widthM + 'm × ' + d.thicknessCm + 'cm';
    if (elementType === 'beam') return 'P ' + d.lengthM + 'm · ' + d.sectionWidthCm + '×' + d.sectionDepthCm + 'cm';
    if (elementType === 'column_rect') return d.sectionWidthCm + '×' + d.sectionDepthCm + 'cm · T ' + d.heightM + 'm';
    if (elementType === 'column_round') return 'Ø ' + d.diameterCm + 'cm · T ' + d.heightM + 'm';
    if (elementType === 'footing') return d.lengthM + '×' + d.widthM + 'm · t=' + d.thicknessCm + '+' + d.slopeHeightCm + 'cm';
    return d.stepCount + ' anak tangga · L ' + d.stairWidthM + 'm';
  }

  function createSampleItems() {
    var samples = [
      {
        id: 'sample-1',
        name: 'Pelat Lantai Lantai 2',
        elementType: 'slab',
        gradeId: 'K-225',
        quantity: 1,
        wastePercent: 5,
        bagWeightKg: 50,
        patch: { lengthM: 8, widthM: 6, thicknessCm: 12 }
      },
      {
        id: 'sample-2',
        name: 'Kolom Utama K1',
        elementType: 'column_rect',
        gradeId: 'K-250',
        quantity: 12,
        wastePercent: 5,
        bagWeightKg: 50,
        patch: { sectionWidthCm: 30, sectionDepthCm: 30, heightM: 3.6 }
      },
      {
        id: 'sample-3',
        name: 'Balok Induk B1',
        elementType: 'beam',
        gradeId: 'K-250',
        quantity: 6,
        wastePercent: 5,
        bagWeightKg: 50,
        patch: { lengthM: 6, sectionWidthCm: 25, sectionDepthCm: 45 }
      }
    ];

    return samples.map(function (s) {
      var dims = Object.assign({}, DEFAULT_DIMENSIONS, s.patch);
      var calc = calculateConcrete(s.elementType, dims, s.quantity, s.gradeId, s.wastePercent, s.bagWeightKg, state.prices);
      return {
        id: s.id,
        name: s.name,
        elementType: s.elementType,
        gradeId: s.gradeId,
        quantity: s.quantity,
        wastePercent: s.wastePercent,
        bagWeightKg: s.bagWeightKg,
        summarySpec: buildSummarySpec(s.elementType, dims),
        netVolumeM3: calc.netVolumeM3,
        totalVolumeM3: calc.totalVolumeM3,
        cementBags: calc.cementBags,
        sandM3: calc.sandM3,
        gravelM3: calc.gravelM3,
        estimatedCost: calc.estimatedSiteMixCost
      };
    });
  }

  function loadItems() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      // ignore
    }
    return createSampleItems();
  }

  function saveItems() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.projectItems));
    } catch (e) {
      // ignore
    }
  }

  function renderBlueprint() {
    var d = state.dimensions;
    var type = state.elementType;
    var shapeMarkup = '';

    if (type === 'slab') {
      shapeMarkup =
        '<polygon points="70,82 220,38 350,74 200,118" fill="#E2E8F0" stroke="#334155" stroke-width="1.5"/>' +
        '<polygon points="70,82 200,118 200,136 70,100" fill="#CBD5E1" stroke="#334155" stroke-width="1.5"/>' +
        '<polygon points="200,118 350,74 350,92 200,136" fill="#94A3B8" stroke="#334155" stroke-width="1.5"/>' +
        '<line x1="70" y1="112" x2="196" y2="148" stroke="#D97706" stroke-width="1.2" marker-start="url(#arrow)" marker-end="url(#arrow)"/>' +
        '<text x="112" y="148" fill="#1E293B" font-size="11" font-family="IBM Plex Mono, monospace">P = ' + d.lengthM + ' m</text>' +
        '<line x1="208" y1="146" x2="352" y2="104" stroke="#D97706" stroke-width="1.2" marker-start="url(#arrow)" marker-end="url(#arrow)"/>' +
        '<text x="284" y="140" fill="#1E293B" font-size="11" font-family="IBM Plex Mono, monospace">L = ' + d.widthM + ' m</text>' +
        '<line x1="364" y1="74" x2="364" y2="92" stroke="#D97706" stroke-width="1.2"/>' +
        '<text x="370" y="87" fill="#B45309" font-size="11" font-weight="600" font-family="IBM Plex Mono, monospace">t=' + d.thicknessCm + 'cm</text>';
    } else if (type === 'beam') {
      shapeMarkup =
        '<polygon points="65,86 270,34 315,48 110,100" fill="#E2E8F0" stroke="#334155" stroke-width="1.5"/>' +
        '<polygon points="65,86 110,100 110,142 65,128" fill="#CBD5E1" stroke="#334155" stroke-width="1.5"/>' +
        '<polygon points="110,100 315,48 315,90 110,142" fill="#94A3B8" stroke="#334155" stroke-width="1.5"/>' +
        '<line x1="115" y1="154" x2="318" y2="102" stroke="#D97706" stroke-width="1.2" marker-start="url(#arrow)" marker-end="url(#arrow)"/>' +
        '<text x="215" y="146" fill="#1E293B" font-size="11" font-family="IBM Plex Mono, monospace">P = ' + d.lengthM + ' m</text>' +
        '<text x="44" y="72" fill="#B45309" font-size="11" font-family="IBM Plex Mono, monospace">b = ' + d.sectionWidthCm + ' cm</text>' +
        '<line x1="54" y1="86" x2="54" y2="128" stroke="#D97706" stroke-width="1.2" marker-start="url(#arrow)" marker-end="url(#arrow)"/>' +
        '<text x="12" y="112" fill="#1E293B" font-size="11" font-family="IBM Plex Mono, monospace">h=' + d.sectionDepthCm + '</text>';
    } else if (type === 'column_rect') {
      shapeMarkup =
        '<polygon points="170,32 215,20 250,32 205,44" fill="#E2E8F0" stroke="#334155" stroke-width="1.5"/>' +
        '<polygon points="170,32 205,44 205,148 170,136" fill="#CBD5E1" stroke="#334155" stroke-width="1.5"/>' +
        '<polygon points="205,44 250,32 250,136 205,148" fill="#94A3B8" stroke="#334155" stroke-width="1.5"/>' +
        '<line x1="274" y1="32" x2="274" y2="136" stroke="#D97706" stroke-width="1.2" marker-start="url(#arrow)" marker-end="url(#arrow)"/>' +
        '<text x="284" y="88" fill="#1E293B" font-size="11" font-family="IBM Plex Mono, monospace">T = ' + d.heightM + ' m</text>' +
        '<text x="126" y="164" fill="#B45309" font-size="11" font-family="IBM Plex Mono, monospace">Penampang ' + d.sectionWidthCm + ' × ' + d.sectionDepthCm + ' cm</text>';
    } else if (type === 'column_round') {
      shapeMarkup =
        '<path d="M 175 40 L 175 138 A 35 12 0 0 0 245 138 L 245 40" fill="#CBD5E1" stroke="#334155" stroke-width="1.5"/>' +
        '<ellipse cx="210" cy="40" rx="35" ry="12" fill="#E2E8F0" stroke="#334155" stroke-width="1.5"/>' +
        '<line x1="175" y1="40" x2="245" y2="40" stroke="#D97706" stroke-width="1.2" marker-start="url(#arrow)" marker-end="url(#arrow)"/>' +
        '<text x="182" y="22" fill="#B45309" font-size="11" font-family="IBM Plex Mono, monospace">Ø = ' + d.diameterCm + ' cm</text>' +
        '<line x1="270" y1="40" x2="270" y2="138" stroke="#D97706" stroke-width="1.2" marker-start="url(#arrow)" marker-end="url(#arrow)"/>' +
        '<text x="280" y="93" fill="#1E293B" font-size="11" font-family="IBM Plex Mono, monospace">T = ' + d.heightM + ' m</text>';
    } else if (type === 'footing') {
      shapeMarkup =
        '<rect x="110" y="108" width="200" height="28" fill="#CBD5E1" stroke="#334155" stroke-width="1.5"/>' +
        '<polygon points="110,108 182,70 238,70 310,108" fill="#E2E8F0" stroke="#334155" stroke-width="1.5"/>' +
        '<rect x="182" y="34" width="56" height="36" fill="none" stroke="#64748B" stroke-dasharray="4 3" stroke-width="1.2"/>' +
        '<line x1="110" y1="152" x2="310" y2="152" stroke="#D97706" stroke-width="1.2" marker-start="url(#arrow)" marker-end="url(#arrow)"/>' +
        '<text x="150" y="168" fill="#1E293B" font-size="11" font-family="IBM Plex Mono, monospace">Tapak ' + d.lengthM + ' × ' + d.widthM + ' m</text>' +
        '<text x="322" y="126" fill="#B45309" font-size="11" font-family="IBM Plex Mono, monospace">t₁=' + d.thicknessCm + 'cm</text>' +
        '<text x="322" y="94" fill="#334155" font-size="11" font-family="IBM Plex Mono, monospace">t₂=' + d.slopeHeightCm + 'cm</text>';
    } else {
      shapeMarkup =
        '<polygon points="85,142 135,142 135,116 185,116 185,90 235,90 235,64 285,64 285,38 320,38 320,56 115,152 85,152" fill="#CBD5E1" stroke="#334155" stroke-width="1.5"/>' +
        '<text x="105" y="34" fill="#1E293B" font-size="11" font-family="IBM Plex Mono, monospace">' + d.stepCount + ' anak tangga · Lebar ' + d.stairWidthM + ' m</text>' +
        '<text x="248" y="126" fill="#B45309" font-size="11" font-family="IBM Plex Mono, monospace">Optrade ' + d.riserCm + 'cm / Antrade ' + d.treadCm + 'cm</text>' +
        '<text x="248" y="144" fill="#334155" font-size="11" font-family="IBM Plex Mono, monospace">Tebal pelat = ' + d.waistCm + ' cm</text>';
    }

    document.getElementById('blueprint-stage').innerHTML =
      '<svg viewBox="0 0 420 180" role="img" aria-label="Diagram teknis elemen beton">' +
      '<defs>' +
      '<pattern id="draftGrid" width="20" height="20" patternUnits="userSpaceOnUse">' +
      '<path d="M 20 0 L 0 0 0 20" fill="none" stroke="#E5E7EB" stroke-width="0.6"/>' +
      '</pattern>' +
      '<marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">' +
      '<path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#D97706"/>' +
      '</marker>' +
      '</defs>' +
      '<rect x="0" y="0" width="420" height="180" fill="url(#draftGrid)"/>' +
      shapeMarkup +
      '</svg>';
  }

  function renderDimensionInputs() {
    var type = state.elementType;
    var d = state.dimensions;
    var fields = [];

    if (type === 'slab') {
      fields = [
        { key: 'lengthM', label: 'Panjang (P)', unit: 'm', step: 0.1, min: 0, val: d.lengthM },
        { key: 'widthM', label: 'Lebar (L)', unit: 'm', step: 0.1, min: 0, val: d.widthM },
        { key: 'thicknessCm', label: 'Tebal Pelat (t)', unit: 'cm', step: 1, min: 0, val: d.thicknessCm }
      ];
    } else if (type === 'beam') {
      fields = [
        { key: 'lengthM', label: 'Panjang Bentang (P)', unit: 'm', step: 0.1, min: 0, val: d.lengthM },
        { key: 'sectionWidthCm', label: 'Lebar Balok (b)', unit: 'cm', step: 1, min: 0, val: d.sectionWidthCm },
        { key: 'sectionDepthCm', label: 'Tinggi Balok (h)', unit: 'cm', step: 1, min: 0, val: d.sectionDepthCm }
      ];
    } else if (type === 'column_rect') {
      fields = [
        { key: 'sectionWidthCm', label: 'Lebar Penampang (b)', unit: 'cm', step: 1, min: 0, val: d.sectionWidthCm },
        { key: 'sectionDepthCm', label: 'Tebal Penampang (h)', unit: 'cm', step: 1, min: 0, val: d.sectionDepthCm },
        { key: 'heightM', label: 'Tinggi Kolom (T)', unit: 'm', step: 0.1, min: 0, val: d.heightM }
      ];
    } else if (type === 'column_round') {
      fields = [
        { key: 'diameterCm', label: 'Diameter Kolom (Ø)', unit: 'cm', step: 1, min: 0, val: d.diameterCm },
        { key: 'heightM', label: 'Tinggi Kolom (T)', unit: 'm', step: 0.1, min: 0, val: d.heightM }
      ];
    } else if (type === 'footing') {
      fields = [
        { key: 'lengthM', label: 'Panjang Tapak (P)', unit: 'm', step: 0.1, min: 0, val: d.lengthM },
        { key: 'widthM', label: 'Lebar Tapak (L)', unit: 'm', step: 0.1, min: 0, val: d.widthM },
        { key: 'thicknessCm', label: 'Tebal Pelat Dasar (t₁)', unit: 'cm', step: 1, min: 0, val: d.thicknessCm },
        { key: 'slopeHeightCm', label: 'Tinggi Limas Miring (t₂)', unit: 'cm', step: 1, min: 0, val: d.slopeHeightCm },
        { key: 'pedestalWidthCm', label: 'Lebar Atas / Leher', unit: 'cm', step: 1, min: 0, val: d.pedestalWidthCm },
        { key: 'pedestalDepthCm', label: 'Panjang Atas / Leher', unit: 'cm', step: 1, min: 0, val: d.pedestalDepthCm }
      ];
    } else if (type === 'stairs') {
      fields = [
        { key: 'stairWidthM', label: 'Lebar Tangga', unit: 'm', step: 0.1, min: 0, val: d.stairWidthM },
        { key: 'stepCount', label: 'Jumlah Anak Tangga', unit: 'buah', step: 1, min: 1, val: d.stepCount },
        { key: 'riserCm', label: 'Tinggi Tanjakan (Optrade)', unit: 'cm', step: 1, min: 0, val: d.riserCm },
        { key: 'treadCm', label: 'Lebar Pijakan (Antrade)', unit: 'cm', step: 1, min: 0, val: d.treadCm },
        { key: 'waistCm', label: 'Tebal Pelat Miring', unit: 'cm', step: 1, min: 0, val: d.waistCm }
      ];
    }

    fields.push({
      key: '__qty__',
      label: 'Jumlah Elemen Identik',
      unit: 'unit',
      step: 1,
      min: 1,
      val: state.quantity
    });

    var container = document.getElementById('dimension-inputs');
    container.innerHTML = fields
      .map(function (f) {
        return (
          '<label>' +
          '<span class="field-label">' + f.label + '</span>' +
          '<div class="input-group">' +
          '<input type="number" inputmode="decimal" min="' + f.min + '" step="' + f.step + '" value="' + f.val + '" data-dim-key="' + f.key + '" />' +
          '<span class="input-unit">' + f.unit + '</span>' +
          '</div>' +
          '</label>'
        );
      })
      .join('');

    var inputs = container.querySelectorAll('input');
    for (var i = 0; i < inputs.length; i++) {
      inputs[i].addEventListener('input', function (e) {
        var key = e.target.getAttribute('data-dim-key');
        var raw = parseFloat(e.target.value);
        var val = isNaN(raw) ? 0 : Math.max(parseFloat(e.target.min) || 0, raw);
        if (key === '__qty__') {
          state.quantity = Math.max(1, Math.round(val));
        } else if (key === 'stepCount') {
          state.dimensions[key] = Math.max(1, Math.round(val));
        } else {
          state.dimensions[key] = val;
        }
        updateCalculationOutput();
      });
    }
  }

  function renderPriceEditor() {
    var el = document.getElementById('price-editor');
    if (!state.showPriceEditor) {
      el.classList.add('hidden');
      return;
    }
    el.classList.remove('hidden');

    var items = [
      { key: 'cementPerBag', label: 'Semen (' + state.bagWeightKg + 'kg)', unit: 'Rp', step: 1000, val: state.prices.cementPerBag },
      { key: 'sandPerM3', label: 'Pasir Beton', unit: 'Rp/m³', step: 5000, val: state.prices.sandPerM3 },
      { key: 'gravelPerM3', label: 'Kerikil / Split', unit: 'Rp/m³', step: 5000, val: state.prices.gravelPerM3 },
      { key: 'readyMixPerM3', label: 'Ready-Mix', unit: 'Rp/m³', step: 10000, val: state.prices.readyMixPerM3 }
    ];

    el.innerHTML = items
      .map(function (p) {
        return (
          '<label>' +
          '<span class="field-label">' + p.label + '</span>' +
          '<div class="input-group">' +
          '<input type="number" min="0" step="' + p.step + '" value="' + p.val + '" data-price-key="' + p.key + '" />' +
          '<span class="input-unit">' + p.unit + '</span>' +
          '</div>' +
          '</label>'
        );
      })
      .join('');

    var inputs = el.querySelectorAll('input');
    for (var i = 0; i < inputs.length; i++) {
      inputs[i].addEventListener('input', function (e) {
        var k = e.target.getAttribute('data-price-key');
        var v = parseFloat(e.target.value);
        state.prices[k] = isNaN(v) ? 0 : Math.max(0, v);
        updateCalculationOutput();
      });
    }
  }

  function updateCalculationOutput() {
    var grade = getGrade(state.gradeId);
    var res = calculateConcrete(
      state.elementType,
      state.dimensions,
      state.quantity,
      state.gradeId,
      state.wastePercent,
      state.bagWeightKg,
      state.prices
    );

    document.getElementById('formula-label').textContent = res.formulaLabel;
    renderBlueprint();

    document.getElementById('grade-application').textContent = grade.application;
    document.getElementById('waste-badge').textContent = '+' + state.wastePercent + '%';
    document.getElementById('result-meta').textContent =
      grade.label + ' · ' + state.quantity + ' unit · +' + state.wastePercent + '% waste';

    document.getElementById('res-total-m3').textContent = formatNumber(res.totalVolumeM3, 3);
    document.getElementById('res-net-m3').textContent = 'Volume Bersih: ' + formatNumber(res.netVolumeM3, 3) + ' m³';
    document.getElementById('res-waste-m3').textContent = 'Waste: ' + formatNumber(res.wasteVolumeM3, 3) + ' m³';
    document.getElementById('res-liters').textContent = formatNumber(res.totalLiters, 0) + ' Liter';

    document.getElementById('res-truck-7').textContent = formatNumber(res.trucks7M3, 1) + ' truk (7 m³)';
    document.getElementById('res-truck-3').textContent = 'atau ' + formatNumber(res.trucks3M3, 1) + ' mini-mix (3 m³)';

    document.getElementById('res-cement-note').textContent =
      'Kemasan ' + state.bagWeightKg + ' kg/sak (' + grade.cementKgPerM3 + ' kg/m³)';
    document.getElementById('res-cement-bags').textContent = res.cementBags + ' sak';
    document.getElementById('res-cement-kg').textContent = formatNumber(res.cementKg, 1) + ' kg';

    document.getElementById('res-sand-m3').textContent = formatNumber(res.sandM3, 2) + ' m³';
    document.getElementById('res-sand-kg').textContent = formatNumber(res.sandKg, 0) + ' kg';

    document.getElementById('res-gravel-m3').textContent = formatNumber(res.gravelM3, 2) + ' m³';
    document.getElementById('res-gravel-kg').textContent = formatNumber(res.gravelKg, 0) + ' kg';

    document.getElementById('res-water-note').textContent = 'Rasio ' + grade.waterLitersPerM3 + ' liter/m³';
    document.getElementById('res-water-liters').textContent = formatNumber(res.waterLiters, 0) + ' liter';

    document.getElementById('res-sitemix-cost').textContent = formatIDR(res.estimatedSiteMixCost);
    document.getElementById('res-readymix-cost').textContent = formatIDR(res.estimatedReadyMixCost);
  }

  function updateBoqNavCounts() {
    var label = 'Rekap Proyek (' + state.projectItems.length + ')';
    document.getElementById('nav-boq-desktop').textContent = label;
    document.getElementById('nav-boq-mobile').textContent = label;
  }

  function getFilteredBoqItems() {
    var q = state.searchQuery.trim().toLowerCase();
    return state.projectItems.filter(function (item) {
      var matchType = state.typeFilter === 'all' || item.elementType === state.typeFilter;
      var matchQuery =
        q === '' ||
        item.name.toLowerCase().indexOf(q) !== -1 ||
        item.gradeId.toLowerCase().indexOf(q) !== -1;
      return matchType && matchQuery;
    });
  }

  function renderBoq() {
    updateBoqNavCounts();
    var populated = document.getElementById('boq-populated');
    var empty = document.getElementById('boq-empty');

    if (state.projectItems.length === 0) {
      populated.classList.add('hidden');
      empty.classList.remove('hidden');
      return;
    }

    populated.classList.remove('hidden');
    empty.classList.add('hidden');

    var filtered = getFilteredBoqItems();
    var totals = filtered.reduce(
      function (acc, item) {
        acc.net += item.netVolumeM3;
        acc.total += item.totalVolumeM3;
        acc.bags += item.cementBags;
        acc.sand += item.sandM3;
        acc.gravel += item.gravelM3;
        acc.cost += item.estimatedCost;
        return acc;
      },
      { net: 0, total: 0, bags: 0, sand: 0, gravel: 0, cost: 0 }
    );

    document.getElementById('boq-kpi-vol').textContent = formatNumber(totals.total, 3) + ' m³';
    document.getElementById('boq-kpi-net').textContent = 'Bersih ' + formatNumber(totals.net, 3) + ' m³';
    document.getElementById('boq-kpi-bags').textContent = totals.bags + ' sak';
    document.getElementById('boq-kpi-agg').textContent = formatNumber(totals.sand, 1) + ' / ' + formatNumber(totals.gravel, 1) + ' m³';
    document.getElementById('boq-kpi-cost').textContent = formatIDR(totals.cost);

    var tbody = document.getElementById('boq-tbody');
    if (filtered.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="9" style="text-align:center; padding: 32px; color: var(--text-muted);">Tidak ada item yang sesuai dengan filter pencarian.</td></tr>';
      return;
    }

    tbody.innerHTML = filtered
      .map(function (item) {
        return (
          '<tr>' +
          '<td><div style="font-weight:500;">' + escapeHtml(item.name) + '</div>' +
          '<div style="font-size:12px; color:var(--text-muted);">' + ELEMENT_LABELS[item.elementType] + '</div></td>' +
          '<td class="mono" style="font-size:12px; color:var(--text-secondary); white-space:nowrap;">' + escapeHtml(item.summarySpec) + '</td>' +
          '<td class="mono" style="font-size:12px; white-space:nowrap;">' + item.gradeId + ' · +' + item.wastePercent + '%</td>' +
          '<td class="text-right mono">' + item.quantity + '</td>' +
          '<td class="text-right mono" style="font-weight:600;">' + formatNumber(item.totalVolumeM3, 3) + ' m³</td>' +
          '<td class="text-right mono" style="white-space:nowrap;">' + item.cementBags + ' sak</td>' +
          '<td class="text-right mono" style="font-size:12px; color:var(--text-secondary); white-space:nowrap;">' + formatNumber(item.sandM3, 2) + ' / ' + formatNumber(item.gravelM3, 2) + ' m³</td>' +
          '<td class="text-right mono" style="white-space:nowrap;">' + formatIDR(item.estimatedCost) + '</td>' +
          '<td class="text-right"><button type="button" class="icon-btn" data-remove-id="' + item.id + '" aria-label="Hapus item">✕</button></td>' +
          '</tr>'
        );
      })
      .join('');

    var delButtons = tbody.querySelectorAll('[data-remove-id]');
    for (var i = 0; i < delButtons.length; i++) {
      delButtons[i].addEventListener('click', function (e) {
        var id = e.currentTarget.getAttribute('data-remove-id');
        state.projectItems = state.projectItems.filter(function (it) {
          return it.id !== id;
        });
        saveItems();
        renderBoq();
      });
    }
  }

  function renderStandards() {
    var tbody = document.getElementById('standards-tbody');
    tbody.innerHTML = CONCRETE_GRADES.map(function (g) {
      return (
        '<tr>' +
        '<td class="mono" style="font-weight:600; white-space:nowrap;">' + g.label + '</td>' +
        '<td class="mono" style="font-size:12px; color:var(--text-secondary); white-space:nowrap;">' + g.fcMpa + '</td>' +
        '<td class="text-right mono">' + g.cementKgPerM3 + '</td>' +
        '<td class="text-right mono">' + g.sandKgPerM3 + '</td>' +
        '<td class="text-right mono">' + g.gravelKgPerM3 + '</td>' +
        '<td class="text-right mono">' + g.waterLitersPerM3 + '</td>' +
        '<td class="text-right mono" style="white-space:nowrap;">' + formatIDR(g.readyMixPricePerM3) + '</td>' +
        '<td style="font-size:12px; color:var(--text-secondary); max-width:300px;">' + g.application + '</td>' +
        '</tr>'
      );
    }).join('');
  }

  function exportCsv(items) {
    var headers = [
      'Nama Elemen',
      'Tipe Struktur',
      'Spesifikasi Dimensi',
      'Mutu Beton',
      'Jumlah Unit',
      'Waste (%)',
      'Volume Bersih (m3)',
      'Total Volume + Waste (m3)',
      'Semen (Sak)',
      'Pasir (m3)',
      'Kerikil Split (m3)',
      'Estimasi Biaya Material (IDR)'
    ];

    var rows = items.map(function (it) {
      return [
        '"' + it.name.replace(/"/g, '""') + '"',
        '"' + ELEMENT_LABELS[it.elementType] + '"',
        '"' + it.summarySpec + '"',
        it.gradeId,
        it.quantity,
        it.wastePercent,
        it.netVolumeM3.toFixed(3),
        it.totalVolumeM3.toFixed(3),
        it.cementBags,
        it.sandM3.toFixed(2),
        it.gravelM3.toFixed(2),
        Math.round(it.estimatedCost)
      ].join(',');
    });

    var csvContent = '\uFEFF' + headers.join(',') + '\n' + rows.join('\n');
    var blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'ConcreteCalc_BOQ_' + new Date().toISOString().slice(0, 10) + '.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function switchTab(tabId) {
    state.activeTab = tabId;
    var panels = document.querySelectorAll('.view-panel');
    for (var i = 0; i < panels.length; i++) {
      panels[i].classList.toggle('is-active', panels[i].id === 'view-' + tabId);
    }
    var tabs = document.querySelectorAll('.nav-tab');
    for (var j = 0; j < tabs.length; j++) {
      tabs[j].classList.toggle('is-active', tabs[j].getAttribute('data-tab') === tabId);
    }
  }

  function init() {
    state.projectItems = loadItems();

    // Populate Grade Select
    var gradeSelect = document.getElementById('grade-select');
    gradeSelect.innerHTML = CONCRETE_GRADES.map(function (g) {
      return '<option value="' + g.id + '">' + g.label + ' — ' + g.fcMpa + '</option>';
    }).join('');
    gradeSelect.value = state.gradeId;
    gradeSelect.addEventListener('change', function (e) {
      state.gradeId = e.target.value;
      var spec = getGrade(state.gradeId);
      state.prices.readyMixPerM3 = spec.readyMixPricePerM3;
      renderPriceEditor();
      updateCalculationOutput();
    });

    // Navigation Tabs
    var navTabs = document.querySelectorAll('.nav-tab');
    for (var i = 0; i < navTabs.length; i++) {
      navTabs[i].addEventListener('click', function (e) {
        switchTab(e.currentTarget.getAttribute('data-tab'));
      });
    }
    document.getElementById('brand-link').addEventListener('click', function (e) {
      e.preventDefault();
      switchTab('calculator');
    });

    // Element Segmented Buttons
    var elemBtns = document.querySelectorAll('#element-tabs .seg-btn');
    for (var j = 0; j < elemBtns.length; j++) {
      elemBtns[j].addEventListener('click', function (e) {
        var nextType = e.currentTarget.getAttribute('data-element');
        state.elementType = nextType;
        for (var k = 0; k < elemBtns.length; k++) {
          var isAct = elemBtns[k] === e.currentTarget;
          elemBtns[k].classList.toggle('is-active', isAct);
          elemBtns[k].setAttribute('aria-selected', isAct ? 'true' : 'false');
        }
        document.getElementById('boq-item-name').value = ELEMENT_LABELS[nextType] + ' Baru';
        renderDimensionInputs();
        updateCalculationOutput();
      });
    }

    // Waste Presets & Custom
    var wasteBtns = document.querySelectorAll('#waste-presets .preset-btn');
    var wasteCustom = document.getElementById('waste-custom');
    function syncWasteButtons() {
      for (var m = 0; m < wasteBtns.length; m++) {
        wasteBtns[m].classList.toggle(
          'is-active',
          parseFloat(wasteBtns[m].getAttribute('data-waste')) === state.wastePercent
        );
      }
      wasteCustom.value = state.wastePercent;
    }
    for (var w = 0; w < wasteBtns.length; w++) {
      wasteBtns[w].addEventListener('click', function (e) {
        state.wastePercent = parseFloat(e.currentTarget.getAttribute('data-waste'));
        syncWasteButtons();
        updateCalculationOutput();
      });
    }
    wasteCustom.addEventListener('input', function (e) {
      var val = parseFloat(e.target.value);
      state.wastePercent = isNaN(val) ? 0 : Math.max(0, Math.min(50, val));
      for (var m = 0; m < wasteBtns.length; m++) {
        wasteBtns[m].classList.toggle(
          'is-active',
          parseFloat(wasteBtns[m].getAttribute('data-waste')) === state.wastePercent
        );
      }
      updateCalculationOutput();
    });

    // Bag Weight
    var bagBtns = document.querySelectorAll('#bag-weight-tabs .preset-btn');
    for (var b = 0; b < bagBtns.length; b++) {
      bagBtns[b].addEventListener('click', function (e) {
        state.bagWeightKg = parseInt(e.currentTarget.getAttribute('data-bag'), 10);
        for (var x = 0; x < bagBtns.length; x++) {
          bagBtns[x].classList.toggle('is-active', bagBtns[x] === e.currentTarget);
        }
        renderPriceEditor();
        updateCalculationOutput();
      });
    }

    // Price Editor Toggle
    var togglePriceBtn = document.getElementById('toggle-price-btn');
    togglePriceBtn.addEventListener('click', function () {
      state.showPriceEditor = !state.showPriceEditor;
      togglePriceBtn.textContent = state.showPriceEditor
        ? 'Sembunyikan Pengaturan Harga Satuan'
        : 'Sesuaikan Harga Satuan Material & Ready-Mix';
      renderPriceEditor();
    });

    // Reset Calculator
    document.getElementById('reset-calc-btn').addEventListener('click', function () {
      state.dimensions = Object.assign({}, DEFAULT_DIMENSIONS);
      state.quantity = 1;
      state.wastePercent = 5;
      state.bagWeightKg = 50;
      state.gradeId = 'K-225';
      gradeSelect.value = 'K-225';
      syncWasteButtons();
      for (var x = 0; x < bagBtns.length; x++) {
        bagBtns[x].classList.toggle('is-active', bagBtns[x].getAttribute('data-bag') === '50');
      }
      document.getElementById('boq-item-name').value = ELEMENT_LABELS[state.elementType] + ' Baru';
      renderDimensionInputs();
      updateCalculationOutput();
    });

    // Add to BOQ
    var addBoqBtn = document.getElementById('add-boq-btn');
    addBoqBtn.addEventListener('click', function () {
      var nameInput = document.getElementById('boq-item-name');
      var cleanName = nameInput.value.trim() || ELEMENT_LABELS[state.elementType];
      var calc = calculateConcrete(
        state.elementType,
        state.dimensions,
        state.quantity,
        state.gradeId,
        state.wastePercent,
        state.bagWeightKg,
        state.prices
      );

      state.projectItems.unshift({
        id: 'item-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        name: cleanName,
        elementType: state.elementType,
        gradeId: state.gradeId,
        quantity: Math.max(1, state.quantity),
        wastePercent: state.wastePercent,
        bagWeightKg: state.bagWeightKg,
        summarySpec: buildSummarySpec(state.elementType, state.dimensions),
        netVolumeM3: calc.netVolumeM3,
        totalVolumeM3: calc.totalVolumeM3,
        cementBags: calc.cementBags,
        sandM3: calc.sandM3,
        gravelM3: calc.gravelM3,
        estimatedCost: calc.estimatedSiteMixCost
      });

      saveItems();
      renderBoq();
      addBoqBtn.textContent = '✓ Ditambahkan ke Rekap Proyek';
      setTimeout(function () {
        addBoqBtn.textContent = '+ Tambahkan ke Rekap Proyek';
      }, 1800);
    });

    // BOQ Search & Filter
    document.getElementById('boq-search').addEventListener('input', function (e) {
      state.searchQuery = e.target.value;
      renderBoq();
    });
    document.getElementById('boq-filter-type').addEventListener('change', function (e) {
      state.typeFilter = e.target.value;
      renderBoq();
    });

    // BOQ Actions
    var copyBtn = document.getElementById('boq-copy-btn');
    copyBtn.addEventListener('click', function () {
      var filtered = getFilteredBoqItems();
      var totalVol = filtered.reduce(function (s, i) { return s + i.totalVolumeM3; }, 0);
      var totalBags = filtered.reduce(function (s, i) { return s + i.cementBags; }, 0);
      var totalSand = filtered.reduce(function (s, i) { return s + i.sandM3; }, 0);
      var totalGravel = filtered.reduce(function (s, i) { return s + i.gravelM3; }, 0);
      var totalCost = filtered.reduce(function (s, i) { return s + i.estimatedCost; }, 0);
      var lines = [
        'REKAP VOLUME BETON — ConcreteCalc',
        'Total Elemen: ' + filtered.length + ' item',
        'Total Volume (+Waste): ' + totalVol.toFixed(3) + ' m³',
        'Semen Portland: ' + totalBags + ' sak',
        'Pasir Beton: ' + totalSand.toFixed(2) + ' m³',
        'Kerikil Split: ' + totalGravel.toFixed(2) + ' m³',
        'Estimasi Biaya Material: ' + formatIDR(totalCost),
        ''
      ].concat(
        filtered.map(function (i, idx) {
          return (idx + 1) + '. ' + i.name + ' (' + ELEMENT_LABELS[i.elementType] + ' · ' + i.gradeId + ') — ' + i.quantity + ' unit — ' + i.totalVolumeM3.toFixed(3) + ' m³';
        })
      );

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(lines.join('\n')).then(function () {
          copyBtn.textContent = '✓ Tersalin';
          setTimeout(function () {
            copyBtn.textContent = 'Salin Ringkasan';
          }, 1800);
        });
      }
    });

    document.getElementById('boq-export-btn').addEventListener('click', function () {
      exportCsv(getFilteredBoqItems());
    });
    document.getElementById('header-export-btn').addEventListener('click', function () {
      if (state.projectItems.length === 0) {
        switchTab('boq');
      } else {
        exportCsv(state.projectItems);
      }
    });
    document.getElementById('boq-clear-btn').addEventListener('click', function () {
      state.projectItems = [];
      saveItems();
      renderBoq();
    });
    document.getElementById('empty-go-calc-btn').addEventListener('click', function () {
      switchTab('calculator');
    });
    document.getElementById('empty-load-sample-btn').addEventListener('click', function () {
      state.projectItems = createSampleItems();
      saveItems();
      renderBoq();
    });

    // Initial Render
    renderDimensionInputs();
    updateCalculationOutput();
    renderBoq();
    renderStandards();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
