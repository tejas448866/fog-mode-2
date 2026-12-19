export type FogLang = 'en' | 'hi' | 'kn';

export const LANG_LABELS: Record<FogLang, string> = {
  en: 'English',
  hi: 'हिन्दी',
  kn: 'ಕನ್ನಡ'
};

export const SPEECH_LANG: Record<FogLang, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  kn: 'kn-IN'
};

const STRINGS = {
  en: {
    checkerTitle: 'Enter Your Train, Interchange Station & Connecting Train',
    checkerSub: 'Live delay, connection margin and alerts — in one calm check.',
    train1: '1. Your First Train No.',
    interchange: '2. Interchange Station',
    train2: '3. Connecting Train No.',
    destination: '4. Destination (optional)',
    stationHint: 'Type a station name or code, e.g. Agra or AGC',
    check: 'Check Real-Time Delay & Alert',
    checking: 'Checking live status…',
    safe: 'Safe connection',
    tight: 'Tight connection',
    missed: 'Likely missed',
    canAfford: (m: number) => `You can afford about ${m} more minutes of delay.`,
    shortBy: (m: number) => `You are about ${m} minutes short of a safe transfer.`,
    arrivesIn: 'Train reaches interchange in',
    departsIn: 'Connecting train departs in',
    recovery: 'Journey recovery',
    recoverySub: 'Next options from your interchange station, if this connection slips.',
    showAlternatives: 'Show alternative trains',
    loadingAlternatives: 'Finding alternative trains…',
    noAlternatives: 'No alternative trains found for this date. Please check at the station enquiry counter.',
    needDestination: 'Add a destination station above to see alternative trains.',
    radar: 'Railway radar',
    radarSub: 'Route and stops from the live response. Position is as last reported.',
    emergency: 'Emergency & help',
    emergencySub: 'RailMadad 139 · Emergency 112',
    missedGuidance:
      'If you miss the connection: stay calm, go to the station enquiry / station master office with your ticket, and ask about the next train and ticket endorsement. Keep your ticket and ID handy.',
    watch: 'Watch this connection',
    watching: 'Watching — re-checks every 5 minutes',
    voice: 'Voice alerts',
    share: 'Share',
    copyLink: 'Copy link',
    copied: 'Copied',
    whatsapp: 'WhatsApp',
    recent: 'Recent checks',
    saved: 'Saved checks',
    saveCheck: 'Save this check',
    live: 'Live',
    cached: 'Cached',
    updated: 'Updated',
    via: 'via',
    quota: 'Quota left',
    pnrTitle: 'PNR status',
    pnrSub: 'Enter your 10-digit PNR to see booking and current status.',
    pnrCheck: 'Check PNR',
    pnrPlaceholder: '10-digit PNR',
    platform: 'Platform',
    delay: 'delay',
    onTime: 'On time',
    estimateNote: 'Times are live estimates and can change. Confirm on station displays.',
    alertNow: 'Alert'
  },
  hi: {
    checkerTitle: 'अपनी ट्रेन, इंटरचेंज स्टेशन और कनेक्टिंग ट्रेन डालें',
    checkerSub: 'लाइव देरी, कनेक्शन मार्जिन और अलर्ट — एक शांत जाँच में।',
    train1: '1. आपकी पहली ट्रेन नंबर',
    interchange: '2. इंटरचेंज स्टेशन',
    train2: '3. कनेक्टिंग ट्रेन नंबर',
    destination: '4. गंतव्य (वैकल्पिक)',
    stationHint: 'स्टेशन का नाम या कोड लिखें, जैसे Agra या AGC',
    check: 'रियल-टाइम देरी जाँचें',
    checking: 'लाइव स्थिति जाँच रहे हैं…',
    safe: 'सुरक्षित कनेक्शन',
    tight: 'कठिन कनेक्शन',
    missed: 'कनेक्शन छूटने की संभावना',
    canAfford: (m: number) => `आप लगभग ${m} मिनट और देरी सह सकते हैं।`,
    shortBy: (m: number) => `सुरक्षित ट्रांसफर के लिए लगभग ${m} मिनट कम हैं।`,
    arrivesIn: 'ट्रेन इंटरचेंज पहुँचेगी',
    departsIn: 'कनेक्टिंग ट्रेन रवाना होगी',
    recovery: 'यात्रा रिकवरी',
    recoverySub: 'अगर यह कनेक्शन छूटे तो इंटरचेंज स्टेशन से अगले विकल्प।',
    showAlternatives: 'वैकल्पिक ट्रेनें देखें',
    loadingAlternatives: 'वैकल्पिक ट्रेनें खोज रहे हैं…',
    noAlternatives: 'इस तारीख के लिए कोई वैकल्पिक ट्रेन नहीं मिली। स्टेशन पूछताछ काउंटर पर जाँचें।',
    needDestination: 'वैकल्पिक ट्रेनें देखने के लिए ऊपर गंतव्य स्टेशन जोड़ें।',
    radar: 'रेलवे रडार',
    radarSub: 'लाइव जानकारी से रूट और स्टॉप। स्थिति अंतिम रिपोर्ट के अनुसार है।',
    emergency: 'आपातकाल और सहायता',
    emergencySub: 'RailMadad 139 · आपातकाल 112',
    missedGuidance:
      'अगर कनेक्शन छूट जाए: शांत रहें, टिकट लेकर स्टेशन पूछताछ / स्टेशन मास्टर कार्यालय जाएँ और अगली ट्रेन व टिकट एंडोर्समेंट के बारे में पूछें। टिकट और ID साथ रखें।',
    watch: 'इस कनेक्शन पर नज़र रखें',
    watching: 'नज़र रख रहे हैं — हर 5 मिनट में जाँच',
    voice: 'वॉइस अलर्ट',
    share: 'शेयर करें',
    copyLink: 'लिंक कॉपी करें',
    copied: 'कॉपी हो गया',
    whatsapp: 'WhatsApp',
    recent: 'हाल की जाँच',
    saved: 'सहेजी गई जाँच',
    saveCheck: 'यह जाँच सहेजें',
    live: 'लाइव',
    cached: 'कैश्ड',
    updated: 'अपडेट',
    via: 'द्वारा',
    quota: 'कोटा शेष',
    pnrTitle: 'PNR स्थिति',
    pnrSub: 'बुकिंग और वर्तमान स्थिति देखने के लिए 10-अंकों का PNR डालें।',
    pnrCheck: 'PNR जाँचें',
    pnrPlaceholder: '10-अंकों का PNR',
    platform: 'प्लेटफ़ॉर्म',
    delay: 'देरी',
    onTime: 'समय पर',
    estimateNote: 'समय लाइव अनुमान हैं और बदल सकते हैं। स्टेशन डिस्प्ले पर पुष्टि करें।',
    alertNow: 'अलर्ट'
  },
  kn: {
    checkerTitle: 'ನಿಮ್ಮ ರೈಲು, ಇಂಟರ್‌ಚೇಂಜ್ ನಿಲ್ದಾಣ ಮತ್ತು ಕನೆಕ್ಟಿಂಗ್ ರೈಲು ನಮೂದಿಸಿ',
    checkerSub: 'ಲೈವ್ ವಿಳಂಬ, ಕನೆಕ್ಷನ್ ಅಂತರ ಮತ್ತು ಎಚ್ಚರಿಕೆಗಳು — ಒಂದು ಶಾಂತ ಪರಿಶೀಲನೆಯಲ್ಲಿ.',
    train1: '1. ನಿಮ್ಮ ಮೊದಲ ರೈಲು ಸಂಖ್ಯೆ',
    interchange: '2. ಇಂಟರ್‌ಚೇಂಜ್ ನಿಲ್ದಾಣ',
    train2: '3. ಕನೆಕ್ಟಿಂಗ್ ರೈಲು ಸಂಖ್ಯೆ',
    destination: '4. ಗಮ್ಯಸ್ಥಾನ (ಐಚ್ಛಿಕ)',
    stationHint: 'ನಿಲ್ದಾಣದ ಹೆಸರು ಅಥವಾ ಕೋಡ್ ಬರೆಯಿರಿ, ಉದಾ. Agra ಅಥವಾ AGC',
    check: 'ರಿಯಲ್-ಟೈಮ್ ವಿಳಂಬ ಪರಿಶೀಲಿಸಿ',
    checking: 'ಲೈವ್ ಸ್ಥಿತಿ ಪರಿಶೀಲಿಸುತ್ತಿದೆ…',
    safe: 'ಸುರಕ್ಷಿತ ಕನೆಕ್ಷನ್',
    tight: 'ಕಷ್ಟದ ಕನೆಕ್ಷನ್',
    missed: 'ಕನೆಕ್ಷನ್ ತಪ್ಪುವ ಸಾಧ್ಯತೆ',
    canAfford: (m: number) => `ನೀವು ಸುಮಾರು ${m} ನಿಮಿಷ ಹೆಚ್ಚು ವಿಳಂಬ ಸಹಿಸಬಹುದು.`,
    shortBy: (m: number) => `ಸುರಕ್ಷಿತ ವರ್ಗಾವಣೆಗೆ ಸುಮಾರು ${m} ನಿಮಿಷ ಕಡಿಮೆ ಇದೆ.`,
    arrivesIn: 'ರೈಲು ಇಂಟರ್‌ಚೇಂಜ್ ತಲುಪಲು',
    departsIn: 'ಕನೆಕ್ಟಿಂಗ್ ರೈಲು ಹೊರಡಲು',
    recovery: 'ಪ್ರಯಾಣ ಚೇತರಿಕೆ',
    recoverySub: 'ಈ ಕನೆಕ್ಷನ್ ತಪ್ಪಿದರೆ ಇಂಟರ್‌ಚೇಂಜ್ ನಿಲ್ದಾಣದಿಂದ ಮುಂದಿನ ಆಯ್ಕೆಗಳು.',
    showAlternatives: 'ಪರ್ಯಾಯ ರೈಲುಗಳನ್ನು ತೋರಿಸಿ',
    loadingAlternatives: 'ಪರ್ಯಾಯ ರೈಲುಗಳನ್ನು ಹುಡುಕುತ್ತಿದೆ…',
    noAlternatives: 'ಈ ದಿನಾಂಕಕ್ಕೆ ಪರ್ಯಾಯ ರೈಲುಗಳು ಸಿಗಲಿಲ್ಲ. ನಿಲ್ದಾಣ ವಿಚಾರಣೆ ಕೌಂಟರ್‌ನಲ್ಲಿ ಪರಿಶೀಲಿಸಿ.',
    needDestination: 'ಪರ್ಯಾಯ ರೈಲುಗಳನ್ನು ನೋಡಲು ಮೇಲೆ ಗಮ್ಯಸ್ಥಾನ ಸೇರಿಸಿ.',
    radar: 'ರೈಲ್ವೆ ರಾಡಾರ್',
    radarSub: 'ಲೈವ್ ಮಾಹಿತಿಯಿಂದ ಮಾರ್ಗ ಮತ್ತು ನಿಲ್ದಾಣಗಳು. ಸ್ಥಾನ ಕೊನೆಯ ವರದಿಯಂತೆ.',
    emergency: 'ತುರ್ತು ಮತ್ತು ಸಹಾಯ',
    emergencySub: 'RailMadad 139 · ತುರ್ತು 112',
    missedGuidance:
      'ಕನೆಕ್ಷನ್ ತಪ್ಪಿದರೆ: ಶಾಂತವಾಗಿರಿ, ಟಿಕೆಟ್‌ನೊಂದಿಗೆ ನಿಲ್ದಾಣ ವಿಚಾರಣೆ / ಸ್ಟೇಷನ್ ಮಾಸ್ಟರ್ ಕಚೇರಿಗೆ ಹೋಗಿ ಮುಂದಿನ ರೈಲು ಮತ್ತು ಟಿಕೆಟ್ ಎಂಡಾರ್ಸ್‌ಮೆಂಟ್ ಬಗ್ಗೆ ಕೇಳಿ. ಟಿಕೆಟ್ ಮತ್ತು ID ಜೊತೆಯಲ್ಲಿರಲಿ.',
    watch: 'ಈ ಕನೆಕ್ಷನ್ ಗಮನಿಸಿ',
    watching: 'ಗಮನಿಸುತ್ತಿದೆ — ಪ್ರತಿ 5 ನಿಮಿಷಕ್ಕೆ ಪರಿಶೀಲನೆ',
    voice: 'ಧ್ವನಿ ಎಚ್ಚರಿಕೆಗಳು',
    share: 'ಹಂಚಿಕೊಳ್ಳಿ',
    copyLink: 'ಲಿಂಕ್ ನಕಲಿಸಿ',
    copied: 'ನಕಲಾಗಿದೆ',
    whatsapp: 'WhatsApp',
    recent: 'ಇತ್ತೀಚಿನ ಪರಿಶೀಲನೆಗಳು',
    saved: 'ಉಳಿಸಿದ ಪರಿಶೀಲನೆಗಳು',
    saveCheck: 'ಈ ಪರಿಶೀಲನೆ ಉಳಿಸಿ',
    live: 'ಲೈವ್',
    cached: 'ಕ್ಯಾಶ್',
    updated: 'ನವೀಕರಿಸಲಾಗಿದೆ',
    via: 'ಮೂಲಕ',
    quota: 'ಉಳಿದ ಕೋಟಾ',
    pnrTitle: 'PNR ಸ್ಥಿತಿ',
    pnrSub: 'ಬುಕಿಂಗ್ ಮತ್ತು ಪ್ರಸ್ತುತ ಸ್ಥಿತಿ ನೋಡಲು 10-ಅಂಕಿಯ PNR ನಮೂದಿಸಿ.',
    pnrCheck: 'PNR ಪರಿಶೀಲಿಸಿ',
    pnrPlaceholder: '10-ಅಂಕಿಯ PNR',
    platform: 'ಪ್ಲಾಟ್‌ಫಾರ್ಮ್',
    delay: 'ವಿಳಂಬ',
    onTime: 'ಸಮಯಕ್ಕೆ',
    estimateNote: 'ಸಮಯಗಳು ಲೈವ್ ಅಂದಾಜುಗಳು ಮತ್ತು ಬದಲಾಗಬಹುದು. ನಿಲ್ದಾಣ ಪ್ರದರ್ಶನದಲ್ಲಿ ಖಚಿತಪಡಿಸಿ.',
    alertNow: 'ಎಚ್ಚರಿಕೆ'
  }
} as const;

