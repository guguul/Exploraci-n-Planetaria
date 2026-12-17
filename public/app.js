/**
 * Cliente interactivo del Catálogo de Muestras Planetarias.
 * Combina selector orbital animado de sectores con operaciones CRUD en vivo
 * sobre la API REST y la API GraphQL del servidor NestJS.
 */

const SECTOR_TO_GQL = {
  'Cráter Norte': 'CRATER_NORTE',
  'Subsuelo Alpha': 'SUBSUELO_ALPHA',
  'Zona Abisal': 'ZONA_ABISAL',
};

const GQL_TO_SECTOR = {
  CRATER_NORTE: 'Cráter Norte',
  SUBSUELO_ALPHA: 'Subsuelo Alpha',
  ZONA_ABISAL: 'Zona Abisal',
};

const SECTOR_TELEMETRY = {
  '': {
    code: 'SEC-ALL // ÓRBITA GLOBAL',
    name: 'Todos los Sectores Planetarios',
    desc: 'Cobertura orbital completa sobre Cráter Norte, Subsuelo Alpha y Zona Abisal.',
  },
  'Cráter Norte': {
    code: 'SEC-01 // ÓRBITA POLAR',
    name: 'Cráter Norte',
    desc: 'Región de impacto polar con depósitos minerales cristalinos e isótopos expuestos.',
  },
  'Subsuelo Alpha': {
    code: 'SEC-02 // CAVERNAS BASÁLTICAS',
    name: 'Subsuelo Alpha',
    desc: 'Red de túneles profundos con anomalías térmicas y bolsas de gases volátiles.',
  },
  'Zona Abisal': {
    code: 'SEC-03 // FOSA OCEÁNICA',
    name: 'Zona Abisal',
    desc: 'Bioma submarino de alta presión con actividad hidrotermal y colonias orgánicas.',
  },
};

const SAMPLE_FIELDS = `
  id
  title
  description
  status
  detectedProperties
  collectionDate
  sector
  createdAt
  updatedAt
`;

const state = {
  mode: 'REST',
  editingId: null,
  samples: [],
};

const els = {
  btnRest: document.getElementById('btn-mode-rest'),
  btnGraphql: document.getElementById('btn-mode-graphql'),
  statTotal: document.getElementById('stat-total'),
  statQuarantined: document.getElementById('stat-quarantined'),
  statScanning: document.getElementById('stat-scanning'),
  statCataloged: document.getElementById('stat-cataloged'),
  statDecommissioned: document.getElementById('stat-decommissioned'),
  filterSearch: document.getElementById('filter-search'),
  filterSector: document.getElementById('filter-sector'),
  filterStatus: document.getElementById('filter-status'),
  filterProperty: document.getElementById('filter-property'),
  btnApplyFilters: document.getElementById('btn-apply-filters'),
  btnResetFilters: document.getElementById('btn-reset-filters'),
  btnNewSample: document.getElementById('btn-new-sample'),
  btnSectorAll: document.getElementById('btn-sector-all'),
  telemetryCode: document.getElementById('telemetry-code'),
  telemetryName: document.getElementById('telemetry-name'),
  telemetryDesc: document.getElementById('telemetry-desc'),
  telemetryCount: document.getElementById('telemetry-count'),
  telemetryProtocol: document.getElementById('telemetry-protocol'),
  samplesList: document.getElementById('samples-list'),
  listCount: document.getElementById('list-count'),
  formTitle: document.getElementById('form-title'),
  btnCancelEdit: document.getElementById('btn-cancel-edit'),
  form: document.getElementById('sample-form'),
  sampleId: document.getElementById('sample-id'),
  inputTitle: document.getElementById('input-title'),
  inputDescription: document.getElementById('input-description'),
  inputStatus: document.getElementById('input-status'),
  inputSector: document.getElementById('input-sector'),
  inputDate: document.getElementById('input-date'),
  formFeedback: document.getElementById('form-feedback'),
  btnSubmit: document.getElementById('btn-submit'),
  inspectorBadge: document.getElementById('inspector-badge'),
  inspectorEndpoint: document.getElementById('inspector-endpoint'),
  inspectorTrace: document.getElementById('inspector-trace'),
  inspectorOutput: document.getElementById('inspector-output'),
};

