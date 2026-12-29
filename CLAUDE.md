# Gåvomodellen: rules for Claude

[BRIEF.md](BRIEF.md) describes what this project is, for whom, and what is in and out of scope. Read it before you plan a change, and update it in the same change when a decision in it changes.

## Stack

Statisk webbsida i ren HTML, CSS och JavaScript utan byggsteg. Beräkningen ligger i en egen JavaScript-modul, skild från gränssnittet, så att den kan testas.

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

## Conventions

- Keep each change small and focused, and leave the project working after it.
- Match the style of the code around you; prefer the simplest code that works.
- Add or update tests with the code they test.
- Don't build what BRIEF.md puts out of scope, and don't settle its open questions on your own: ask.
- Keep the README's setup steps true when you change how to run the project.

## Before you finish

Run the checks under "How to run and check" and fix what they report. Say in your summary which ones you ran.
