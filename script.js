// ==========================================================
// CareWell Hospital - script.js
// Doctors, services and appointments are handled here.
// Appointments are saved in the browser with localStorage.
// ==========================================================

const STORAGE_KEY = "carewell-appointments";
const BOOKING_WINDOW_DAYS = 60; // how far ahead patients can book

// ----- Data -----
const SERVICES = [
  { icon: "🫀", name: "Cardiology",        text: "Heart checks, ECG and long-term heart care." },
  { icon: "🧠", name: "Neurology",         text: "Diagnosis and treatment for brain and nerve conditions." },
  { icon: "🦴", name: "Orthopedics",       text: "Bone, joint and sports injury treatment." },
  { icon: "👶", name: "Pediatrics",        text: "Gentle healthcare for babies, children and teens." },
  { icon: "🧴", name: "Dermatology",       text: "Skin, hair and nail care for all ages." },
  { icon: "🔬", name: "Laboratory Tests",  text: "Fast, accurate blood tests and health screenings." },
  { icon: "🩻", name: "Radiology",         text: "X-ray, ultrasound and CT scan imaging." },
  { icon: "🚑", name: "Emergency Care",    text: "Round-the-clock emergency and ambulance service." },
];

// days: 0 = Sunday ... 6 = Saturday
const DOCTORS = [
  { id: 1, name: "Dr. Anita Sharma",  specialty: "Cardiology",  experience: 18, fee: 60, rating: 4.9, days: [1, 2, 3, 4, 5], color: "#d9534f" },
  { id: 2, name: "Dr. Rahul Mehta",   specialty: "Neurology",   experience: 14, fee: 70, rating: 4.8, days: [1, 3, 5],       color: "#6f5bd6" },
  { id: 3, name: "Dr. Priya Nair",    specialty: "Pediatrics",  experience: 11, fee: 40, rating: 4.9, days: [1, 2, 3, 4, 5, 6], color: "#e08a2e" },
  { id: 4, name: "Dr. Vikram Singh",  specialty: "Orthopedics", experience: 16, fee: 65, rating: 4.7, days: [2, 4, 6],       color: "#2a7fba" },
  { id: 5, name: "Dr. Sara Khan",     specialty: "Dermatology", experience: 9,  fee: 45, rating: 4.8, days: [1, 2, 4, 5],    color: "#c0478c" },
  { id: 6, name: "Dr. Arjun Patel",   specialty: "Radiology",   experience: 12, fee: 55, rating: 4.6, days: [1, 2, 3, 4, 5], color: "#3a8f6e" },
  { id: 7, name: "Dr. Meera Iyer",    specialty: "Cardiology",  experience: 8,  fee: 50, rating: 4.7, days: [3, 4, 5, 6],    color: "#b5543f" },
  { id: 8, name: "Dr. Daniel Brooks", specialty: "Pediatrics",  experience: 20, fee: 55, rating: 5.0, days: [1, 2, 3],       color: "#4a6fa5" },
];

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const FULL_DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// Clinic time slots (24h). Afternoon slots are not offered on Saturdays.
const MORNING = ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "12:00", "12:30"];
const AFTERNOON = ["14:00", "14:30", "15:00", "15:30", "16:00", "16:30"];

// ----- Page elements -----
const $ = (id) => document.getElementById(id);
const servicesGrid = $("services-grid");
const doctorsGrid = $("doctors-grid");
const noDoctors = $("no-doctors");
const doctorSearch = $("doctor-search");
const specialtyFilter = $("specialty-filter");

const form = $("booking-form");
const doctorSelect = $("doctor-select");
const dateInput = $("date-input");
const slotsBox = $("slots");
const availabilityNote = $("availability-note");
const modal = $("modal");
const toast = $("toast");

$("year").textContent = new Date().getFullYear();

let appointments = [];
let toastTimer = null;

// ----- Helpers -----
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// Local date as "YYYY-MM-DD" (avoids time zone surprises from toISOString)
function toDateString(date) {
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${m}-${d}`;
}

function parseDate(str) {
  const [y, m, d] = str.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function formatDate(str) {
  return parseDate(str).toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
}

function formatTime(time24) {
  const [h, m] = time24.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${suffix}`;
}

