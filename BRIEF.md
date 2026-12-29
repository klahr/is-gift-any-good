# Gåvomodellen
En interaktiv webbkalkylator för vem som helst som vill betygsätta en gåva. Betyget (G) bygger på en matematisk modell där gåvan är en vektor i en 3D-kub (tid, pengar, tanke) viktad mot social kontext och omtanke.

## Users & purpose
Vem som helst som vill betygsätta en gåva och jämföra några alternativ för samma tillfälle och relation.

## Core features
- Interaktiv kalkylator där indata väljs i dropdowns (heltal 0–10)
- Dropdown-valen har konkreta exempel så att skalan blir lätt att förstå, t.ex. r: 1 = ny kollega, 10 = livspartner eller bästa vän; o: 2 = vardagsmiddag, 10 = bröllop. Liknande exempel skrivs för t, c, u och mellanliggande nivåer. Texterna märks med "e.g." så att det syns att de är exempel; nivå 0 säger i stället vad noll betyder
- Gränssnittet är sparsamt med text: ikoner med ett kort ord till fälten, ikonknappar (med namn för skärmläsare) och ett ansikte som ler mer ju högre betyget är
- På små skärmar ligger resultaten kvar längst ner: namn, ansikte, betyg och mätare för varje gåva, med den bästa markerad
- 3D-kub som visar gåvan som en vektor
- Betyget visas normaliserat till 0–10 (G/√3), med råvärdet G bredvid
- Jämförelse av upp till 4 gåvor sida vid sida för samma tillfälle och relation
- Varje gåva kan få ett eget namn (valfritt, högst 40 tecken) och fällas ihop så att bara namn och betyg syns
- Varje gåva visar upp till två korta tips i den utfällda delen: vad som höjer betyget mest om det ökas ett steg (tid, kostnad eller tanke) och om kostnaden eller tiden är för stor för tillfället och relationen. Tipsen räknas fram med modellen nedan. Finns inget att förbättra står det "Nothing to improve"
- Toleranskonstanten k kan ändras under "Advanced", med 4 som standard (k måste vara större än 0)
- En utfällbar del, "How the score works", förklarar formeln och tanken bakom den steg för steg. Den är hopfälld från början och ska stämma med modellen nedan
- Delbar länk med värdena i URL:en
- Gränssnittet är på engelska, inklusive exempeltexterna

### Modellen
Indata (skala 0–10):
- t: nedlagd tid av givaren
- c: relativ kostnad för givaren
- u: omtanke bakom gåvan
- o: tillfällets storlek (2 = vardagsmiddag, 10 = bröllop)
- r: relationens djup (1 = ny kollega, 10 = livspartner eller bästa vän)
- k: tolerans för social överdrift (standard 4)

```
M   = 0.5*o + 0.3*r + 0.02*(o*r)
E_u = (o*r) / 15

C = c * exp( -max(0, c - M)^2 / (2*k) )
T = t * exp( -max(0, t - (M + 0.3*r))^2 / (4*k) )
U = u * min(1, (u + 1) / (E_u + 1))

G = ((U + 1) / 11) * sqrt(T^2 + C^2 + U^2)
```

G ligger mellan 0 och 10·√3 ≈ 17,32.

## Data & storage
Ingen server eller databas. All beräkning sker i webbläsaren. Det enda sättet att spara eller dela är länken: o, r, k och varje gåvas t, c, u och eventuella namn ligger i URL:en och läses in när sidan öppnas. Saknade eller ogiltiga värden ersätts med standardvärden. Vilka gåvor som är ihopfällda sparas inte.

## Platform & stack
Statisk webbsida i ren HTML, CSS och JavaScript utan byggsteg. Beräkningen ligger i en egen JavaScript-modul, skild från gränssnittet, så att den kan testas.

## Auth & accounts
Ingen inloggning och inga konton.

## Deployment & hosting
GitHub Pages, publicerad direkt från main-grenen. Sökvägarna ska vara relativa så att sidan fungerar under repots underkatalog.

## Out of scope
- Backend och databas
- Konton och inloggning
- Sparad historik i webbläsaren
- Fler språk än engelska

## How to run and check
- Installera: inget att installera (Python 3 för lokal server, Node.js för tester)
- Kör lokalt: `python3 -m http.server 8000` och öppna http://localhost:8000
- Bygg: inget byggsteg
- Testa: `node --test`

Före en ändring är klar:
- `node --test` går igenom
- Sidan öppnas lokalt utan fel i konsolen
- Dropdowns, 3D-kub, jämförelse och delbar länk fungerar

Kontrollfall för tester (k = 4):
- o=10, r=10, t=10, c=10, u=10 ger G ≈ 17,32 (betyg 10)
- o=10, r=10, t=0, c=10, u=0 ger G ≈ 0,91 (betyg ≈ 0,52, dyr men tanklös gåva)

## Open questions
Inga som blockerar starten.
