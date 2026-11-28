// DawaSathi prototype data. A small, curated demo set, not a complete drug database.
// Interaction notes summarise widely published warnings (FDA labels, NHS and BNF guidance).
// The app never advises changing a dose; it always says to check with a doctor or pharmacist.

export const BRANDS = {
  "glycomet": { generic: "Metformin", cls: "antidiabetic" },
  "amaryl": { generic: "Glimepiride", cls: "sulfonylurea" },
  "telma": { generic: "Telmisartan", cls: "arb" },
  "cardace": { generic: "Ramipril", cls: "ace" },
  "envas": { generic: "Enalapril", cls: "ace" },
  "amlong": { generic: "Amlodipine", cls: "ccb" },
  "ecosprin": { generic: "Aspirin", cls: "aspirin" },
  "clopilet": { generic: "Clopidogrel", cls: "antiplatelet" },
  "omez": { generic: "Omeprazole", cls: "ppi" },
  "pan": { generic: "Pantoprazole", cls: "ppi" },
  "atorva": { generic: "Atorvastatin", cls: "statin" },
  "storvas": { generic: "Atorvastatin", cls: "statin" },
  "dolo": { generic: "Paracetamol", cls: "analgesic" },
  "crocin": { generic: "Paracetamol", cls: "analgesic" },
  "calpol": { generic: "Paracetamol", cls: "analgesic" },
  "brufen": { generic: "Ibuprofen", cls: "nsaid" },
  "voveran": { generic: "Diclofenac", cls: "nsaid" },
  "warf": { generic: "Warfarin", cls: "anticoagulant" },
  "aldactone": { generic: "Spironolactone", cls: "k-sparing" },
  "lasix": { generic: "Furosemide", cls: "diuretic" },
  "thyronorm": { generic: "Levothyroxine", cls: "thyroid" },
  "shelcal": { generic: "Calcium + Vitamin D3", cls: "calcium" },
  "claribid": { generic: "Clarithromycin", cls: "macrolide" },
  "forcan": { generic: "Fluconazole", cls: "azole" },
  "isordil": { generic: "Isosorbide dinitrate", cls: "nitrate" },
  "manforce": { generic: "Sildenafil", cls: "pde5" },
};

// Each rule: two generics or classes; severity "high" | "check"
export const RULES = [
  { a: "Warfarin", b: "Aspirin", sev: "high", why: "Aspirin with warfarin raises the risk of bleeding." },
  { a: "Warfarin", b: "nsaid", sev: "high", why: "Painkillers like ibuprofen or diclofenac with warfarin raise the risk of bleeding." },
  { a: "Clopidogrel", b: "Omeprazole", sev: "check", why: "Omeprazole can make clopidogrel work less well (FDA warning). Ask whether another stomach medicine suits you." },
  { a: "Atorvastatin", b: "Clarithromycin", sev: "high", why: "Clarithromycin raises atorvastatin levels and the risk of muscle damage." },
  { a: "ace", b: "k-sparing", sev: "check", why: "Together they can raise potassium in the blood. Regular blood tests may be needed." },
  { a: "arb", b: "k-sparing", sev: "check", why: "Together they can raise potassium in the blood. Regular blood tests may be needed." },
  { a: "ace", b: "arb", sev: "high", why: "Two medicines that block the same blood-pressure system are usually not combined (kidney and potassium risk)." },
  { a: "nsaid", b: "ace", sev: "check", why: "Painkillers like ibuprofen can reduce how well BP medicine works and strain the kidneys." },
  { a: "nsaid", b: "arb", sev: "check", why: "Painkillers like ibuprofen can reduce how well BP medicine works and strain the kidneys." },
  { a: "Glimepiride", b: "Fluconazole", sev: "check", why: "Fluconazole can increase glimepiride's effect and cause low sugar." },
  { a: "nitrate", b: "pde5", sev: "high", why: "Together they can cause a dangerous drop in blood pressure." },
  { a: "Levothyroxine", b: "calcium", sev: "check", why: "Calcium reduces thyroid tablet absorption. They are usually taken at least 4 hours apart." },
];

export const TIMES = { m: "Morning", a: "Afternoon", n: "Night" };

export const I18N = {
  en: {
    times: { m: "Morning", a: "Afternoon", n: "Night" },
    remind: (t, d, dose) => `${t} medicine time: ${d}, ${dose}. Reply 1 when taken.`,
    warnHigh: "Important: talk to your doctor or pharmacist before the next dose.",
    warnCheck: "Please check this with your doctor or pharmacist.",
    dup: (g) => `Two of your medicines contain ${g}. Check before taking both.`,
    taken: "Marked as taken. Well done!",
  },
  hi: {
    times: { m: "सुबह", a: "दोपहर", n: "रात" },
    remind: (t, d, dose) => `${t} की दवा का समय: ${d}, ${dose}. दवा लेने के बाद 1 भेजें।`,
    warnHigh: "ज़रूरी: अगली खुराक से पहले अपने डॉक्टर या फार्मासिस्ट से बात करें।",
    warnCheck: "कृपया इसे अपने डॉक्टर या फार्मासिस्ट से जाँच लें।",
    dup: (g) => `आपकी दो दवाओं में ${g} है। दोनों लेने से पहले जाँच लें।`,
    taken: "ली गई के रूप में दर्ज किया गया। बहुत बढ़िया!",
  },
  te: {
    times: { m: "ఉదయం", a: "మధ్యాహ్నం", n: "రాత్రి" },
    remind: (t, d, dose) => `${t} మందుల సమయం: ${d}, ${dose}. వేసుకున్న తర్వాత 1 పంపండి.`,
    warnHigh: "ముఖ్యం: తదుపరి మోతాదుకు ముందు మీ డాక్టర్ లేదా ఫార్మసిస్ట్‌ను సంప్రదించండి.",
    warnCheck: "దయచేసి దీన్ని మీ డాక్టర్ లేదా ఫార్మసిస్ట్‌తో నిర్ధారించుకోండి.",
    dup: (g) => `మీ రెండు మందుల్లో ${g} ఉంది. రెండూ వేసుకునే ముందు నిర్ధారించుకోండి.`,
    taken: "వేసుకున్నట్టు నమోదు చేశాం. బాగుంది!",
  },
};
