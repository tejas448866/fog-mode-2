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
