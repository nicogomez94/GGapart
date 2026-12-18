// Static reservation walkthrough. All availability and values are illustrative.
const apartments = {
  centro: { name: 'Loft del Centro', image: 'assets/img/maipu.jpeg', area: 'Centro', guests: 4, nightly: 48000, seed: 1 },
  recoleta: { name: 'Estudio Recoleta', image: 'assets/img/riobamba.jpeg', area: 'Recoleta', guests: 2, nightly: 56000, seed: 2 },
  palermo: { name: 'Casa Palermo', image: 'assets/img/palermo.jpeg', area: 'Palermo', guests: 3, nightly: 65000, seed: 3 }
};

const $ = (selector) => document.querySelector(selector);
const today = new Date();
today.setHours(12, 0, 0, 0);
const finalMonth = new Date(today.getFullYear(), today.getMonth() + 6, 1, 12);
let shownMonth = new Date(today.getFullYear(), today.getMonth(), 1, 12);
let arrival = null;
let departure = null;
let selectedApartment = null;
let focusBeforeModal = null;

const apartmentSelect = $('#apartment');
const guestsSelect = $('#guests');
const calendar = $('#calendar');
const calendarDays = $('#calendar-days');
const status = $('#search-status');
const results = $('#results');
const overlay = $('#booking-overlay');

function dateAt(year, month, day) {
  return new Date(year, month, day, 12);
}

function dayCount(start, end) {
  return Math.round((end - start) / 86400000);
}

