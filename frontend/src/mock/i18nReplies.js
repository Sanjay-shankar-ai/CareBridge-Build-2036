// Script-based language detection, voice intent parser, and multilingual warm plain-language copy
// Supports English (en), Hindi (hi), Tamil (ta), and Telugu (te).

export const LANG_TO_BCP47 = {
  en: 'en-IN',
  hi: 'hi-IN',
  ta: 'ta-IN',
  te: 'te-IN',
};

export const LANG_LABELS = {
  en: 'English',
  hi: 'हिन्दी',
  ta: 'தமிழ்',
  te: 'తెలుగు',
};

/**
 * Detect language strictly by Unicode script per spec:
 * Devanagari -> hi, Tamil -> ta, Telugu -> te, else en.
 */
export function detectLanguageByScript(text) {
  if (!text || typeof text !== 'string') return 'en';
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta';
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te';
  return 'en';
}

/**
 * Strip trailing punctuation added by dictation tools like Wispr Flow ("Yes.", "aama!", "randavathu।").
 */
export function cleanDictatedReply(text) {
  return (text || '')
    .trim()
    .replace(/[\s.,!?।|;:…"'`]+$/g, '')
    .replace(/^[\s"'`]+/g, '')
    .trim();
}

/**
 * Strip a trailing send command ("send", "bhejo", "anuppu", etc.) if present.
 * Returns { shouldSend: boolean, cleanedText: string }.
 */
export function extractTrailingSendCommand(rawText) {
  const trimmed = (rawText || '').trim();
  if (!trimmed) return { shouldSend: false, cleanedText: '' };

  const sendPattern =
    /(?:^|\s)(send|bhejo|भेजो|anuppu|அனுப்பு|pampu|పంపు)[\s.,!?।]*$/i;
  const match = trimmed.match(sendPattern);
  if (!match) return { shouldSend: false, cleanedText: trimmed };

  const withoutCmd = trimmed.slice(0, match.index).trim();
  if (!withoutCmd) return { shouldSend: false, cleanedText: trimmed };
  return { shouldSend: true, cleanedText: withoutCmd };
}

/**
 * Parse Yes / No confirmations flexibly across English, Hindi, Tamil, Telugu (native & Latin scripts).
 */
export function parseYesNo(text) {
  const norm = cleanDictatedReply(text).toLowerCase();
  if (!norm) return null;
  const words = norm.split(/\s+/);

  const YES_SET = new Set([
    'yes', 'yeah', 'yep', 'yup', 'ok', 'okay', 'sure', 'confirm', 'confirmed', 'book', 'proceed', 'go', 'right', 'correct',
    'haan', 'ha', 'han', 'ji', 'haanji', 'theek', 'thik', 'हां', 'हाँ', 'जी', 'ठीक',
    'aama', 'aam', 'aamaam', 'seri', 'sari', 'ஆமா', 'ஆம்', 'ஆமாம்', 'சரி',
    'avunu', 'sare', 'okandi', 'అవును', 'సరే',
  ]);
  const NO_SET = new Set([
    'no', 'nope', 'nah', 'cancel', 'stop', 'change', 'back', 'different', 'wait',
    'nahi', 'nahin', 'na', 'mat', 'नहीं', 'ना',
    'illai', 'illa', 'venda', 'vendam', 'இல்லை', 'வேண்டாம்',
    'kadu', 'kaadu', 'vaddu', 'oddu', 'కాదు', 'వద్దు',
  ]);

  if (YES_SET.has(norm)) return 'yes';
  if (NO_SET.has(norm)) return 'no';
  if (words.length <= 4) {
    if (words.some((w) => NO_SET.has(w))) return 'no';
    if (words.some((w) => YES_SET.has(w))) return 'yes';
  }
  return null;
}

/**
 * Parse appointment option choice (1 to 4) flexibly across EN / HI / TA / TE.
 * Returns 1 | 2 | 3 | 4 | null.
 */
export function parseOptionChoice(text) {
  const norm = cleanDictatedReply(text).toLowerCase();
  if (!norm) return null;

  const patterns = [
    {
      index: 1,
      re: /\b(1|one|first|1st|option\s*1|earliest|pehla|pehle|pahla|muthal|mudhal|mudhalavathu|modati)\b|पहला|முதல்|மிக\s*விரைவில்|మొదటి/i,
    },
    {
      index: 2,
      re: /\b(2|two|second|2nd|option\s*2|best\s*fit|dusra|doosra|rendavathu|randavathu|randavadi|rendavadi|rendava|rendu)\b|दूसरा|இரண்டாவது|రెండవది/i,
    },
    {
      index: 3,
      re: /\b(3|three|third|3rd|option\s*3|lowest\s*cost|cheapest|teesra|tisra|moonravathu|moondravathu|moodava|moodavadi)\b|तीसरा|மூன்றாவது|మూడవది/i,
    },
    {
      index: 4,
      re: /\b(4|four|fourth|4th|option\s*4|same\s*doctor|chautha|naangavathu|nangavathu|naalgava|nalugava)\b|चौथा|நான்காவது|నాలుగవది/i,
    },
  ];

  for (const p of patterns) {
    if (p.re.test(norm)) return p.index;
  }
  return null;
}

/**
 * Detect urgent red-flag symptoms (chest pain, difficulty breathing, fainting, stroke signs).
 */
export function detectRedFlags(text) {
  const t = (text || '').toLowerCase();
  const flags = [];
  if (/chest\s*pain|chest\s*tight|pressure\s*in\s*chest|छाती\s*में\s*दर्द|सीने\s*में\s*दर्द|நெஞ்சு\s*வலி|மார்பு\s*வலி|ఛాతీ\s*నొప్పి/.test(t)) {
    flags.push('Chest pain or tightness');
  }
  if (/can'?t\s*breathe|cannot\s*breathe|short(ness)?\s*of\s*breath|breathless|difficulty\s*breathing|सांस\s*(नहीं|फूल)|மூச்சு\s*(விட|த்திணறல்)|ఊపిరి\s*(ఆడ|తీసుకోవడం)/.test(t)) {
    flags.push('Difficulty breathing');
  }
  if (/faint(ed|ing)?|passed\s*out|unconscious|stroke|slurred\s*speech|face\s*droop|बेहोश|மயக்கம்|స్పృహ\s*తప్పి/.test(t)) {
    flags.push('Fainting or neurological warning');
  }
  return flags;
}

/**
 * Infer suggested specialty from symptom text.
 */
export function inferSpecialty(text) {
  const t = (text || '').toLowerCase();
  if (/heart|palpitation|bp|blood\s*pressure|धड़कन|இதயம்|గుండె/.test(t)) return 'Cardiology';
  if (/sugar|diabetes|thyroid|शुगर|थायरॉइड|சர்க்கரை|தைராய்டு|షుగర్|థైరాయిడ్/.test(t)) return 'Endocrinology';
  if (/cough|wheez|asthma|खांसी|இருமல்|దగ్గు/.test(t)) return 'Pulmonology';
  return 'General Medicine';
}

export const OPTION_RANK_LABELS = {
  en: ['Earliest', 'Best fit', 'Lowest cost', 'Same doctor'],
  hi: ['सबसे जल्दी', 'सबसे उपयुक्त', 'सबसे कम शुल्क', 'पहले वाले डॉक्टर'],
  ta: ['மிக விரைவில்', 'சிறந்த தேர்வு', 'குறைந்த கட்டணம்', 'முந்தைய மருத்துவர்'],
  te: ['అతి త్వరగా', 'ఉత్తమ ఎంపిక', 'తక్కువ ఫీజు', 'మునుపటి డాక్టర్'],
};

export const REPLIES = {
  greeting: {
    en: 'Hello Lakshmi. Tell me what is troubling you today — in English, Hindi, Tamil, or Telugu. Just press your Wispr shortcut or tap the mic.',
    hi: 'नमस्ते लक्ष्मी जी। आज आपको क्या तकलीफ़ है? आप हिंदी, अंग्रेज़ी, तमिल या तेलुगु में आराम से बोल सकती हैं।',
    ta: 'வணக்கம் லட்சுமி அம்மா. இன்று உங்களுக்கு என்ன சிரமமாக உள்ளது? தமிழ், ஆங்கிலம், இந்தி அல்லது தெலுங்கில் சொல்லுங்கள்.',
    te: 'నమస్కారం లక్ష్మి గారు. ఈరోజు మీకు ఏమి ఇబ్బందిగా ఉంది? తెలుగు, ఇంగ్లీష్, హిందీ లేదా తమిళంలో చెప్పండి.',
  },
  emergency: {
    en: 'This sounds urgent and needs medical care right away. Please call emergency services now, notify Arjun, or speak to our clinic nurse immediately.',
    hi: 'यह लक्षण गंभीर लग रहे हैं और तुरंत डॉक्टर की मदद ज़रूरी है। कृपया अभी इमरजेंसी नंबर पर कॉल करें, अर्जुन को सूचित करें, या क्लिनिक से बात करें।',
    ta: 'இது அவசர மருத்துவ உதவி தேவைப்படும் அறிகுறியாகத் தெரிகிறது. உடனே அவசர எண்ணை அழையுங்கள், அர்ஜுனுக்குத் தெரிவியுங்கள், அல்லது கிளினிக் செவிலியருடன் பேசுங்கள்.',
    te: 'ఇది అత్యవసర వైద్య సహాయం అవసరమైన లక్షణంగా ఉంది. దయచేసి వెంటనే ఎమర్జెన్సీకి కాల్ చేయండి, అర్జున్‌కు తెలియజేయండి, లేదా క్లినిక్‌తో మాట్లాడండి.',
  },
  symptomAck: {
    en: 'I have noted your symptoms — dizziness and tiredness over the last few days — and updated your care card on the left. No emergency red flags came up.',
    hi: 'मैंने आपके लक्षण — पिछले कुछ दिनों से चक्कर और थकान — नोट करके बाईं ओर कार्ड में जोड़ दिए हैं। कोई गंभीर चेतावनी नहीं मिली।',
    ta: 'கடந்த சில நாட்களாக உள்ள தலைசுற்றல் மற்றும் சோர்வை நான் குறித்து, இடதுபுற அட்டையில் சேர்த்துவிட்டேன். அவசர எச்சரிக்கை அறிகுறிகள் எதுவும் இல்லை.',
    te: 'గత కొన్ని రోజులుగా ఉన్న తలతిరగడం మరియు అలసటను నోట్ చేసి ఎడమవైపు కార్డులో చేర్చాను. అత్యవసర ప్రమాద సూచనలు ఏవీ లేవు.',
  },
  fourOptionsIntro: {
    en: 'I found four options for you. You can tap Choose, or simply say "the second one" or "option 2".',
    hi: 'मैंने आपके लिए चार विकल्प ढूँढे हैं। आप चुनें पर टैप कर सकती हैं, या बस "दूसरा" या "ऑप्शन 2" बोल दें।',
    ta: 'உங்களுக்காக நான்கு மருத்துவர் நேரங்களைக் கண்டுபிடித்துள்ளேன். "தேர்வு" பொத்தானை அழுத்தலாம் அல்லது "இரண்டாவது" என்று சொல்லலாம்.',
    te: 'మీ కోసం నాలుగు డాక్టర్ ఎంపికలను కనుగొన్నాను. "ఎంచుకోండి" నొక్కవచ్చు లేదా "రెండవది" అని చెప్పవచ్చు.',
  },
  optionNarration: {
    en: (num, rank, doc) => `Option ${num}, ${rank}: ${doc.name} at ${doc.clinic}, ${doc.slotWeekday} at ${doc.slotTime}, fee ${doc.fee} rupees.`,
    hi: (num, rank, doc) => `विकल्प ${num}, ${rank}: ${doc.name}, ${doc.clinic}, ${doc.slotWeekday} ${doc.slotTime}, शुल्क ${doc.fee} रुपये।`,
    ta: (num, rank, doc) => `விருப்பம் ${num}, ${rank}: ${doc.name}, ${doc.clinic}, ${doc.slotWeekday} ${doc.slotTime}, கட்டணம் ${doc.fee} ரூபாய்.`,
    te: (num, rank, doc) => `ఎంపిక ${num}, ${rank}: ${doc.name}, ${doc.clinic}, ${doc.slotWeekday} ${doc.slotTime}, ఫీజు ${doc.fee} రూపాయలు.`,
  },
  confirmBooking: {
    en: (doc) => `Should I confirm ${doc.name} on ${doc.slotWeekday} at ${doc.slotTime} for ₹${doc.fee}?`,
    hi: (doc) => `क्या मैं ${doc.name} के साथ ${doc.slotWeekday} ${doc.slotTime} का समय ₹${doc.fee} में पक्का कर दूँ?`,
    ta: (doc) => `${doc.name} அவர்களுடன் ${doc.slotWeekday} ${doc.slotTime} மணிக்கு ₹${doc.fee} கட்டணத்தில் பதிவை உறுதி செய்யட்டுமா?`,
    te: (doc) => `${doc.name} గారితో ${doc.slotWeekday} ${doc.slotTime} కి ₹${doc.fee} ఫీజుతో అపాయింట్‌మెంట్ నిర్ధారించాలా?`,
  },
  bookingConfirmed: {
    en: (doc) => `Booked! Your visit with ${doc.name} is confirmed for ${doc.slotWeekday} at ${doc.slotTime}. I have updated your appointment card and sent your pre-visit brief to the clinic.`,
    hi: (doc) => `बुक हो गया! ${doc.name} के साथ ${doc.slotWeekday} ${doc.slotTime} का समय पक्का हो गया है। मैंने आपका अपॉइंटमेंट कार्ड अपडेट कर दिया है।`,
    ta: (doc) => `பதிவு உறுதியானது! ${doc.name} அவர்களுடன் ${doc.slotWeekday} ${doc.slotTime} மணிக்கு நேரம் உறுதியாகிவிட்டது. உங்கள் அட்டையில் விவரங்கள் சேர்க்கப்பட்டுள்ளன.`,
    te: (doc) => `బుక్ అయింది! ${doc.name} గారితో ${doc.slotWeekday} ${doc.slotTime} కి అపాయింట్‌మెంట్ నిర్ధారించబడింది. మీ కార్డ్ అప్‌డేట్ చేయబడింది.`,
  },
  bookingDeclined: {
    en: 'No problem — I have not booked that slot. Would you like to pick one of the other options, or tell me a better time?',
    hi: 'कोई बात नहीं — मैंने वह समय बुक नहीं किया है। क्या आप कोई दूसरा विकल्प चुनना चाहेंगी?',
    ta: 'பரவாயில்லை — அதை பதிவு செய்யவில்லை. வேறு விருப்பத்தைத் தேர்வு செய்ய விரும்புகிறீர்களா?',
    te: 'పర్వాలేదు — నేను ఆ సమయాన్ని బుక్ చేయలేదు. మీరు మరొక ఎంపికను ఎంచుకోవాలనుకుంటున్నారా?',
  },
  testsReady: {
    en: 'Dr. Ananya recommended a Complete Blood Count & Iron test to check what is causing your dizziness. I have listed three nearby labs with prices and morning fasting slots.',
    hi: 'डॉ. अनन्या ने चक्कर और थकान की वजह जानने के लिए सीबीसी और आयरन जाँच की सलाह दी है। मैंने पास के तीन लैब के दाम और समय दिखा दिए हैं।',
    ta: 'தலைசுற்றலுக்கான காரணத்தை அறிய டாக்டர் அனன்யா சிபிசி மற்றும் இரும்புச்சத்து பரிசோதனையைப் பரிந்துரைத்துள்ளார். அருகிலுள்ள மூன்று ஆய்வகங்களின் கட்டணமும் நேரமும் இங்கே உள்ளன.',
    te: 'తలతిరగడానికి కారణం తెలుసుకోవడానికి డాక్టర్ అనన్య సీబీసీ మరియు ఐరన్ పరీక్షను సూచించారు. దగ్గరలోని మూడు ల్యాబ్‌ల ధరలు మరియు సమయాలు ఇక్కడ ఉన్నాయి.',
  },
  labBooked: {
    en: (lab, testName) => `Done! Your ${testName} slot is booked at ${lab.name} (${lab.nextSlot}). Remember to fast 8–10 hours overnight; plain water is okay.`,
    hi: (lab, testName) => `बुक हो गया! ${lab.name} में आपकी ${testName} जाँच का समय तय हो गया है (${lab.nextSlot})। रात भर 8–10 घंटे खाली पेट रहें, सादा पानी पी सकती हैं।`,
    ta: (lab, testName) => `உறுதியானது! ${lab.name} ஆய்வகத்தில் ${testName} நேரம் பதிவாகிவிட்டது (${lab.nextSlot}). இரவு 8–10 மணி நேரம் வெறும் வயிற்றில் இருக்கவும்; சாதாரண தண்ணீர் குடிக்கலாம்.`,
    te: (lab, testName) => `బుక్ అయింది! ${lab.name} లో మీ ${testName} సమయం ఖరారైంది (${lab.nextSlot}). రాత్రి 8–10 గంటలు పరగడుపున ఉండండి; సాధారణ నీరు తాగవచ్చు.`,
  },
  reportReady: {
    en: 'Your report is ready. Twelve values are normal, two are slightly off, and Hemoglobin needs attention at 10.4 g/dL. Tap "Open full report" to see the range bars and trends, or tap "Explain it to me".',
    hi: 'आपकी रिपोर्ट तैयार है। 12 जाँचें सामान्य हैं, 2 थोड़ी ऊपर-नीचे हैं, और हीमोग्लोबिन (10.4) पर ध्यान देना ज़रूरी है। पूरी रिपोर्ट खोलें या "मुझे समझाएँ" पर टैप करें।',
    ta: 'உங்கள் அறிக்கை தயாராக உள்ளது. 12 அளவுகள் சாதாரணமாக உள்ளன, 2 சற்று மாறியுள்ளன, ஹீமோகுளோபின் (10.4) கவனிக்கப்பட வேண்டும். முழு அறிக்கையைத் திறக்கவும் அல்லது "எனக்கு விளக்குங்கள்" என்பதை அழுத்தவும்.',
    te: 'మీ రిపోర్ట్ సిద్ధంగా ఉంది. 12 విలువలు సాధారణంగా ఉన్నాయి, 2 కొంచెం మారాయి, హిమోగ్లోబిన్ (10.4) పై శ్రద్ధ అవసరం. పూర్తి రిపోర్ట్ తెరవండి లేదా "నాకు వివరించండి" నొక్కండి.',
  },
  reportExplainSpoken: {
    en: 'Here is a simple summary of your report. Most of your results — twelve out of fifteen — are completely normal, including your liver, kidney, and thyroid checks. Your Hemoglobin is 10.4, below the normal range of 12 to 15, which can explain feeling tired on stairs. Fasting sugar at 106 and LDL cholesterol at 108 are just slightly high. I am not a doctor, so please go over this with Dr. Ananya at your visit.',
    hi: 'आपकी रिपोर्ट का सरल सार यहाँ है। 15 में से 12 नतीजे बिल्कुल सामान्य हैं — लिवर, गुर्दे और थायरॉइड ठीक हैं। हीमोग्लोबिन 10.4 है, जो सामान्य 12 से 15 से कम है — इसी से थकान और चक्कर आ सकते हैं। खाली पेट शुगर 106 और कोलेस्ट्रॉल 108 बस थोड़े ऊपर हैं। मैं डॉक्टर नहीं हूँ, कृपया डॉ. अनन्या के साथ इस पर बात करें।',
    ta: 'உங்கள் அறிக்கையின் எளிய விளக்கம் இதோ. 15-ல் 12 முடிவுகள் முற்றிலும் சாதாரணமாக உள்ளன — கல்லீரல், சிறுநீரகம், தைராய்டு எல்லாம் நன்றாக உள்ளன. ஹீமோகுளோபின் 10.4 ஆக சாதாரண வரம்பை விட குறைவாக உள்ளது; இதுவே மாடி ஏறும்போது சோர்வுக்கு காரணமாக இருக்கலாம். சர்க்கரை 106 மற்றும் கொழுப்பு 108 சற்று அதிகம். நான் மருத்துவர் அல்ல; டாக்டர் அனன்யாவிடம் இதைப் பற்றிப் பேசுங்கள்.',
    te: 'మీ రిపోర్ట్ యొక్క సులభమైన సారాంశం ఇది. 15లో 12 ఫలితాలు పూర్తిగా సాధారణంగా ఉన్నాయి — లివర్, కిడ్నీ, థైరాయిడ్ అన్నీ బాగున్నాయి. హిమోగ్లోబిన్ 10.4 గా సాధారణం కంటే తక్కువగా ఉంది, దీనివల్లే అలసట రావచ్చు. షుగర్ 106 మరియు కొలెస్ట్రాల్ 108 కొంచెం మాత్రమే ఎక్కువ. నేను డాక్టర్‌ను కాను, దయచేసి డాక్టర్ అనన్యతో చర్చించండి.',
  },
  confirmShareReport: {
    en: 'Should I share this report directly with Dr. Ananya Iyer before your visit?',
    hi: 'क्या मैं यह रिपोर्ट आपकी विज़िट से पहले सीधे डॉ. अनन्या अय्यर के साथ साझा कर दूँ?',
    ta: 'உங்கள் சந்திப்பிற்கு முன்பே இந்த அறிக்கையை டாக்டர் அனன்யா ஐயருடன் பகிரட்டுமா?',
    te: 'మీ విజిట్‌కు ముందే ఈ రిపోర్ట్‌ను డాక్టర్ అనన్య అయ్యర్‌తో పంచుకోవాలా?',
  },
  shareReportConfirmed: {
    en: 'Shared! Dr. Ananya can now review your report, trends, and any questions you pinned before you walk in.',
    hi: 'साझा कर दिया! अब डॉ. अनन्या आपकी रिपोर्ट और आपके सवाल विज़िट से पहले देख सकती हैं।',
    ta: 'பகிரப்பட்டது! உங்கள் அறிக்கையையும் கேள்விகளையும் டாக்டர் அனன்யா முன்கூட்டியே பார்க்க முடியும்.',
    te: 'షేర్ చేయబడింది! డాక్టర్ అనన్య మీ రిపోర్ట్ మరియు ప్రశ్నలను ముందే చూడగలరు.',
  },
  confirmMedCheck: {
    en: 'Just checking in — did you take your morning Amlodipine 5mg tablet today?',
    hi: 'एक छोटा सा सवाल — क्या आपने आज सुबह की एम्लोडिपीन 5mg गोली ले ली?',
    ta: 'சிறிய நினைவூட்டல் — இன்று காலை ஆம்லோடிபின் 5mg மாத்திரையை எடுத்துக் கொண்டீர்களா?',
    te: 'చిన్న గుర్తుచేయడం — ఈరోజు ఉదయం ఆమ్లోడిపైన్ 5mg టాబ్లెట్ వేసుకున్నారా?',
  },
  medTakenConfirmed: {
    en: 'Wonderful — I have ticked off your morning medicine on your follow-up checklist.',
    hi: 'बहुत बढ़िया — मैंने आपकी सुबह की दवाई फॉलो-अप सूची में टिक कर दी है।',
    ta: 'அருமை — உங்கள் காலை மாத்திரையை பின்தொடர்வு பட்டியலில் குறித்துவிட்டேன்.',
    te: 'చాలా బాగుంది — మీ ఉదయం మందును ఫాలో-అప్ జాబితాలో టిక్ చేశాను.',
  },
  medMissed: {
    en: 'Thanks for letting me know. If it is still morning, please take it after a light meal, or ask Arjun to help set a gentle reminder.',
    hi: 'बताने के लिए धन्यवाद। अगर अभी सुबह है तो हल्के नाश्ते के बाद ले लें, या अर्जुन से रिमाइंडर लगवा लें।',
    ta: 'தெரிவித்ததற்கு நன்றி. இன்னும் காலை நேரமென்றால் லேசான உணவுக்குப் பின் எடுத்துக்கொள்ளுங்கள்.',
    te: 'తెలియజేసినందుకు ధన్యవాదాలు. ఇంకా ఉదయమే అయితే అల్పాహారం తర్వాత వేసుకోండి.',
  },
  confirmCaregiver: {
    en: 'Should I turn on Caregiver view so Arjun Verma (Son) can help review your bookings and reminders?',
    hi: 'क्या मैं केयरगिवर मोड चालू कर दूँ ताकि अर्जुन वर्मा (बेटे) आपकी बुकिंग और रिमाइंडर में मदद कर सकें?',
    ta: 'உங்கள் மகன் அர்ஜுன் வர்மா பதிவுகள் மற்றும் நினைவூட்டல்களில் உதவ கேர்கிவர் முறையை இயக்கட்டுமா?',
    te: 'మీ కుమారుడు అర్జున్ వర్మ బుకింగ్‌లు, రిమైండర్‌లలో సహాయం చేయడానికి కేర్‌గివర్ మోడ్ ఆన్ చేయాలా?',
  },
  caregiverEnabled: {
    en: 'Caregiver view is now active for Arjun Verma acting on behalf of Lakshmi Devi. Sensitive confirmations will still be recorded clearly.',
    hi: 'अब अर्जुन वर्मा के लिए केयरगिवर मोड सक्रिय है। हर ज़रूरी कदम की सहमति स्पष्ट रूप से दर्ज होगी।',
    ta: 'லட்சுமி அம்மாவுக்காக அர்ஜுன் வர்மா உதவும் கேர்கிவர் முறை இப்போது இயங்குகிறது.',
    te: 'లక్ష్మి గారి తరఫున అర్జున్ వర్మ సహాయపడే కేర్‌గివర్ మోడ్ ఇప్పుడు యాక్టివ్‌గా ఉంది.',
  },
  recapReady: {
    en: 'Your post-visit voice recap from Dr. Ananya is ready: start iron-rich meals and ferrous ascorbate once daily after lunch for 30 days, walk 20 minutes after dinner, and repeat CBC in 6 weeks.',
    hi: 'डॉ. अनन्या की ओर से आपकी विज़िट का सार तैयार है: दोपहर के खाने के बाद 30 दिनों तक आयरन की गोली लें, रात को 20 मिनट टहलें, और 6 हफ़्तों में सीबीसी दोबारा कराएँ।',
    ta: 'டாக்டர் அனன்யாவின் சந்திப்பு சுருக்கம் தயாராக உள்ளது: 30 நாட்களுக்கு மதிய உணவுக்குப் பின் இரும்புச்சத்து மாத்திரை எடுத்து, இரவு 20 நிமிடம் நடந்து, 6 வாரங்களில் சிபிசி சோதனையை மீண்டும் செய்யுங்கள்.',
    te: 'డాక్టర్ అనన్య పోస్ట్-విజిట్ సారాంశం సిద్ధంగా ఉంది: 30 రోజుల పాటు మధ్యాహ్న భోజనం తర్వాత ఐరన్ టాబ్లెట్ వేసుకోండి, రాత్రి 20 నిమిషాలు నడవండి, 6 వారాల్లో సీబీసీ మళ్ళీ చేయించండి.',
  },
  fallbackFollowup: {
    en: 'I heard you. You can describe any symptom, ask to see doctor options, check your tests, upload a report, or ask about your follow-up reminders.',
    hi: 'मैंने आपकी बात सुन ली। आप कोई भी लक्षण बता सकती हैं, डॉक्टर के विकल्प देख सकती हैं, या अपनी रिपोर्ट और फॉलो-अप के बारे में पूछ सकती हैं।',
    ta: 'நீங்கள் சொன்னதைக் கேட்டுக்கொண்டேன். உங்கள் அறிகுறிகளைச் சொல்லலாம், மருத்துவர் நேரங்களைப் பார்க்கலாம், அல்லது அறிக்கை பற்றி கேட்கலாம்.',
    te: 'మీరు చెప్పింది విన్నాను. మీ లక్షణాలను చెప్పవచ్చు, డాక్టర్ ఎంపికలను చూడవచ్చు, లేదా మీ రిపోర్ట్ గురించి అడగవచ్చు.',
  },
};