function toLocalDatetimeInput(isoDate) {
  const date = isoDate ? new Date(isoDate) : new Date();
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

function formatSectorLabel(sector) {
  return GQL_TO_SECTOR[sector] || sector;
}

function showFeedback(message, type = 'success') {
  els.formFeedback.textContent = message;
  els.formFeedback.className = `feedback ${type}`;
}

function clearFeedback() {
  els.formFeedback.className = 'feedback hidden';
  els.formFeedback.textContent = '';
}

function updateInspector(operation, traceId, payload) {
  els.inspectorBadge.textContent = state.mode;
  els.inspectorEndpoint.textContent = operation;
  els.inspectorTrace.textContent = traceId || 'N/A';
  els.inspectorOutput.textContent = JSON.stringify(payload, null, 2);
}

function animateCounter(element, targetValue) {
  const startValue = Number(element.textContent) || 0;
  if (startValue === targetValue) return;

  const duration = 360;
  const startTime = performance.now();

  function tick(now) {
    const progress = Math.min((now - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    element.textContent = String(
      Math.round(startValue + (targetValue - startValue) * eased),
    );
    if (progress < 1) {
      requestAnimationFrame(tick);
    }
  }

  requestAnimationFrame(tick);
}

function syncOrbitalTelemetry(visibleCount) {
  const activeSector = els.filterSector.value;
  const info = SECTOR_TELEMETRY[activeSector] || SECTOR_TELEMETRY[''];

  els.telemetryCode.textContent = info.code;
  els.telemetryName.textContent = info.name;
  els.telemetryDesc.textContent = info.desc;
  els.telemetryCount.textContent = String(visibleCount);
  els.telemetryProtocol.textContent =
    state.mode === 'REST' ? 'REST /api/samples' : 'GraphQL /graphql';

  document.querySelectorAll('.sector-orbit-btn').forEach((btn) => {
    const btnSector = btn.getAttribute('data-sector');
    btn.classList.toggle('active', btnSector === activeSector);
  });

  window.dispatchEvent(
    new CustomEvent('planet:sector-change', {
      detail: { sector: activeSector },
    }),
  );
}

function selectSectorFromOrbit(sector) {
  clearFeedback();
  els.filterSector.value = sector;
  loadSamples().catch((err) => showFeedback(err.message, 'error'));
}

async function executeRest(method, url, body = null) {
  const options = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };
  if (body) {
    options.body = JSON.stringify(body);
  }

  const response = await fetch(url, options);
  const traceId = response.headers.get('X-Request-Id');
  const json = await response.json();
  updateInspector(`${method} ${url}`, traceId, json);

  if (!response.ok || json.success === false) {
    const msg = Array.isArray(json.message)
      ? json.message.join(' | ')
      : json.message || 'Error en petición REST';
    throw new Error(msg);
  }

  return json.data;
}

async function executeGraphql(operationLabel, query, variables = {}) {
  const response = await fetch('/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  const traceId = response.headers.get('X-Request-Id');
  const json = await response.json();
  updateInspector(`POST /graphql (${operationLabel})`, traceId, json);

  if (!response.ok || (json.errors && json.errors.length > 0)) {
    const firstErr = json.errors?.[0];
    const details = firstErr?.extensions?.details;
    const msg = Array.isArray(details)
      ? details.join(' | ')
      : firstErr?.message || 'Error en operación GraphQL';
    throw new Error(msg);
  }

  return json.data;
}

function getFilters() {
  const filters = {};
  if (els.filterSearch.value.trim()) {
    filters.search = els.filterSearch.value.trim();
  }
  if (els.filterSector.value) filters.sector = els.filterSector.value;
  if (els.filterStatus.value) filters.status = els.filterStatus.value;
  if (els.filterProperty.value) filters.property = els.filterProperty.value;
  return filters;
}

async function loadSamples() {
  const filters = getFilters();

  if (state.mode === 'REST') {
    const params = new URLSearchParams(filters);
    const qs = params.toString();
    const samples = await executeRest(
      'GET',
      `/api/samples${qs ? `?${qs}` : ''}`,
    );
    const stats = await executeRest('GET', '/api/samples/stats');
    renderStats(stats);
    renderSamples(samples);
    syncOrbitalTelemetry(samples.length);
    return;
  }

  const gqlFilter = { ...filters };
  if (gqlFilter.sector) {
    gqlFilter.sector = SECTOR_TO_GQL[gqlFilter.sector] || gqlFilter.sector;
  }

  const query = `
    query CatalogDashboard($filter: FilterSamplesDto) {
      samples(filter: $filter) { ${SAMPLE_FIELDS} }
      sampleStats {
        total
        quarantined
        scanning
        cataloged
        decommissioned
      }
    }
  `;
  const hasFilter = Object.keys(gqlFilter).length > 0;
  const data = await executeGraphql(
    'query CatalogDashboard',
    query,
    hasFilter ? { filter: gqlFilter } : {},
  );
  renderStats(data.sampleStats);
  renderSamples(data.samples);
  syncOrbitalTelemetry(data.samples.length);
}

function renderStats(stats) {
  animateCounter(els.statTotal, stats.total ?? 0);
  animateCounter(els.statQuarantined, stats.quarantined ?? 0);
  animateCounter(els.statScanning, stats.scanning ?? 0);
  animateCounter(els.statCataloged, stats.cataloged ?? 0);
  animateCounter(els.statDecommissioned, stats.decommissioned ?? 0);
}

function renderSamples(samples) {
  state.samples = samples;
  els.listCount.textContent = String(samples.length);

  if (!samples.length) {
    els.samplesList.innerHTML =
      '<div class="empty-state">No hay muestras que coincidan con los filtros o el sector seleccionado.</div>';
    return;
  }

  els.samplesList.innerHTML = '';
  samples.forEach((sample, index) => {
    const card = document.createElement('article');
    card.className = `sample-card${sample.status === 'Scanning' ? ' is-scanning' : ''}`;
    card.style.setProperty('--card-index', String(index));

    const top = document.createElement('div');
    top.className = 'sample-card-top';

    const titleWrap = document.createElement('div');
    const titleEl = document.createElement('h3');
    titleEl.className = 'sample-title';
    titleEl.textContent = sample.title;
    const idEl = document.createElement('div');
    idEl.className = 'sample-id';
    idEl.textContent = `ID: ${sample.id}`;
    titleWrap.append(titleEl, idEl);

    const statusBadge = document.createElement('span');
    statusBadge.className = `badge badge-${sample.status}`;
    statusBadge.textContent = sample.status;

    top.append(titleWrap, statusBadge);

    const descEl = document.createElement('p');
    descEl.className = 'sample-desc';
    descEl.textContent = sample.description;

    const meta = document.createElement('div');
    meta.className = 'sample-meta';
    const sectorBadge = document.createElement('span');
    sectorBadge.className = 'badge badge-sector';
    sectorBadge.textContent = formatSectorLabel(sample.sector);
    meta.append(sectorBadge);

    for (const prop of sample.detectedProperties || []) {
      const chip = document.createElement('span');
      chip.className = 'prop-chip';
      chip.textContent = prop;
      meta.append(chip);
    }

    const footer = document.createElement('div');
    footer.className = 'sample-footer';
    const dateEl = document.createElement('span');
    dateEl.className = 'sample-date';
    dateEl.textContent = `Recolectada: ${new Date(sample.collectionDate).toLocaleString('es-ES')}`;

    const actions = document.createElement('div');
    actions.className = 'sample-actions';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn btn-outline btn-sm';
    editBtn.textContent = 'Editar';
    editBtn.addEventListener('click', () => startEdit(sample));

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn btn-danger btn-sm';
    deleteBtn.textContent = 'Eliminar';
    deleteBtn.addEventListener('click', () => handleDelete(sample));

    actions.append(editBtn, deleteBtn);
    footer.append(dateEl, actions);

    card.append(top, descEl, meta, footer);
    els.samplesList.append(card);
  });
}

function startEdit(sample) {
  clearFeedback();
  state.editingId = sample.id;
  els.sampleId.value = sample.id;
  els.formTitle.textContent = 'Editar Muestra';
  els.btnCancelEdit.classList.remove('hidden');
  els.inputTitle.value = sample.title;
  els.inputDescription.value = sample.description;
  els.inputStatus.value = sample.status;
  els.inputSector.value = formatSectorLabel(sample.sector);
  els.inputDate.value = toLocalDatetimeInput(sample.collectionDate);

  const checkboxes = els.form.querySelectorAll(
    'input[name="detectedProperties"]',
  );
  for (const cb of checkboxes) {
    cb.checked = (sample.detectedProperties || []).includes(cb.value);
  }
  updateSubmitLabel();
  els.inputTitle.scrollIntoView({ behavior: 'smooth', block: 'center' });
  els.inputTitle.focus();
}

function resetForm() {
  state.editingId = null;
  els.sampleId.value = '';
  els.form.reset();
  els.inputDate.value = toLocalDatetimeInput();
  els.formTitle.textContent = 'Registrar Nueva Muestra';
  els.btnCancelEdit.classList.add('hidden');
  updateSubmitLabel();
}

function updateSubmitLabel() {
  const action = state.editingId ? 'Actualizar' : 'Guardar';
  els.btnSubmit.textContent = `${action} vía API ${state.mode}`;
}

function setMode(mode) {
  state.mode = mode;
  els.btnRest.classList.toggle('active', mode === 'REST');
  els.btnGraphql.classList.toggle('active', mode === 'GRAPHQL');
  updateSubmitLabel();
  loadSamples().catch((err) => showFeedback(err.message, 'error'));
}

async function handleSubmit(event) {
  event.preventDefault();
  clearFeedback();

  const checkedProps = Array.from(
    els.form.querySelectorAll('input[name="detectedProperties"]:checked'),
  ).map((cb) => cb.value);

  const payload = {
    title: els.inputTitle.value.trim(),
    description: els.inputDescription.value.trim(),
    status: els.inputStatus.value,
    sector: els.inputSector.value,
    collectionDate: els.inputDate.value
      ? new Date(els.inputDate.value).toISOString()
      : '',
    detectedProperties: checkedProps,
  };

  try {
    if (state.mode === 'REST') {
      if (state.editingId) {
        await executeRest('PATCH', `/api/samples/${state.editingId}`, payload);
        showFeedback('Muestra actualizada correctamente mediante REST.');
      } else {
        await executeRest('POST', '/api/samples', payload);
        showFeedback('Nueva muestra catalogada mediante REST.');
      }
    } else {
      const gqlPayload = {
        ...payload,
        sector: SECTOR_TO_GQL[payload.sector] || payload.sector,
      };
      if (state.editingId) {
        const mutation = `
          mutation UpdateSample($id: ID!, $input: UpdateSampleDto!) {
            updateSample(id: $id, input: $input) { ${SAMPLE_FIELDS} }
          }
        `;
        await executeGraphql('mutation UpdateSample', mutation, {
          id: state.editingId,
          input: gqlPayload,
        });
        showFeedback('Muestra actualizada correctamente mediante GraphQL.');
      } else {
        const mutation = `
          mutation CreateSample($input: CreateSampleDto!) {
            createSample(input: $input) { ${SAMPLE_FIELDS} }
          }
        `;
        await executeGraphql('mutation CreateSample', mutation, {
          input: gqlPayload,
        });
        showFeedback('Nueva muestra catalogada mediante GraphQL.');
      }
    }

    resetForm();
    await loadSamples();
  } catch (err) {
    showFeedback(err.message, 'error');
  }
}

async function handleDelete(sample) {
  clearFeedback();
  try {
    if (state.mode === 'REST') {
      await executeRest('DELETE', `/api/samples/${sample.id}`);
      showFeedback(`Muestra "${sample.title}" eliminada vía REST.`);
    } else {
      const mutation = `
        mutation RemoveSample($id: ID!) {
          removeSample(id: $id) { id title }
        }
      `;
      await executeGraphql('mutation RemoveSample', mutation, {
        id: sample.id,
      });
      showFeedback(`Muestra "${sample.title}" eliminada vía GraphQL.`);
    }

    if (state.editingId === sample.id) {
      resetForm();
    }
    await loadSamples();
  } catch (err) {
    showFeedback(err.message, 'error');
  }
}

els.btnRest.addEventListener('click', () => setMode('REST'));
els.btnGraphql.addEventListener('click', () => setMode('GRAPHQL'));
els.btnApplyFilters.addEventListener('click', () => {
  clearFeedback();
  loadSamples().catch((err) => showFeedback(err.message, 'error'));
});
els.btnResetFilters.addEventListener('click', () => {
  els.filterSearch.value = '';
  els.filterSector.value = '';
  els.filterStatus.value = '';
  els.filterProperty.value = '';
  loadSamples().catch((err) => showFeedback(err.message, 'error'));
});
els.btnSectorAll.addEventListener('click', () => selectSectorFromOrbit(''));
els.btnNewSample.addEventListener('click', () => {
  clearFeedback();
  resetForm();
  els.inputTitle.scrollIntoView({ behavior: 'smooth', block: 'center' });
  els.inputTitle.focus();
});
els.btnCancelEdit.addEventListener('click', () => {
  clearFeedback();
  resetForm();
});
els.form.addEventListener('submit', handleSubmit);

document.querySelectorAll('.sector-orbit-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const sector = btn.getAttribute('data-sector') || '';
    selectSectorFromOrbit(sector);
  });
});

resetForm();
loadSamples().catch((err) => showFeedback(err.message, 'error'));
