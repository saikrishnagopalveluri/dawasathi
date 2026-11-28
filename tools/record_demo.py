"""Records a captioned walkthrough of the running app (http://localhost:4321) to demo.mp4."""
import shutil
import subprocess
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
VID = ROOT / "tools" / "vid"
shutil.rmtree(VID, ignore_errors=True)

CAP_JS = """(t) => {
  let c = document.getElementById('cap');
  if (!c) { c = document.createElement('div'); c.id = 'cap';
    c.style.cssText = 'position:fixed;left:50%;bottom:26px;transform:translateX(-50%);max-width:80%;z-index:99;background:rgba(10,30,24,.92);color:#fff;font:600 22px Inter,sans-serif;padding:14px 22px;border-radius:14px;text-align:center;box-shadow:0 8px 24px rgba(0,0,0,.3)';
    document.body.appendChild(c); }
  c.textContent = t; c.style.display = t ? 'block' : 'none';
}"""


def cap(pg, text, ms):
    pg.evaluate(CAP_JS, text)
    pg.wait_for_timeout(ms)


with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge")
    ctx = b.new_context(viewport={"width": 1280, "height": 720}, record_video_dir=str(VID),
                        record_video_size={"width": 1280, "height": 720}, color_scheme="light")
    pg = ctx.new_page()
    pg.goto("http://localhost:4321/")
    pg.evaluate("localStorage.clear()")
    pg.reload()
    pg.wait_for_timeout(800)
    cap(pg, "DawaSathi: a medicine companion for elderly patients and their families", 3500)
    cap(pg, "Step 1: send a photo of the prescription (here, a made-up sample)", 2500)
    pg.click("#sample")
    cap(pg, "Step 2: the photo is read with OCR, right in the browser", 1000)
    pg.wait_for_selector('[data-a="yes"]', timeout=60000)
    pg.wait_for_timeout(1200)
    cap(pg, "Brands are matched to generics; timing like 1-0-1, food and course length are parsed", 4500)
    cap(pg, "Step 3: the family confirms the list. Nothing is used until it is confirmed", 3000)
    pg.select_option("#lang", "hi")
    pg.click('[data-a="yes"]')
    pg.wait_for_timeout(1500)
    cap(pg, "Step 4: safety check. Clopidogrel + omeprazole is flagged (FDA warning): ask the doctor", 5000)
    pg.wait_for_selector('[data-a="taken"]', timeout=10000)
    cap(pg, "Step 5: reminders in Hindi (or Telugu, English), with a play-aloud button", 4000)
    pg.click('[data-a="taken"]')
    pg.wait_for_timeout(800)
    cap(pg, "Replying 1 marks the dose as taken", 2500)
    pg.evaluate("document.querySelector('.side').scrollIntoView({behavior:'smooth'})")
    cap(pg, "Step 6: the caregiver sees today's plan, safety flags and which doses were taken", 4500)
    pg.select_option("#lang", "en")
    pg.click("#type")
    pg.fill("#rxtext", "Tab Warf 5 mg OD\nTab Brufen 400 mg TDS after food x 5 days")
    cap(pg, "Another example, typed: warfarin with a painkiller", 2500)
    pg.click("#rxgo")
    pg.wait_for_selector('[data-a="yes"]', timeout=10000)
    pg.wait_for_timeout(600)
    pg.locator('[data-a="yes"]').last.click()
    pg.wait_for_timeout(1500)
    cap(pg, "A high-risk combination: DawaSathi never changes a dose, it tells you to check first", 5000)
    cap(pg, "DawaSathi · Innovate India Hackathon 2026 · dawasathi-blush.vercel.app", 3500)
    ctx.close()
    b.close()

webm = next(VID.glob("*.webm"))
out = ROOT / "demo.mp4"
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(webm), "-c:v", "libx264", "-pix_fmt", "yuv420p",
                "-crf", "28", "-preset", "veryfast", "-movflags", "+faststart", str(out)], check=True)
shutil.rmtree(VID, ignore_errors=True)
print(out, out.stat().st_size)