const getDoctor = (id) => DOCTORS.find((d) => d.id === Number(id));
const initials = (name) => name.replace("Dr. ", "").split(" ").map((w) => w[0]).join("");

function showToast(message) {
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (toast.hidden = true), 2500);
}

function loadAppointments() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    appointments = Array.isArray(saved) ? saved : [];
  } catch (e) { appointments = []; }
}

function saveAppointments() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(appointments)); } catch (e) { /* ignore */ }
}

// ----- Services -----
function renderServices() {
  servicesGrid.innerHTML = SERVICES.map((s) => `
    <article class="service">
      <div class="service-icon" aria-hidden="true">${s.icon}</div>
      <h3>${s.name}</h3>
      <p>${s.text}</p>
    </article>`).join("");
}

// ----- Doctors -----
function fillSpecialties() {
  const list = ["All", ...new Set(DOCTORS.map((d) => d.specialty))];
  specialtyFilter.innerHTML = list
    .map((s) => `<option value="${s}">${s === "All" ? "All specialties" : s}</option>`).join("");
}

function renderDoctors() {
  const text = doctorSearch.value.trim().toLowerCase();
  const specialty = specialtyFilter.value;

  const list = DOCTORS.filter((d) =>
    (specialty === "All" || d.specialty === specialty) &&
    (d.name.toLowerCase().includes(text) || d.specialty.toLowerCase().includes(text))
  );

  doctorsGrid.innerHTML = list.map((d) => `
    <article class="doctor">
      <div class="avatar" style="background:${d.color}" aria-hidden="true">${initials(d.name)}</div>
      <h3>${d.name}</h3>
      <span class="specialty">${d.specialty}</span>
      <span class="meta">${d.experience} years experience · ⭐ ${d.rating.toFixed(1)}</span>
      <span class="meta">Consultation: $${d.fee}</span>
      <div class="days" aria-label="Available days">
        ${d.days.map((n) => `<span class="day-chip">${DAY_NAMES[n]}</span>`).join("")}
      </div>
      <button type="button" class="btn btn-primary btn-small" data-book="${d.id}"
              aria-label="Book an appointment with ${d.name}">Book Appointment</button>
    </article>`).join("");

  noDoctors.hidden = list.length > 0;
}

function fillDoctorSelect() {
  doctorSelect.innerHTML = `<option value="">Select a doctor</option>` +
    DOCTORS.map((d) => `<option value="${d.id}">${d.name} – ${d.specialty}</option>`).join("");
}

// ----- Time slots -----
function isBooked(doctorId, date, time) {
  return appointments.some((a) => a.doctorId === Number(doctorId) && a.date === date && a.time === time);
}

function isPastTime(date, time) {
  const now = new Date();
  if (date !== toDateString(now)) return false;
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m <= now.getHours() * 60 + now.getMinutes();
}

function renderSlots() {
  const doctorId = doctorSelect.value;
  const date = dateInput.value;
  availabilityNote.textContent = "";
  availabilityNote.className = "availability-note";

  if (!doctorId || !date) {
    slotsBox.innerHTML = `<p class="muted">Select a doctor and date to see available times.</p>`;
    return;
  }

  const doctor = getDoctor(doctorId);
  const day = parseDate(date).getDay();

  if (!doctor.days.includes(day)) {
    const working = doctor.days.map((n) => DAY_NAMES[n]).join(", ");
    availabilityNote.textContent = `${doctor.name} is not available on ${FULL_DAY_NAMES[day]}s. Available days: ${working}.`;
    availabilityNote.classList.add("warn");
    slotsBox.innerHTML = `<p class="muted">No times available for this date.</p>`;
    return;
  }

  const times = day === 6 ? MORNING : [...MORNING, ...AFTERNOON];
  const free = times.filter((t) => !isBooked(doctorId, date, t) && !isPastTime(date, t));

  availabilityNote.textContent = free.length
    ? `${free.length} time${free.length === 1 ? "" : "s"} available with ${doctor.name} on ${formatDate(date)}.`
    : `Sorry, ${doctor.name} is fully booked on this date. Please choose another day.`;
  if (!free.length) availabilityNote.classList.add("warn");

  slotsBox.innerHTML = times.map((t) => {
    const unavailable = isBooked(doctorId, date, t) || isPastTime(date, t);
    return `
      <label class="slot">
        <input type="radio" name="time" value="${t}" ${unavailable ? "disabled" : ""} />
        <span>${formatTime(t)}</span>
      </label>`;
  }).join("");
}

