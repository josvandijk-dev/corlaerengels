# Corlaer Engels – oefensites

Oefensites Engels voor het Corlaer College. Netlify zet alles in deze map automatisch online op corlaerengels.netlify.app.

- `index.html`: hoofdpagina met alle oefeningen, per leerjaar
- `bk1/`, `bk2/`: startpagina per leerjaar
- `tell-the-time/`: bk1, klokkijken in het Engels
- `bk2/past-continuous/`: bk2, past continuous en past simple
- `js/hulp.js`: gedeelde hulp voor alle oefeningen (voorlezen, dyslexie-weergave, onthouden op het apparaat, resultaat kopiëren)

In elke oefening:
- uitleg in kleine stappen met een vraag of opdracht per stap
- drie delen met een cijfer, plus een dyslexiecijfer (spelfouten tellen half)
- foutenronde na elk deel: nieuwe opgaven over de foutsoorten van de leerling (telt niet mee)
- herhaling bij terugkomst: 3 opgaven over wat vorige keer lastig was (onthouden op dit apparaat)
- voortgang: vergelijking met het vorige gemiddelde, en "Kopieer je resultaat"

Nieuwe oefening: een nieuwe map met een `index.html` en `<script src=".../js/hulp.js">`, en een regel erbij in de lijst `OEF` in `index.html`, `bk1/index.html` en `bk2/index.html`.

## Inloggen en resultaten (Firebase-project corlaer-bbad2)
- `js/login.js`: inloggen met Google (alleen @corlaercollege.nl), klas kiezen, pogingen bewaren in Firestore
- `docent/`: docentenpagina, alleen voor de accounts in `DOCENTEN` (login.js) en in `firestore.rules`
- `firestore.rules`: beveiligingsregels; plakken in Firebase → Firestore → Rules → Publish
- Nieuwe docent toevoegen: e-mailadres in `DOCENTEN` in login.js én in de lijst in firestore.rules
