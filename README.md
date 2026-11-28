# DawaSathi: medicine companion prototype

DawaSathi reads a prescription photo, turns it into a simple daily plan, flags risky medicine combinations, and reminds the patient in English, Hindi or Telugu. A caregiver view shows which doses were marked as taken.

Built for **Innovate India Hackathon 2026**, Round 2 (Healthcare & Medical Technology) by Veluri Sai Krishna Gopal, ICFAI Business School, Hyderabad.

- **Live demo:** https://dawasathi-blush.vercel.app
- **Demo video:** https://dawasathi-blush.vercel.app/demo.mp4

## What it does

1. **Snap:** upload a prescription photo, use the built-in sample, or type it.
2. **Read:** OCR (Tesseract.js, runs in the browser) pulls out each medicine; the brand is matched to its generic, and the strength, timing (`1-0-1`, `OD`, `BD`, `TDS`, `HS`, `SOS`), food instruction and course length are parsed.
3. **Confirm:** the patient or caregiver confirms the list or fixes it. Nothing is used until it is confirmed.
4. **Check:** every pair of medicines is checked for duplicates (for example two paracetamol brands) and for well-known interactions (warfarin with aspirin or NSAIDs, clopidogrel with omeprazole, ACE inhibitor with ARB, and more).
5. **Remind:** reminders in English, हिन्दी or తెలుగు, read aloud with the browser's speech engine; replying "1" marks the dose as taken.
6. **Share:** the caregiver view shows today's adherence and a time-stamped log.

## Safety

- DawaSathi **never changes a dose**. A flag always says to talk to a doctor or pharmacist.
- "Only when needed" (SOS) medicines are listed but never scheduled.
- Unclear timing is marked, not guessed silently.
- The brand list and interaction rules are a **small curated demo set** summarising widely published warnings (FDA labels, NHS and BNF guidance). A real deployment would use a licensed drug database and pharmacist review.
- All data stays in the browser (localStorage). Nothing is uploaded.

## Run locally

```bash
python -m http.server 4321
# open http://localhost:4321
npm test   # parser and interaction tests (Node 20+)
```

## Stack

Plain HTML, CSS and JavaScript modules (no build step) · Tesseract.js for OCR · Web Speech API for voice · Node test runner · Hosted on Vercel.

## Roadmap

WhatsApp Business API as the chat channel, scheduled reminders, a licensed Indian drug database, refill alerts from tablet counts, and a pharmacy pilot.

## Files

- `index.html`, `style.css`, `app.js`: the chat and dashboard
- `logic.js`: prescription parser, interaction checker, scheduler
- `data.js`: demo brand list, interaction rules, reminder text in three languages
- `test/logic.test.mjs`: tests
- `sample-rx.png`: a made-up sample prescription (not a real patient)

MIT licence.
