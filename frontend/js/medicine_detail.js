const params = new URLSearchParams(window.location.search);
const medicineId = Number(params.get("id"));
const medicine = medicineData.find((item) => item.id === medicineId);
const container = document.getElementById("medicineDetails");
if (!medicine) {
  container.innerHTML = '<div class="empty-state"><h1>Product not found</h1><a class="details-btn" href="medicines.html">Return to the catalogue</a></div>';
} else {
  const fields = {
    Brand: medicine.brand,
    Manufacturer: medicine.manufacturer || "Not published in the checked source",
    Marketer: medicine.marketer,
    "Composition / specification": medicine.composition,
    Strength: medicine.strength,
    "Pack size": medicine.packSize,
    "Prescription requirement": prescriptionLabel(medicine),
    "Price basis": medicine.priceType,
    "Source checked": medicine.priceChecked
  };
  const fieldHTML = Object.entries(fields).filter(([, value]) => value)
    .map(([label, value]) => `<div><dt>${escapeHTML(label)}</dt><dd>${escapeHTML(value)}</dd></div>`).join("");
  const credit = medicine.imageCredit;
  container.innerHTML = `
    <article class="detail-card">
      <div class="product-visual">
        ${productImage(medicine, "detail-product-photo")}
        ${credit ? `<p class="image-credit">Photograph: ${escapeHTML(credit.artist)} · <a href="${credit.source}" target="_blank" rel="noopener noreferrer">Original</a> · <a href="${credit.licenseUrl}" target="_blank" rel="noopener noreferrer">${credit.license}</a>. ${escapeHTML(credit.changes)}</p>` : ""}
      </div>
      <div class="product-info">
        <span class="product-category">${escapeHTML(medicine.category)}</span>
        <h1>${escapeHTML(medicine.name)}</h1>
        <p class="product-price">${money(medicine.price)}</p>
        <p>${escapeHTML(medicine.description)}</p>
        <dl class="product-specifications">${fieldHTML}</dl>
        <p class="catalogue-notice">${escapeHTML(medicine.verificationNote)}</p>
        <p><a class="source-link" href="${medicine.source}" target="_blank" rel="noopener noreferrer">View product information source</a></p>
        <div class="detail-actions">
          ${medicine.prescriptionRequired ? '<p class="prescription-notice">Pharmacist review is required. Clinical prescription verification and medicine supply are unavailable.</p><a class="details-btn" href="prescription.html">Prescription records</a>' : ""}
          <button id="detailAddButton" class="add-btn" type="button" ${Number.isFinite(medicine.price) ? "" : "disabled"}>Add to cart</button>
        </div>
      </div>
    </article>`;
  document.getElementById("detailAddButton").addEventListener("click", () => addToCart(medicine.id));
}