export type FogStrings = (typeof STRINGS)['en'];

export function stringsFor(lang: FogLang): FogStrings {
  return STRINGS[lang] as FogStrings;
}

export function loadLang(): FogLang {
  try {
    const v = window.localStorage.getItem('fogmode_lang');
    return v === 'hi' || v === 'kn' ? v : 'en';
  } catch {
    return 'en';
  }
}

export function saveLang(lang: FogLang) {
  try {
    window.localStorage.setItem('fogmode_lang', lang);
  } catch {
    /* ignore */
  }
}

/* Panel strings (Smart + Care + Push + Seats) — full HI/KN for headings,
   tabs, buttons and key guidance. Long explanatory sentences in some
   cards remain English-first; see report. */
const PANEL = {
  en: {
    smartTitle: 'Smart Journey Protection', tabConfidence: 'Confidence', tabPlans: 'Plans & What-If',
    tabAssistant: 'Assistant', tabShare: 'Share & Offline',
    careTitle: 'Passenger Care', tabReports: 'Reports & Weather', tabStation: 'Station & Safety',
    tabCare: 'Accessibility & Costs', tabCircle: 'Circle & Lost-Found',
    reportsTitle: 'Passenger-Powered Live Reports', sharedReports: 'Shared live reports — visible to all passengers',
    onDeviceReports: 'On-device only — Supabase not connected yet. Other passengers can’t see these.',
    addReport: 'Add report', iSeeThis: 'I see this too', confirmed: 'Confirmed', noReports: 'No reports for this station yet. Be the first.',
    weatherTitle: 'Weather Impact Intelligence', crowdTitle: 'Crowd-Aware Transfer',
    platformIntel: 'Platform Change Intelligence', stationCompanion: 'Station Companion',
    safeWaiting: 'Safe Waiting Assistant', accessibility: 'Accessibility Route Planner',
    costGuardian: 'Journey Cost Guardian', trustedCircle: 'Trusted Passenger Circle',
    lostFound: 'Smart Lost-and-Found', estimate: 'estimate', cheapest: 'Cheapest', fastest: 'Fastest',
    copyComplaint: 'Copy complaint', copied: 'Copied!', saveReport: 'Save report',
    addToCircle: 'Add to circle', progress: 'progress', delayed: 'delayed', arrived: 'arrived',
    pushTitle: 'Background alerts', pushOn: 'Background alerts on', pushOff: 'Get alerts even when tab is closed',
    pushNotConfigured: 'Push not configured yet — owner setup needed (Supabase + VAPID keys). Watch alerts still work while this tab is open.',
    pushDenied: 'Notifications blocked in browser settings.', pushUnsupported: 'This browser doesn’t support web push (PushManager/Notification unavailable). Try Chrome, or check notification settings.', pushIosInstall: 'On iPhone, push works only from the installed app: in Safari tap Share → Add to Home Screen, then open FOG MODE from the Home Screen icon and tap this again.',
    seats: 'Seat availability', checkSeats: 'Check seats', seatsUnavailable: 'Seat availability not available from provider right now.',
    bookIrctc: 'Check/book on IRCTC', loading: 'Loading…', nightMode: 'Night mode',
    confidence: 'Connection Confidence', walking: 'Station Walking-Time', whatIf: 'What-If Simulator',
    lastSafe: 'Last Safe Departure', altRoutes: 'Alternative Route Generator', recoveryMode: 'Automatic Recovery Mode',
    emergencyShare: 'Emergency Journey Sharing', offline: 'Offline Journey Protection',
    generatePlans: 'Generate plans', askAssistant: 'Ask the recovery assistant…', send: 'Send'
  },
  hi: {
    smartTitle: 'स्मार्ट यात्रा सुरक्षा', tabConfidence: 'विश्वास स्कोर', tabPlans: 'योजनाएँ और What-If',
    tabAssistant: 'सहायक', tabShare: 'शेयर और ऑफ़लाइन',
    careTitle: 'यात्री देखभाल', tabReports: 'रिपोर्ट और मौसम', tabStation: 'स्टेशन और सुरक्षा',
    tabCare: 'सुलभता और लागत', tabCircle: 'विश्वसनीय सर्कल और खोया-पाया',
    reportsTitle: 'यात्री लाइव रिपोर्ट', sharedReports: 'साझा लाइव रिपोर्ट — सभी यात्रियों को दिखती हैं',
    onDeviceReports: 'केवल इस डिवाइस पर — Supabase अभी जुड़ा नहीं है। अन्य यात्री ये नहीं देख सकते।',
    addReport: 'रिपोर्ट जोड़ें', iSeeThis: 'मुझे भी दिख रहा है', confirmed: 'पुष्टि हो गई', noReports: 'इस स्टेशन के लिए अभी कोई रिपोर्ट नहीं। पहले बनें।',
    weatherTitle: 'मौसम प्रभाव जानकारी', crowdTitle: 'भीड़-जागरूक ट्रांसफर',
    platformIntel: 'प्लेटफ़ॉर्म बदलाव जानकारी', stationCompanion: 'स्टेशन साथी',
    safeWaiting: 'सुरक्षित प्रतीक्षा सहायक', accessibility: 'सुलभता रूट योजनाकार',
    costGuardian: 'यात्रा लागत संरक्षक', trustedCircle: 'विश्वसनीय यात्री सर्कल',
    lostFound: 'स्मार्ट खोया-पाया', estimate: 'अनुमान', cheapest: 'सबसे सस्ता', fastest: 'सबसे तेज़',
    copyComplaint: 'शिकायत कॉपी करें', copied: 'कॉपी हो गया!', saveReport: 'रिपोर्ट सहेजें',
    addToCircle: 'सर्कल में जोड़ें', progress: 'प्रगति', delayed: 'देरी', arrived: 'पहुँच गया',
    pushTitle: 'बैकग्राउंड अलर्ट', pushOn: 'बैकग्राउंड अलर्ट चालू', pushOff: 'टैब बंद होने पर भी अलर्ट पाएँ',
    pushNotConfigured: 'पुश अभी कॉन्फ़िगर नहीं है — मालिक सेटअप आवश्यक है (Supabase + VAPID कुंजियाँ)। टैब खुला रहने पर वॉच अलर्ट काम करते हैं।',
    pushDenied: 'ब्राउज़र सेटिंग में नोटिफ़िकेशन बंद हैं।', pushUnsupported: 'यह ब्राउज़र वेब पुश समर्थित नहीं करता। Chrome आज़माएँ या नोटिफ़िकेशन सेटिंग जाँचें।', pushIosInstall: 'iPhone पर पुश केवल इंस्टॉल किए गए ऐप से काम करता है: Safari में Share → Add to Home Screen, फिर Home Screen आइकन से FOG MODE खोलकर फिर टैप करें।',
    seats: 'सीट उपलब्धता', checkSeats: 'सीट जाँचें', seatsUnavailable: 'प्रदाता से अभी सीट उपलब्धता नहीं मिल रही।',
    bookIrctc: 'IRCTC पर जाँचें/बुक करें', loading: 'लोड हो रहा है…', nightMode: 'रात मोड',
    confidence: 'कनेक्शन विश्वास', walking: 'स्टेशन चलने का समय', whatIf: 'What-If सिम्युलेटर',
    lastSafe: 'अंतिम सुरक्षित प्रस्थान', altRoutes: 'वैकल्पिक रूट जनरेटर', recoveryMode: 'स्वचालित रिकवरी मोड',
    emergencyShare: 'आपातकालीन यात्रा शेयरिंग', offline: 'ऑफ़लाइन यात्रा सुरक्षा',
    generatePlans: 'योजनाएँ बनाएँ', askAssistant: 'रिकवरी सहायक से पूछें…', send: 'भेजें'
  },
  kn: {
    smartTitle: 'ಸ್ಮಾರ್ಟ್ ಪ್ರಯಾಣ ರಕ್ಷಣೆ', tabConfidence: 'ವಿಶ್ವಾಸ ಅಂಕ', tabPlans: 'ಯೋಜನೆಗಳು ಮತ್ತು What-If',
    tabAssistant: 'ಸಹಾಯಕ', tabShare: 'ಹಂಚಿಕೆ ಮತ್ತು ಆಫ್‌ಲೈನ್',
    careTitle: 'ಪ್ರಯಾಣಿಕ ಆರೈಕೆ', tabReports: 'ವರದಿಗಳು ಮತ್ತು ಹವಾಮಾನ', tabStation: 'ನಿಲ್ದಾಣ ಮತ್ತು ಸುರಕ್ಷತೆ',
    tabCare: 'ಪ್ರವೇಶಸಾಧ್ಯತೆ ಮತ್ತು ವೆಚ್ಚ', tabCircle: 'ವಿಶ್ವಾಸಾರ್ಹ ವೃತ್ತ ಮತ್ತು ಕಳೆದುಹೋದ-ಸಿಕ್ಕಿದ',
    reportsTitle: 'ಪ್ರಯಾಣಿಕ ಲೈವ್ ವರದಿಗಳು', sharedReports: 'ಹಂಚಿದ ಲೈವ್ ವರದಿಗಳು — ಎಲ್ಲಾ ಪ್ರಯಾಣಿಕರಿಗೆ ಕಾಣಿಸುತ್ತವೆ',
    onDeviceReports: 'ಈ ಸಾಧನದಲ್ಲಿ ಮಾತ್ರ — Supabase ಇನ್ನೂ ಸಂಪರ್ಕವಾಗಿಲ್ಲ. ಇತರ ಪ್ರಯಾಣಿಕರು ಇವುಗಳನ್ನು ನೋಡಲಾಗುವುದಿಲ್ಲ.',
    addReport: 'ವರದಿ ಸೇರಿಸಿ', iSeeThis: 'ನನಗೂ ಕಾಣಿಸುತ್ತಿದೆ', confirmed: 'ದೃಢಪಟ್ಟಿದೆ', noReports: 'ಈ ನಿಲ್ದಾಣಕ್ಕೆ ಇನ್ನೂ ವರದಿಗಳಿಲ್ಲ. ಮೊದಲಿಗರಾಗಿ.',
    weatherTitle: 'ಹವಾಮಾನ ಪ್ರಭಾವ ಮಾಹಿತಿ', crowdTitle: 'ಜನಸಂದಣಿ-ಅರಿವಿನ ವರ್ಗಾವಣೆ',
    platformIntel: 'ಪ್ಲಾಟ್‌ಫಾರ್ಮ್ ಬದಲಾವಣೆ ಮಾಹಿತಿ', stationCompanion: 'ನಿಲ್ದಾಣ ಸಹಚರ',
    safeWaiting: 'ಸುರಕ್ಷಿತ ಕಾಯುವ ಸಹಾಯಕ', accessibility: 'ಪ್ರವೇಶಸಾಧ್ಯತೆ ಮಾರ್ಗ ಯೋಜಕ',
    costGuardian: 'ಪ್ರಯಾಣ ವೆಚ್ಚ ರಕ್ಷಕ', trustedCircle: 'ವಿಶ್ವಾಸಾರ್ಹ ಪ್ರಯಾಣಿಕ ವೃತ್ತ',
    lostFound: 'ಸ್ಮಾರ್ಟ್ ಕಳೆದುಹೋದ-ಸಿಕ್ಕಿದ', estimate: 'ಅಂದಾಜು', cheapest: 'ಅತ್ಯಂತ ಅಗ್ಗ', fastest: 'ಅತ್ಯಂತ ವೇಗ',
    copyComplaint: 'ದೂರು ನಕಲಿಸಿ', copied: 'ನಕಲಾಗಿದೆ!', saveReport: 'ವರದಿ ಉಳಿಸಿ',
    addToCircle: 'ವೃತ್ತಕ್ಕೆ ಸೇರಿಸಿ', progress: 'ಪ್ರಗತಿ', delayed: 'ವಿಳಂಬ', arrived: 'ತಲುಪಿದೆ',
    pushTitle: 'ಹಿನ್ನೆಲೆ ಎಚ್ಚರಿಕೆಗಳು', pushOn: 'ಹಿನ್ನೆಲೆ ಎಚ್ಚರಿಕೆಗಳು ಆನ್', pushOff: 'ಟ್ಯಾಬ್ ಮುಚ್ಚಿದ್ದರೂ ಎಚ್ಚರಿಕೆ ಪಡೆಯಿರಿ',
    pushNotConfigured: 'ಪುಶ್ ಇನ್ನೂ ಕಾನ್ಫಿಗರ್ ಆಗಿಲ್ಲ — ಮಾಲೀಕ ಸೆಟಪ್ ಬೇಕು (Supabase + VAPID ಕೀಗಳು). ಟ್ಯಾಬ್ ತೆರೆದಿದ್ದಾಗ ವಾಚ್ ಎಚ್ಚರಿಕೆಗಳು ಕೆಲಸ ಮಾಡುತ್ತವೆ.',
    pushDenied: 'ಬ್ರೌಸರ್ ಸೆಟ್ಟಿಂಗ್‌ಗಳಲ್ಲಿ ಅಧಿಸೂಚನೆಗಳು ನಿರ್ಬಂಧಿಸಲಾಗಿದೆ.', pushUnsupported: 'ಈ ಬ್ರೌಸರ್ ವೆಬ್ ಪುಶ್ ಬೆಂಬಲಿಸುವುದಿಲ್ಲ. Chrome ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ಅಧಿಸೂಚನೆ ಸೆಟ್ಟಿಂಗ್‌ಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.', pushIosInstall: 'iPhone ನಲ್ಲಿ ಪುಶ್ ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡಿದ ಆಪ್‌ನಿಂದ ಮಾತ್ರ ಕೆಲಸ ಮಾಡುತ್ತದೆ: Safari ಯಲ್ಲಿ Share → Add to Home Screen, ನಂತರ Home Screen ಐಕಾನ್‌ನಿಂದ FOG MODE ತೆರೆದು ಮತ್ತೆ ಟ್ಯಾಪ್ ಮಾಡಿ.',
    seats: 'ಸೀಟು ಲಭ್ಯತೆ', checkSeats: 'ಸೀಟು ಪರಿಶೀಲಿಸಿ', seatsUnavailable: 'ಪೂರೈಕೆದಾರರಿಂದ ಈಗ ಸೀಟು ಲಭ್ಯತೆ ಸಿಗುತ್ತಿಲ್ಲ.',
    bookIrctc: 'IRCTC ಯಲ್ಲಿ ಪರಿಶೀಲಿಸಿ/ಬುಕ್ ಮಾಡಿ', loading: 'ಲೋಡ್ ಆಗುತ್ತಿದೆ…', nightMode: 'ರಾತ್ರಿ ಮೋಡ್',
    confidence: 'ಕನೆಕ್ಷನ್ ವಿಶ್ವಾಸ', walking: 'ನಿಲ್ದಾಣ ನಡಿಗೆ ಸಮಯ', whatIf: 'What-If ಸಿಮ್ಯುಲೇಟರ್',
    lastSafe: 'ಕೊನೆಯ ಸುರಕ್ಷಿತ ನಿರ್ಗಮನ', altRoutes: 'ಪರ್ಯಾಯ ಮಾರ್ಗ ಜನರೇಟರ್', recoveryMode: 'ಸ್ವಯಂಚಾಲಿತ ಚೇತರಿಕೆ ಮೋಡ್',
    emergencyShare: 'ತುರ್ತು ಪ್ರಯಾಣ ಹಂಚಿಕೆ', offline: 'ಆಫ್‌ಲೈನ್ ಪ್ರಯಾಣ ರಕ್ಷಣೆ',
    generatePlans: 'ಯೋಜನೆಗಳನ್ನು ರಚಿಸಿ', askAssistant: 'ಚೇತರಿಕೆ ಸಹಾಯಕನನ್ನು ಕೇಳಿ…', send: 'ಕಳುಹಿಸಿ'
  }
} as const;

export type PanelStrings = (typeof PANEL)['en'];
export function panelStrings(lang: FogLang): PanelStrings {
  return PANEL[lang] as PanelStrings;
}

export { tr, tf, GUIDE_COUNT } from './guide';
