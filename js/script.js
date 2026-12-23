const $ = (selector) => document.querySelector(selector);
const today = new Date();
today.setHours(12, 0, 0, 0);

const finalMonth = new Date(today.getFullYear(), today.getMonth() + 12, 1, 12);
let shownMonth = new Date(today.getFullYear(), today.getMonth(), 1, 12);
let arrival = null;
let departure = null;

const apartmentSelect = $('#apartment');
const guestsSelect = $('#guests');
const calendar = $('#calendar');
const calendarDays = $('#calendar-days');
const status = $('#search-status');
const results = $('#results');

function dateAt(year, month, day) {
  return new Date(year, month, day, 12);
}

function formatDate(date) {
  return new Intl.DateTimeFormat('es-AR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(date);
}

function setStatus(message, error = false) {
  status.textContent = message;
  status.classList.toggle('error', error);
}

function updateDateLabels() {
  $('#arrival-label').textContent = arrival ? formatDate(arrival) : 'Elegí una fecha';
  $('#departure-label').textContent = departure ? formatDate(departure) : 'Elegí una fecha';
}

function renderCalendar() {
  $('#calendar-month').textContent = new Intl.DateTimeFormat('es-AR', {
    month: 'long',
    year: 'numeric'
  }).format(shownMonth);

  $('#previous-month').disabled =
    shownMonth.getFullYear() === today.getFullYear() &&
    shownMonth.getMonth() === today.getMonth();
  $('#next-month').disabled = shownMonth >= finalMonth;
  calendarDays.replaceChildren();

  const offset = (shownMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(
    shownMonth.getFullYear(),
    shownMonth.getMonth() + 1,
    0
  ).getDate();

  for (let empty = 0; empty < offset; empty += 1) {
    calendarDays.append(document.createElement('span'));
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = dateAt(shownMonth.getFullYear(), shownMonth.getMonth(), day);
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = String(day);
    button.setAttribute('aria-label', new Intl.DateTimeFormat('es-AR', {
      dateStyle: 'full'
    }).format(date));
    button.disabled = date < today;

    if ((arrival && date.getTime() === arrival.getTime()) ||
        (departure && date.getTime() === departure.getTime())) {
      button.classList.add('selected');
      button.setAttribute('aria-pressed', 'true');
    } else if (arrival && departure && date > arrival && date < departure) {
      button.classList.add('in-range');
    }

    if (!button.disabled) {
      button.addEventListener('click', () => selectDate(date));
    }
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
    setStatus('Fechas seleccionadas. Ya podés buscar opciones.');
  }

  results.hidden = true;
  updateDateLabels();
  renderCalendar();
}

function openCalendar() {
  calendar.hidden = false;
  shownMonth = arrival
    ? dateAt(arrival.getFullYear(), arrival.getMonth(), 1)
    : dateAt(today.getFullYear(), today.getMonth(), 1);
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

  const nights = Math.round((departure - arrival) / 86400000);
  const guests = Number(guestsSelect.value);
  const chosenApartment = apartmentSelect.selectedOptions[0].textContent;

  results.replaceChildren();
  const title = document.createElement('h3');
  title.textContent = 'No hay disponibilidad para estas fechas';
  const details = document.createElement('p');
  details.textContent = `${chosenApartment} · ${formatDate(arrival)} al ${formatDate(departure)} · ${nights} ${nights === 1 ? 'noche' : 'noches'} · ${guests} ${guests === 1 ? 'huésped' : 'huéspedes'}`;
  const message = document.createElement('div');
  message.className = 'no-results';
  message.textContent = 'No hay lugar en ninguno de los departamentos para las fechas seleccionadas. Probá con otras fechas.';
  results.append(title, details, message);
  results.hidden = false;
  setStatus('No hay disponibilidad para las fechas seleccionadas.');
  results.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
  results.hidden = true;
  setStatus(arrival && departure
    ? 'Buscá opciones para consultar las fechas seleccionadas.'
    : 'Elegí llegada y salida en el calendario.');
});
guestsSelect.addEventListener('change', () => {
  results.hidden = true;
});
$('#search-form').addEventListener('submit', showResults);

document.querySelectorAll('.choose-space').forEach((button) => {
  button.addEventListener('click', () => {
    apartmentSelect.value = button.dataset.apartment;
    apartmentSelect.dispatchEvent(new Event('change'));
    $('#buscar').scrollIntoView({ behavior: 'smooth' });
    openCalendar();
  });
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !calendar.hidden) closeCalendar();
});
document.addEventListener('click', (event) => {
  if (!calendar.hidden &&
      !calendar.contains(event.target) &&
      !event.target.closest('.date-control') &&
      !event.target.closest('.choose-space')) {
    closeCalendar();
  }
});

renderCalendar();
