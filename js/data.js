/* Alle gegevens van Fasai op één plek. Prijzen en uren komen van de huidige website van Fasai (december 2026). */
window.FASAI = {
  name: "Fasai Thai Massage",
  address: "Ottergemsesteenweg 273",
  city: "9000 Gent",
  phone: "0493 81 31 59",
  phoneIntl: "+32 493 81 31 59",
  phoneHref: "tel:+32493813159",
  whatsapp: "32493813159",
  email: "fasaigent@gmail.com",
  maps: "https://www.google.com/maps/search/?api=1&query=Fasai+Thai+Massage+Ottergemsesteenweg+273+9000+Gent",
  appleMaps: "https://maps.apple.com/?q=Fasai+Thai+Massage&address=Ottergemsesteenweg+273,9000+Gent",
  osm: "https://www.openstreetmap.org/search?query=Ottergemsesteenweg%20273%2C%209000%20Gent",

  /* demo: true toont het bericht in een venster in plaats van het naar Fasai te sturen */
  demo: true,

  /* 0 = zondag ... 6 = zaterdag */
  hours: { 0: null, 1: ["10:00", "22:00"], 2: ["10:00", "22:00"], 3: ["10:00", "22:00"], 4: ["10:00", "22:00"], 5: ["10:00", "22:00"], 6: ["10:00", "22:00"] },
  /* uitzonderingen, bv. "2026-12-25": null of ["10:00","18:00"] */
  special: {},

  /* p = duur in minuten : prijs in euro. short = regel in de prijslijst, desc = uitleg in de keuzehulp */
  massages: [
    { id: "relax", name: "Relaxmassage", p: { 60: 70 }, short: "Rustig, het hele lichaam", desc: "Een rustige massage van het hele lichaam, om te ontspannen.", why: ["rust"] },
    { id: "olie", name: "Thai-Oil-Aroma", p: { 60: 70 }, short: "Warme olie, diep in de spieren", desc: "Warme olie over rug en ledematen. De knedingen werken diep door in je spieren.", why: ["rust", "pijn"] },
    { id: "kruiden", name: "Thai-Kruiden", p: { 60: 70 }, short: "Met warme kruidenstempels", desc: "Thaise massage met warme kruidenstempels.", why: ["pijn", "anders"] },
    { id: "hotstone", name: "Thai-Hotstone", p: { 60: 85, 90: 130 }, short: "Met warme stenen", desc: "Massage met warme stenen. Ook als lange sessie van anderhalf uur.", why: ["rust", "anders", "pijn"] },
    { id: "yoga", name: "Thai-Yoga", p: { 60: 70 }, short: "Drukpunten en rekken", desc: "Traditionele Thaise massage met drukpunten en rekken.", why: ["sport", "pijn"] },
    { id: "sport", name: "Thai-Sport", p: { 60: 80 }, short: "Stevig, voor stijve spieren", desc: "Stevige massage voor wie veel sport of stijve spieren heeft.", why: ["sport", "pijn"] },
    { id: "kort", name: "Gezicht, hoofd, schouders en voeten", p: { 45: 55 }, short: "Een korte behandeling", desc: "Een korte behandeling van gezicht, hoofd, schouders en voeten.", why: ["rust", "kort"] },
    { id: "vierhanden", name: "4 handen", p: { 60: 140 }, short: "Twee masseuses tegelijk", desc: "Twee masseuses masseren je tegelijk.", why: ["anders"] },
    { id: "duo", name: "Duo", p: { 60: 140 }, short: "Voor twee personen, naast elkaar", desc: "Voor twee personen, naast elkaar in dezelfde kamer.", why: ["samen"] },
    { id: "vrij", name: "Korter of langer", p: { 45: 55, 90: 110 }, short: "Zeg zelf welke massage je wil", desc: "Een massage van 45 minuten of anderhalf uur. Zeg bij je afspraak welke massage je wil.", why: ["kort", "lang"] }
  ],

  gallery: [
    { src: "img/bedden.jpg", alt: "De behandelkamer met twee bedden en groene gordijnen" },
    { src: "img/gordijnen.jpg", alt: "Twee bedden met handdoeken gevouwen als lotus" },
    { src: "img/kamer.jpg", alt: "Een bed, warme lampen en een plant" },
    { src: "img/ingang.jpg", alt: "De ingang met planten en een beschilderde deur" },
    { src: "img/gevel.jpg", alt: "De gevel van Fasai met de groene lotus op de deur" }
  ]
};