// ----- Validation -----
function setError(fieldId, message) {
  const input = $(fieldId);
  const errorEl = $("err-" + fieldId.replace("-input", "").replace("-select", ""));
  if (errorEl) errorEl.textContent = message;
  if (input && input.closest(".field")) input.closest(".field").classList.toggle("invalid", Boolean(message));
}

function validateForm() {
  let valid = true;
  const check = (ok, fieldId, message) => {
    setError(fieldId, ok ? "" : message);
    if (!ok) valid = false;
  };

  const doctorId = doctorSelect.value;
  const date = dateInput.value;
  const doctor = doctorId ? getDoctor(doctorId) : null;

  check(Boolean(doctor), "doctor-select", "Please choose a doctor.");

  // Date rules
  let dateMessage = "";
  if (!date) dateMessage = "Please choose a date.";
  else {
    const today = parseDate(toDateString(new Date()));
    const chosen = parseDate(date);
    const last = new Date(today); last.setDate(last.getDate() + BOOKING_WINDOW_DAYS);
    if (chosen < today) dateMessage = "You can't book a date in the past.";
    else if (chosen > last) dateMessage = `Bookings open up to ${BOOKING_WINDOW_DAYS} days ahead.`;
    else if (doctor && !doctor.days.includes(chosen.getDay())) dateMessage = "This doctor isn't available on that day.";
  }
  check(!dateMessage, "date-input", dateMessage);

  const time = form.querySelector('input[name="time"]:checked');
  $("err-time").textContent = time ? "" : "Please select a time slot.";
  if (!time) valid = false;

  const name = $("name-input").value.trim();
  check(name.length >= 2 && /^[\p{L}][\p{L} .'-]*$/u.test(name), "name-input", "Enter your full name (letters only).");

  const phoneDigits = $("phone-input").value.replace(/[\s()+-]/g, "");
  check(/^\d{7,15}$/.test(phoneDigits), "phone-input", "Enter a valid phone number (7–15 digits).");

  check(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test($("email-input").value.trim()), "email-input", "Enter a valid email address.");

  const age = $("age-input").value;
  check(age !== "" && Number.isInteger(Number(age)) && Number(age) >= 0 && Number(age) <= 120, "age-input", "Enter an age between 0 and 120.");

  return valid;
}

// ----- Booking -----
function makeReference() {
  return "CW-" + Date.now().toString(36).toUpperCase().slice(-6);
}

function handleBooking(event) {
  event.preventDefault();

  if (!validateForm()) {
    const firstError = form.querySelector(".field.invalid, .error:not(:empty)");
    if (firstError) firstError.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }

  const doctorId = Number(doctorSelect.value);
  const date = dateInput.value;
  const time = form.querySelector('input[name="time"]:checked').value;

  // Double-check the slot is still free
  if (isBooked(doctorId, date, time)) {
    showToast("Sorry, that time was just taken. Please pick another.");
    renderSlots();
    return;
  }

  const appointment = {
    ref: makeReference(),
    doctorId, date, time,
    name: $("name-input").value.trim(),
    phone: $("phone-input").value.trim(),
    email: $("email-input").value.trim(),
    age: Number($("age-input").value),
    reason: $("reason-input").value.trim(),
  };

  appointments.push(appointment);
  saveAppointments();

  const doctor = getDoctor(doctorId);
  $("modal-details").innerHTML = `
    <div><dt>Reference</dt><dd>${appointment.ref}</dd></div>
    <div><dt>Patient</dt><dd>${escapeHtml(appointment.name)}</dd></div>
    <div><dt>Doctor</dt><dd>${doctor.name}</dd></div>
    <div><dt>Date</dt><dd>${formatDate(date)}</dd></div>
    <div><dt>Time</dt><dd>${formatTime(time)}</dd></div>
    <div><dt>Fee</dt><dd>$${doctor.fee}</dd></div>`;
  modal.hidden = false;
  document.body.classList.add("no-scroll");
  $("modal-close").focus();

  form.reset();
  document.querySelectorAll(".field.invalid").forEach((f) => f.classList.remove("invalid"));
  renderSlots();
  renderAppointments();
}

// ----- My appointments -----
function renderAppointments() {
  const now = new Date();
  const list = [...appointments].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const isPast = (a) => new Date(`${a.date}T${a.time}:00`) < now;
  const upcoming = list.filter((a) => !isPast(a)).length;

  const badge = $("appt-badge");
  badge.textContent = upcoming;
  badge.hidden = upcoming === 0;

  const container = $("appointments-list");
  if (!list.length) {
    container.innerHTML = `<div class="empty-appts"><p><strong>No appointments yet.</strong></p><p>Book your first visit above and it will appear here.</p></div>`;
    return;
  }

  container.innerHTML = list.map((a) => {
    const doctor = getDoctor(a.doctorId);
    const past = isPast(a);
    return `
      <article class="appt ${past ? "past" : ""}">
        <div class="appt-top">
          <div>
            <h3>${doctor.name}</h3>
            <span class="ref">${doctor.specialty} · Ref ${a.ref}</span>
          </div>
          <span class="tag">${past ? "Completed" : "Upcoming"}</span>
        </div>
        <p class="appt-when">📅 ${formatDate(a.date)} at ${formatTime(a.time)}</p>
        <p>Patient: ${escapeHtml(a.name)} (age ${a.age})</p>
        ${a.reason ? `<p>Reason: ${escapeHtml(a.reason)}</p>` : ""}
        <div class="appt-actions">
          <button type="button" class="btn-danger-link" data-cancel="${a.ref}"
                  aria-label="${past ? "Delete" : "Cancel"} appointment ${a.ref}">${past ? "Delete record" : "Cancel appointment"}</button>
        </div>
      </article>`;
  }).join("");
}

function cancelAppointment(ref) {
  if (!window.confirm("Cancel this appointment?")) return;
  appointments = appointments.filter((a) => a.ref !== ref);
  saveAppointments();
  renderAppointments();
  renderSlots(); // the time becomes available again
  showToast("Appointment cancelled");
}

// ----- Events -----
doctorSearch.addEventListener("input", renderDoctors);
specialtyFilter.addEventListener("change", renderDoctors);

doctorsGrid.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-book]");
  if (!btn) return;
  doctorSelect.value = btn.dataset.book;
  renderSlots();
  $("book").scrollIntoView({ behavior: "smooth" });
  setTimeout(() => dateInput.focus({ preventScroll: true }), 400);
});

