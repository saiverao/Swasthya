# Swasthya

Swasthya is a static healthcare website built with plain HTML, CSS, and JavaScript. It provides a searchable medicine and healthcare product catalogue, fictional doctor profiles with appointment booking, shopping cart and checkout flows, order tracking, prescription upload validation, and patient/staff browser dashboards.

## Features

- **Medicine & Healthcare Catalogue**: 141 products across 7 categories (`Pain Relief`, `Vitamins`, `Healthcare Devices`, `First Aid`, `Healthcare Essentials`, `Prescription Medicine`, and `Medicine`), powered by `frontend/js/catalogue.js`.
- **Doctor Directory & Appointments**: 6 fictional doctor profiles with generated portraits (`assets/images/doctors/doctor-001.jpg` to `doctor-006.jpg`), search/mode filters, and browser-local appointment booking.
- **Cart, Checkout, Prescriptions & Tracking**: Client-side cart normalization, order placement, document upload validation (`PNG`, `JPEG`, `PDF`), and order status tracking.
- **Browser-Side Security Hardening**: Content Security Policy meta tags, `no-referrer`, HTML escaping, allowlisted `data-action` click delegation (`frontend/js/safety.js`), PBKDF2 password hashing, and secure-context checks.

## Project Structure

- `index.html`, `style.css`, `app.js` — Home page and core storefront entry point
- `frontend/pages/` — Application screens (`about.html`, `appointment.html`, `cart.html`, `checkout.html`, `contact.html`, `dashboard.html`, `doctor.html`, `faq.html`, `login.html`, `medicine_detail.html`, `medicines.html`, `patient-dashboard.html`, `prescription.html`, `privacy.html`, `register.html`, `terms.html`, `tracking.html`)
- `frontend/css/` — Shared theme (`theme.css`) and page-specific stylesheets
- `frontend/js/` — Client-side logic, product catalogue (`catalogue.js`), and safety utilities (`safety.js`)
- `assets/` — Medicine category illustrations, real packaging photograph (`neorelax-mr-4-100-325mg-10-tablets.jpg`), fictional doctor portraits (`assets/images/doctors/`), and `payment-qr.jpeg`
- `icons/icon-192.png` — Site icon
- `image-sources.txt` & `image-generation-prompts.txt` — Image attribution, verification, and generation documentation
- `detail.txt` & `security-and-mobile.txt` — Architecture, storage, and security/deployment notes

## Hosting & GitHub Pages Compatibility

All links and asset paths use relative URLs and case-exact filenames, with `.nojekyll` included for direct static hosting on GitHub Pages (including subpath deployments such as `/Swasthya/`).

> **Note**: Account, appointment, prescription, and order data are stored only in the user's browser (`localStorage` / `sessionStorage`). Do not enter real patient records, real medical prescriptions, or real credentials. See `security-and-mobile.txt` for production security limitations and recommended HTTP response headers.
