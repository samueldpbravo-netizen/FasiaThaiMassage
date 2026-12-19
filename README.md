# Fasai Thai Massage, nieuwe website (voorstel)

Demo door Samuel. Staat op `noindex` en toont een demobalk tot Fasai akkoord geeft.

Gewone HTML, CSS en JavaScript. Geen build, geen cookies, geen lettertypes van Google. Open `index.html` of zet de map op een host.

## Wat de site doet

- **Hero**: het logo van Fasai tekent zichzelf. De vijf groene bladen gaan open, daarna lopen de twee oranje lijnen en de oneindigheidslus erin. Rechts de naam, het adres, of Fasai nu open is, en twee knoppen: afspraak vragen of bellen.
- **Logo opnieuw getekend in vector**: het logo bestond enkel als kleine, onscherpe afbeelding. Nu scherp op elk scherm en drukklaar:
  - `img/logo-fasai.svg` (donker op licht) en `img/logo-fasai-licht.svg` (licht op donker), met "FASAI" en "THAI MASSAGE";
  - `img/mark.svg` en `img/mark-licht.svg` (enkel de lotus), `img/favicon.svg`.
- **Prijslijst die je kan aantikken**: elke prijs is een knop. Tik op "€130" bij Thai-Hotstone en het afspraakformulier staat klaar met Thai-Hotstone, 1u30.
- **Welke massage past bij mij?**: twee vragen (waarom en hoe lang) en je krijgt tot drie massages die passen, met prijs. Eén tik zet je keuze in het formulier.
- **Afspraak vragen**: massage, dag, uur, naam, telefoon. Enkel uren die kunnen: op zondag niets, en het laatste uur hangt af van hoe lang de massage duurt (een massage van 1u30 kan ten laatste om 20:30). Het bericht gaat via WhatsApp of mail naar Fasai, met alles erin. Fasai bevestigt zelf.
- **Cadeaubon**: kies een massage of een bedrag, vul in voor wie en van wie, en een korte boodschap. Je ziet de bon meteen veranderen. Het bericht vraagt Fasai wanneer de klant de bon kan komen betalen en ophalen. Er is bewust geen bon om te downloaden, zodat niemand een valse bon kan maken.
- **Het salon**: de foto's van Fasai, met een vergrootvenster.
- **Uren en adres**: tabel met vandaag gemarkeerd, en links naar Google Maps, Apple Kaarten en OpenStreetMap.
- Op de gsm staat onderaan een balk met Bel, Cadeaubon en Afspraak.

## Waarom Fasai dit wil

1. Op de huidige site kan je enkel bellen of mailen. Via de nieuwe site komt elke aanvraag compleet binnen: welke massage, hoe lang, welke dag en welk uur. Minder heen en weer, en geen gemiste oproepen tijdens een massage.
2. Een massage is een typisch cadeau, zeker rond Kerstmis, Moederdag en Valentijn. Nu staat er niets over cadeaubonnen op de site.
3. Nieuwe klanten weten niet welke massage ze moeten nemen. De keuzehulp neemt die twijfel weg.
4. De huidige prijslijst mengt Engels en Nederlands ("Face/head/shoulder/foot", "45 minutes") en de uitleg op de site past niet bij de namen in de prijslijst.

## Nog te bevestigen met Fasai

| Wat | Bron of status |
|---|---|
| Ondernemingsnummer en officiële naam | Niet gevonden. Invullen in `juridische-info.html` |
| Uren: ma tot za 10:00 tot 22:00, zondag gesloten | Huidige website |
| De rij "45 minutes" met €55 en €110 voor 90 min | Onduidelijk op de huidige site. Nu getoond als "Korter of langer". Vragen wat ermee bedoeld is |
| Duo €140: is dat voor twee personen samen? | Aangenomen van wel |
| Uitleg bij Thai-Kruiden (kruidenstempels), Thai-Yoga (rekken), Relax en Sport | Korte zinnen door Samuel, laten nalezen |
| Verkopen ze cadeaubonnen? Hoe lang geldig? | Gevraagd in de module. Wettelijk minstens 1 jaar |
| Mag WhatsApp naar 0493 81 31 59? | Nummer van de huidige site, nagaan of daar WhatsApp op staat |
| Feestdagen en verlof | Niet bekend. In te vullen in `special` in `js/data.js` |
| Foto's: is `kruiden.jpg` van hen of een stockfoto? | Van de huidige site, nagaan |
| De suggesties van de keuzehulp | Voorstel, Fasai kan ze aanpassen in `why` in `js/data.js` |
| Bewaartermijn berichten (1 maand) in `privacy.html` | Voorstel, Fasai beslist |

Alle prijzen, uren en contactgegevens komen van de huidige website van Fasai (december 2026). Niets is verzonnen. Uit de vorige versie in deze repo zijn de 3D-lotus, de Thaise lichtkrant, "Ledeberg" en "Apple Pay" weg. Het adres is 9000 Gent, en Apple Pay stond nergens bevestigd.

## Lanceren

1. In `js/data.js`: `demo: false`. Dan opent WhatsApp of het mailprogramma van de klant echt, met het bericht klaar.
2. In `index.html` en de drie juridische pagina's: de regel met `noindex` weg. In `js/main.js` de demobalk weg.
3. Ondernemingsnummer invullen in `juridische-info.html`.
4. Hosten op Cloudflare Pages of Netlify (gratis), daarna het domein van Fasai omzetten.
5. Testen: een afspraak en een cadeaubon sturen vanaf een gsm en kijken of het bericht aankomt.

## Prijsvoorstel

- **€950 eenmalig**: site, logo in vector, keuzehulp, afspraakmodule, cadeaubonmodule, lancering.
- **€29 per maand**: hosting, prijzen en uren bijwerken, feestdagen en verlof, 1 kleine wijziging per maand.

Lettertypes: Marcellus en Mulish (SIL Open Font License, zie `fonts/`). Marcellus komt het dichtst bij de letter van het logo.
