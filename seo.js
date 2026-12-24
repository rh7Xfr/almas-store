/* =====================================================
   معلومات المحل لگوگل (JSON-LD): الاسم والعنوان والدوام والرقم من config.js، والإحداثيات من لوحة التحكم.
   ما تطلع للزبون. حتى تتأكد منها: search.google.com/test/rich-results
   ===================================================== */
(function () {
  const C = window.ALMAS_CFG, A = window.ALMAS, [region, city, ...street] = String(C.address || "").split(/\s+-\s+/), hh = n => n >= 24 ? "23:59" : String(n).padStart(2, "0") + ":00";
  const d = { "@context": "https://schema.org", "@type": ["LocalBusiness", "MobilePhoneStore"], "@id": C.site + "/#store", name: C.full, alternateName: C.name, url: C.site + "/", logo: C.site + "/logo.png", image: C.site + "/logo.png", telephone: "+" + A.intl,
    description: "إكسسوارات موبايل، هواتف جديدة ومستعملة، وتصليح موبايلات في قلعة صالح، ميسان.",
    address: { "@type": "PostalAddress", streetAddress: street.join(" - "), addressLocality: String(city || "").replace(/^قضاء\s+/, ""), addressRegion: region, addressCountry: "IQ" },
    openingHoursSpecification: [{ "@type": "OpeningHoursSpecification", dayOfWeek: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], opens: hh(C.open), closes: hh(C.close) }],
    areaServed: { "@type": "Country", name: "العراق" }, ...(C.instagram ? { sameAs: ["https://www.instagram.com/" + C.instagram + "/"] } : {}) };
  const s = document.createElement("script"); s.type = "application/ld+json"; const put = () => { s.textContent = JSON.stringify(d); }; put(); document.head.appendChild(s);
  const geo = () => { const l = window.ALMAS_LOC; if (!l) return; d.geo = { "@type": "GeoCoordinates", latitude: l.lat, longitude: l.lng }; d.hasMap = `https://www.google.com/maps/search/?api=1&query=${l.lat},${l.lng}`; put(); };
  geo(); window.addEventListener("almas:loc", geo);
})();
