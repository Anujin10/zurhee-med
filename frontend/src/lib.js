export const bmi = (h, w) => (h > 0 ? w / ((h / 100) ** 2) : 0);

export function contextFromInput(i) {
  if (!i) return "";
  return `Нас ${i.age}, БЖИ ${bmi(i.height, i.weight).toFixed(1)}, даралт ${i.ap_hi != null ? `${i.ap_hi}/${i.ap_lo}` : "мэдэгдэхгүй"}, ` +
    `холестерин ангилал ${i.cholesterol}/3, глюкоз ангилал ${i.gluc}/3, тамхи ${i.smoke ? "тийм" : "үгүй"}, ` +
    `архи ${i.alco ? "тийм" : "үгүй"}, хөдөлгөөн ${i.active ? "идэвхтэй" : "бага"}`;
}

export const store = {
  get(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } },
  del(k) { try { sessionStorage.removeItem(k); } catch { /* ignore */ } },
};

// Жижиг **bold** тэмдэглэгээг хариултад дэмжинэ (аюулгүй: HTML оруулахгүй)
export function renderInline(text) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((p, i) =>
    p.startsWith("**") && p.endsWith("**") ? { b: true, t: p.slice(2, -2), k: i } : { b: false, t: p, k: i });
}
