# 🏥 CareWell Hospital – Appointment Website

CareWell is a user-friendly hospital website where patients can view doctors, check available services and book appointments online. It is built with plain HTML, CSS and JavaScript – no frameworks or libraries.

## Features

- **Services** – 8 hospital services shown as cards
- **Doctors** – profile cards with specialty, experience, rating, fee and available days; search by name and filter by specialty
- **Smart booking form**
  - Pick a doctor and a date (past dates and dates more than 60 days ahead are blocked)
  - Shows only the time slots that are free: already-booked times and past times today are disabled
  - Tells the patient when a doctor doesn't work on the chosen day
  - Prevents double-booking of the same doctor, date and time
  - Full validation with clear messages (name, phone, email, age, doctor, date, time)
- **Confirmation** pop-up with a reference number
- **My Appointments** – upcoming and completed visits, with cancel / delete (the time slot becomes free again)
- Appointments are saved in the browser with `localStorage`
- Fully responsive, with a mobile menu and keyboard-accessible controls

## Technologies

- HTML5
- CSS3 (Grid, Flexbox, CSS variables, media queries)
- JavaScript (DOM, events, form validation, `Date`, `localStorage`)

## Project Structure

```
HospitalWebsite/
├── index.html
├── style.css
├── script.js
└── README.md
```

## Customize

Edit the `DOCTORS`, `SERVICES`, `MORNING` / `AFTERNOON` time lists and `BOOKING_WINDOW_DAYS` at the top of `script.js`. Doctor days use numbers: 0 = Sunday … 6 = Saturday.

## Important Note

This is a front-end demo. Appointments are stored only in the visitor's own browser; there is no server or database, and no real emails or messages are sent.

## Run Locally

1. Download or clone the project.
2. Open `index.html` in any modern browser (or use VS Code Live Server).

## Deploy to GitHub Pages

1. Create a new GitHub repository (e.g. `hospital-appointment`).
2. Upload the four project files to the repository root, or push with Git:
   ```bash
   git init
   git add .
   git commit -m "Add CareWell hospital appointment website"
   git branch -M main
   git remote add origin https://github.com/<your-username>/hospital-appointment.git
   git push -u origin main
   ```
3. Open **Settings → Pages**.
4. Set **Source** to **Deploy from a branch**, choose **main** and **/ (root)**, then **Save**.
5. After a minute or two the site is live at `https://<your-username>.github.io/hospital-appointment/`.