doctorSelect.addEventListener("change", renderSlots);
dateInput.addEventListener("change", renderSlots);
form.addEventListener("submit", handleBooking);
slotsBox.addEventListener("change", () => ($("err-time").textContent = ""));

// Clear a field's error message as soon as the user edits it
form.addEventListener("input", (e) => {
  const field = e.target.closest(".field");
  if (!field) return;
  field.classList.remove("invalid");
  const msg = field.querySelector(".error");
  if (msg) msg.textContent = "";
});

$("appointments-list").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-cancel]");
  if (btn) cancelAppointment(btn.dataset.cancel);
});

function closeModal() {
  modal.hidden = true;
  document.body.classList.remove("no-scroll");
}
$("modal-close").addEventListener("click", () => {
  closeModal();
  $("appointments").scrollIntoView({ behavior: "smooth" });
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !modal.hidden) closeModal(); });

// Mobile menu
const menuBtn = $("menu-btn");
const nav = $("nav");
menuBtn.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  menuBtn.setAttribute("aria-expanded", open);
});
nav.addEventListener("click", (e) => {
  if (e.target.closest("a")) { nav.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); }
});

// ----- Start -----
const today = new Date();
const lastDay = new Date(today); lastDay.setDate(lastDay.getDate() + BOOKING_WINDOW_DAYS);
dateInput.min = toDateString(today);
dateInput.max = toDateString(lastDay);

loadAppointments();
renderServices();
fillSpecialties();
renderDoctors();
fillDoctorSelect();
renderSlots();
renderAppointments();
