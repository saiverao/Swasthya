// All portraits depict generated fictional people; no professional credentials are asserted.
const doctorAssetRoot = new URL('../../assets/images/doctors/', document.currentScript.src);
function doctorPortrait(id, name, small = false) {
  if (!Number.isInteger(Number(id)) || Number(id) < 1 || Number(id) > 6) return '';
  const src = new URL('doctor-' + String(id).padStart(3, '0') + '.jpg', doctorAssetRoot);
  return '<img class="doctor-portrait' + (small ? ' doctor-portrait-small' : '') + '" src="' + src.href + '" alt="Generated portrait for fictional profile ' + escapeHTML(name || '') + '" width="600" height="600" loading="lazy" decoding="async">';
}