function formatDate(date) {
  return new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

function formatMoney(value) {
  return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(value);
}

function setStatus(message, error = false) {
  status.textContent = message;
  status.classList.toggle('error', error);
}

function unavailable(date, apartment) {
  const day = date.getDate();
  const month = date.getMonth() + 1;
  return (day + month * 2 + apartment.seed * 3) % 11 === 0 || (day + apartment.seed * 4) % 17 === 0;
}

function availableOn(date) {
  const chosen = apartmentSelect.value;
  const list = chosen === 'all' ? Object.values(apartments) : [apartments[chosen]];
  return list.some((apartment) => !unavailable(date, apartment));
}

function availableForStay(apartment, start, end) {
  for (let date = new Date(start); date < end; date.setDate(date.getDate() + 1)) {
    if (unavailable(date, apartment)) return false;
  }
  return true;
}

function updateDateLabels() {
  $('#arrival-label').textContent = arrival ? formatDate(arrival) : 'Elegí una fecha';
  $('#departure-label').textContent = departure ? formatDate(departure) : 'Elegí una fecha';
}

function renderCalendar() {
  $('#calendar-month').textContent = new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric' }).format(shownMonth);
  $('#previous-month').disabled = shownMonth.getFullYear() === today.getFullYear() && shownMonth.getMonth() === today.getMonth();
  $('#next-month').disabled = shownMonth >= finalMonth;
  calendarDays.replaceChildren();
  const offset = (shownMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(shownMonth.getFullYear(), shownMonth.getMonth() + 1, 0).getDate();
  for (let empty = 0; empty < offset; empty += 1) {
    calendarDays.append(document.createElement('span'));
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = dateAt(shownMonth.getFullYear(), shownMonth.getMonth(), day);
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = String(day);
    button.setAttribute('aria-label', new Intl.DateTimeFormat('es-AR', { dateStyle: 'full' }).format(date));
    const isUnavailable = !availableOn(date);
    button.disabled = date < today || isUnavailable;
    if (isUnavailable && date >= today) button.classList.add('unavailable');
    if ((arrival && date.getTime() === arrival.getTime()) || (departure && date.getTime() === departure.getTime())) {
      button.classList.add('selected');
      button.setAttribute('aria-pressed', 'true');
    } else if (arrival && departure && date > arrival && date < departure) {
      button.classList.add('in-range');
    }
    if (!button.disabled) button.addEventListener('click', () => selectDate(date));
    calendarDays.append(button);
  }
}

function selectDate(date) {
  if (!arrival || departure || date <= arrival) {
    arrival = date;
    departure = null;
    setStatus('Ahora elegí una fecha de salida posterior a la llegada.');
  } else {
    departure = date;
    setStatus(`${dayCount(arrival, departure)} noches seleccionadas. Buscá opciones para continuar.`);
  }
  results.hidden = true;
  updateDateLabels();
  renderCalendar();
}

function openCalendar() {
  calendar.hidden = false;
  shownMonth = arrival ? dateAt(arrival.getFullYear(), arrival.getMonth(), 1) : dateAt(today.getFullYear(), today.getMonth(), 1);
  renderCalendar();
  $('#close-calendar').focus();
}

function closeCalendar() {
  calendar.hidden = true;
}

function showResults(event) {
  event.preventDefault();
  closeCalendar();
  if (!arrival || !departure) {
    setStatus('Elegí una fecha de llegada y otra de salida para continuar.', true);
    openCalendar();
    return;
  }
  const guests = Number(guestsSelect.value);
  const chosen = apartmentSelect.value;
  const matches = Object.entries(apartments).filter(([key, apartment]) =>
    (chosen === 'all' || chosen === key) && guests <= apartment.guests && availableForStay(apartment, arrival, departure)
  );
  const nights = dayCount(arrival, departure);
  results.hidden = false;
  results.innerHTML = '';
  const title = document.createElement('h3');
  title.textContent = matches.length ? 'Espacios para tu búsqueda' : 'No hay opciones en esta simulación';
  const subtitle = document.createElement('p');
  subtitle.textContent = `${formatDate(arrival)} al ${formatDate(departure)} · ${nights} ${nights === 1 ? 'noche' : 'noches'} · ${guests} ${guests === 1 ? 'huésped' : 'huéspedes'} · Datos ficticios`;
  results.append(title, subtitle);
  if (!matches.length) {
    const empty = document.createElement('div');
    empty.className = 'no-results';
    empty.textContent = 'Probá otro departamento o cambiá las fechas para explorar más opciones de ejemplo.';
    results.append(empty);
  } else {
    const list = document.createElement('div');
    list.className = 'result-list';
    matches.forEach(([key, apartment]) => {
      const card = document.createElement('article');
      card.className = 'result-card';
      card.innerHTML = `<img src="${apartment.image}" alt="" loading="lazy"><div><h4>${apartment.name}</h4><p>${apartment.area} · Hasta ${apartment.guests} huéspedes · Disponibilidad ficticia</p></div><div class="result-end"><strong>${formatMoney(apartment.nightly * nights)}<small>Total ilustrativo</small></strong><button type="button" class="button button-dark" data-book="${key}">Continuar <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></button></div>`;
      list.append(card);
    });
    results.append(list);
  }
  setStatus(matches.length ? 'Estos resultados son de demostración y no representan disponibilidad real.' : 'No hay coincidencias para estos parámetros ficticios.');
  results.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function setStep(number) {
  for (let step = 1; step <= 3; step += 1) {
    $(`#modal-step-${step}`).hidden = step !== number;
    $(`#progress-${step}`).classList.toggle('active', step === number);
  }
}

function openModal(key) {
  selectedApartment = apartments[key];
  if (!selectedApartment || !arrival || !departure) return;
  focusBeforeModal = document.activeElement;
  const nights = dayCount(arrival, departure);
  const rows = [
    ['Departamento', selectedApartment.name],
    ['Llegada', formatDate(arrival)],
    ['Salida', formatDate(departure)],
    ['Huéspedes', guestsSelect.selectedOptions[0].textContent],
    [`${nights} ${nights === 1 ? 'noche' : 'noches'} de ejemplo`, `${formatMoney(selectedApartment.nightly)} por noche`]
  ];
  const summary = $('#booking-summary');
  summary.replaceChildren();
  rows.forEach(([label, value]) => {
    const row = document.createElement('div');
    row.className = 'summary-row';
    const left = document.createElement('span');
    const right = document.createElement('strong');
    left.textContent = label;
    right.textContent = value;
    row.append(left, right);
    summary.append(row);
  });
  const total = document.createElement('div');
  total.className = 'summary-row total';
  const left = document.createElement('span');
  const right = document.createElement('strong');
  left.textContent = 'Total ilustrativo';
  right.textContent = formatMoney(selectedApartment.nightly * nights);
  total.append(left, right);
  summary.append(total);
  setStep(1);
  overlay.hidden = false;
  document.body.style.overflow = 'hidden';
  $('#close-modal').focus();
}

function closeModal() {
  overlay.hidden = true;
  document.body.style.overflow = '';
  if (focusBeforeModal) focusBeforeModal.focus();
}

$('#arrival-button').addEventListener('click', openCalendar);
$('#departure-button').addEventListener('click', openCalendar);
calendar.addEventListener('click', (event) => event.stopPropagation());
$('#close-calendar').addEventListener('click', closeCalendar);
$('#done-calendar').addEventListener('click', closeCalendar);
$('#previous-month').addEventListener('click', () => {
  shownMonth = dateAt(shownMonth.getFullYear(), shownMonth.getMonth() - 1, 1);
  renderCalendar();
});
$('#next-month').addEventListener('click', () => {
  shownMonth = dateAt(shownMonth.getFullYear(), shownMonth.getMonth() + 1, 1);
  renderCalendar();
});
apartmentSelect.addEventListener('change', () => {
  arrival = null;
  departure = null;
  results.hidden = true;
  updateDateLabels();
  renderCalendar();
  setStatus('Seleccioná nuevas fechas para este departamento de ejemplo.');
});
guestsSelect.addEventListener('change', () => { results.hidden = true; });
$('#search-form').addEventListener('submit', showResults);
results.addEventListener('click', (event) => {
  const button = event.target.closest('[data-book]');
  if (button) openModal(button.dataset.book);
});
document.querySelectorAll('.choose-space').forEach((button) => {
  button.addEventListener('click', () => {
    apartmentSelect.value = button.dataset.apartment;
    apartmentSelect.dispatchEvent(new Event('change'));
    $('#buscar').scrollIntoView({ behavior: 'smooth' });
    openCalendar();
  });
});
$('#close-modal').addEventListener('click', closeModal);
$('#finish-button').addEventListener('click', closeModal);
$('#continue-button').addEventListener('click', () => { setStep(2); $('#demo-name').focus(); });
$('#back-button').addEventListener('click', () => setStep(1));
$('#demo-form').addEventListener('submit', (event) => { event.preventDefault(); setStep(3); });
overlay.addEventListener('click', (event) => { if (event.target === overlay) closeModal(); });
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (!overlay.hidden) closeModal();
    else if (!calendar.hidden) closeCalendar();
  }
});
document.addEventListener('click', (event) => {
  if (!calendar.hidden && !calendar.contains(event.target) && !event.target.closest('.date-control') && !event.target.closest('.choose-space')) closeCalendar();
});

renderCalendar();
