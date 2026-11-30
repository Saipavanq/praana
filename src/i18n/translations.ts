import type { DialectCode } from '../types';

export type UiLanguage = 'en' | 'hi' | 'ta' | 'kn' | 'te' | 'bn' | 'mr';

export const UI_LANGUAGES: { code: UiLanguage; label: string; native: string }[] = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी' },
  { code: 'ta', label: 'Tamil', native: 'தமிழ்' },
  { code: 'kn', label: 'Kannada', native: 'ಕನ್ನಡ' },
  { code: 'te', label: 'Telugu', native: 'తెలుగు' },
  { code: 'bn', label: 'Bengali', native: 'বাংলা' },
  { code: 'mr', label: 'Marathi', native: 'मराठी' },
];

export const dialectToUiLang = (d: DialectCode): UiLanguage => {
  const map: Record<DialectCode, UiLanguage> = {
    'en-IN': 'en', 'hi-IN': 'hi', 'ta-IN': 'ta', 'kn-IN': 'kn', 'te-IN': 'te', 'bn-IN': 'bn', 'mr-IN': 'mr',
  };
  return map[d];
};

type Dict = Record<string, string>;

const en: Dict = {
  'app.name': 'PRAANA',
  'app.tag': 'Speak in your language. Get care guidance and nearby help.',
  'nav.split': 'All Views',
  'nav.patient': 'Get Help',
  'nav.clinic': 'Care Team',
  'nav.nearby': 'Nearby Care',
  'nav.medicines': 'Medicines',
  'nav.settings': 'Settings',
  'settings.title': 'Settings',
  'settings.language': 'Website Language',
  'settings.languageHint': 'Choose a language, or let voice auto-detect it.',
  'settings.autoDetect': 'Auto-detect language from voice',
  'settings.autoDetectHint': 'When you speak, PRAANA detects the language and switches the website automatically.',
  'settings.close': 'Close',
  'pipeline.voice': 'Speak Your Symptoms',
  'pipeline.voiceD': 'Talk in your own language',
  'pipeline.analysis': 'Understand Symptoms',
  'pipeline.analysisD': 'Checks voice and symptoms',
  'pipeline.triage': 'Check Urgency',
  'pipeline.triageD': 'Emergency / Urgent / Normal',
  'pipeline.routing': 'Send to Care',
  'pipeline.routingD': 'Clinic, ambulance, and live location',
  'patient.title': 'Get Care Help',
  'patient.subtitle': 'Speak or type how you feel. We help you find the right care.',
  'patient.rural': 'Rural Area',
  'patient.urban': 'City Area',
  'patient.scenarios': 'Try a quick example',
  'patient.s1t': '1. Breathing trouble',
  'patient.s1d': 'Hard to breathe → nearby clinic help',
  'patient.s2t': '2. Chest pain',
  'patient.s2d': 'Chest pain → emergency help + live location',
  'patient.s3t': '3. Mild fever',
  'patient.s3d': 'Mild fever → home care tips + follow-up',
  'patient.tapSpeak': 'Tap to Speak',
  'patient.stop': 'Stop',
  'patient.listening': 'Listening... understanding what you said.',
  'patient.speakNaturally': 'Speak naturally in your language. No reading or menus needed.',
  'patient.detectedLang': 'Detected language',
  'patient.breath': 'Breathing trouble',
  'patient.cough': 'Coughing',
  'patient.strain': 'Voice strain',
  'patient.captured': 'What you said / typed',
  'patient.placeholder': 'Speak or type symptoms...',
  'patient.triage': 'Send',
  'patient.priority': 'URGENCY',
  'patient.clinicStatus': 'Care status:',
  'patient.guidance': 'Spoken guidance',
  'patient.play': 'Play voice',
  'patient.stopAudio': 'Stop audio',
  'patient.routedTo': 'Sent to',
  'patient.eta': 'Time to reach',
  'patient.mins': 'mins',
  'patient.presynced': 'Shared',
  'patient.gps': 'Live location shared',
  'patient.followup': 'Next follow-up',
  'patient.clinicUpdate': 'Care update:',
  'patient.disclaimer': 'Important: This gives care guidance only. It is not a medical diagnosis. In an emergency, contact local emergency services.',
  'nearby.title': 'Nearby Hospitals, Clinics & Pharmacies',
  'nearby.subtitle': 'Find nearby hospitals, clinics, and medicine shops from your real location.',
  'nearby.rural': 'Rural Network',
  'nearby.urban': 'Urban Network',
  'nearby.useLocation': 'Use My Location',
  'nearby.refreshGps': 'Refresh GPS',
  'nearby.homeLocked': 'Location locked • ',
  'nearby.homeApprox': 'Location (tap to lock GPS) • ',
  'nearby.nearestHome': 'Nearest to you',
  'nearby.hospital': 'Hospital',
  'nearby.clinic': 'Clinic',
  'nearby.pharmacy': 'Pharmacy',
  'nearby.network': 'Nearby places',
  'nearby.locations': 'places',
  'nearby.open24': 'open 24×7',
  'nearby.nearest': 'nearest',
  'nearby.search': 'Search hospital, clinic, pharmacy, service or area...',
  'nearby.sortNearest': 'Nearest first',
  'nearby.sortCap': 'Best capability',
  'nearby.all': 'All',
  'nearby.hospitals': 'Hospitals',
  'nearby.clinics': 'Clinics',
  'nearby.pharmacies': 'Pharmacies & Medical Shops',
  'nearby.ambulance': 'Ambulance',
  'nearby.open247': '24×7 Open',
  'nearby.fromHome': 'from you',
  'nearby.routeHere': 'Send Here',
  'nearby.routed': 'Sent',
  'nearby.call': 'Call',
  'nearby.openMeds': 'Open Medicines',
  'nearby.beds': 'beds',
  'nearby.medsAvail': 'Medicines available',
  'nearby.delivery': 'Delivery',
  'nearby.details': 'View details',
  'nearby.noMatch': 'No place matches this search or filter.',
  'nearby.demo': 'Distances are based on your real GPS location. Nearby places come from live map data.',
  'med.title': 'Medicine Access & Pharmacy',
  'med.subtitle': 'Find medicines, check availability, and request pickup or home delivery',
  'med.search': 'Search medicine, generic name...',
  'med.allCats': 'All categories',
  'med.inStock': 'In Stock',
  'med.out': 'Out',
  'med.add': 'Add',
  'med.rx': 'Rx required',
  'med.otc': 'OTC',
  'med.selectPharmacy': 'Select Pharmacy / Medical Shop',
  'med.pickup': 'Pickup',
  'med.homeDelivery': 'Home Delivery',
  'med.cart': 'Cart',
  'med.cartEmpty': 'Add medicines to request from pharmacy.',
  'med.total': 'Total',
  'med.request': 'Request',
  'med.from': 'from',
  'med.recent': 'Recent Medicine Requests',
  'med.noOrders': 'No medicine requests yet.',
  'med.demo': 'Demo only. Prescription medicines require clinician approval. In emergencies, use clinic/EMS routing first.',
};

const hi: Dict = {
  ...en,
  'app.tag': 'स्थानीय भाषा वॉयस-फर्स्ट लक्षण ट्राइएज और रीयल-टाइम क्लिनिक रूटिंग',
  'nav.split': 'लाइव स्प्लिट सिंक', 'nav.patient': 'मरीज़ ऐप', 'nav.clinic': 'क्लिनिक पोर्टल', 'nav.nearby': 'नज़दीकी देखभाल', 'nav.medicines': 'दवाइयाँ', 'nav.settings': 'सेटिंग्स',
  'settings.title': 'सेटिंग्स', 'settings.language': 'वेबसाइट भाषा', 'settings.languageHint': 'भाषा चुनें, या वॉयस से स्वतः पहचान होने दें।', 'settings.autoDetect': 'वॉयस से भाषा स्वतः पहचानें', 'settings.autoDetectHint': 'जब आप बोलेंगे, PRAANA भाषा पहचानकर वेबसाइट बदल देगा।', 'settings.close': 'बंद करें',
  'pipeline.voice': 'स्थानीय भाषा वॉयस इनटेक', 'pipeline.voiceD': 'अपनी भाषा में बोलें', 'pipeline.analysis': 'ध्वनि + NLP विश्लेषण', 'pipeline.analysisD': 'संकट और लक्षण पहचान', 'pipeline.triage': 'स्वचालित ट्राइएज इंजन', 'pipeline.triageD': 'गंभीर / तत्काल / सामान्य', 'pipeline.routing': 'क्लिनिक और EMS रूटिंग', 'pipeline.routingD': 'पोर्टल + 2G SMS + लाइव GPS',
  'patient.title': 'मरीज़ वॉयस ऐप', 'patient.subtitle': 'बिना मेनू, अपनी भाषा में बोलें और मार्गदर्शन सुनें', 'patient.rural': 'ग्रामीण PHC', 'patient.urban': 'शहरी EMS',
  'patient.scenarios': 'तुरंत परिदृश्य डेमो (क्लिक करें)', 'patient.s1t': '1. ग्रामीण मज़दूर', 'patient.s1d': 'अचानक सांस की तकलीफ़ → PHC + SMS अलर्ट', 'patient.s2t': '2. शहरी बुज़ुर्ग', 'patient.s2d': 'सीने में दर्द → 108 EMS + लाइव GPS', 'patient.s3t': '3. सामान्य बुखार', 'patient.s3d': 'हल्का बुखार → घर पर देखभाल + 24 घंटे फॉलो-अप',
  'patient.tapSpeak': 'बोलने के लिए दबाएँ', 'patient.stop': 'रोकें', 'patient.listening': 'सुन रहा है... आवाज़ और संकट का विश्लेषण हो रहा है।', 'patient.speakNaturally': 'अपनी भाषा में स्वाभाविक रूप से बोलें। पढ़ने की ज़रूरत नहीं।', 'patient.detectedLang': 'पहचानी गई भाषा',
  'patient.breath': 'सांस की तकलीफ़', 'patient.cough': 'खाँसी', 'patient.strain': 'आवाज़ का तनाव', 'patient.captured': 'रिकॉर्ड की गई आवाज़ / इनपुट', 'patient.placeholder': 'लक्षण बोलें या लिखें...', 'patient.triage': 'ट्राइएज',
  'patient.priority': 'प्राथमिकता', 'patient.clinicStatus': 'क्लिनिक स्थिति:', 'patient.guidance': 'बोला गया ऑडियो मार्गदर्शन', 'patient.play': 'आवाज़ चलाएँ', 'patient.stopAudio': 'आवाज़ रोकें',
  'patient.routedTo': 'भेजा गया', 'patient.eta': 'ETA', 'patient.mins': 'मिनट', 'patient.presynced': 'पहले से भेजा गया', 'patient.gps': 'लाइव GPS भेजा गया', 'patient.followup': 'स्वचालित फॉलो-अप', 'patient.clinicUpdate': 'क्लिनिक अपडेट:', 'patient.disclaimer': 'चिकित्सा अस्वीकरण: यह केवल स्वचालित ट्राइएज है, औपचारिक चिकित्सा निदान नहीं।',
  'nearby.title': 'नज़दीकी अस्पताल, क्लिनिक और फ़ार्मेसी', 'nearby.subtitle': 'घर के पास देखभाल नेटवर्क — दूरी, सुविधा और एक-टैप रूटिंग', 'nearby.rural': 'ग्रामीण नेटवर्क', 'nearby.urban': 'शहरी नेटवर्क', 'nearby.useLocation': 'मेरा स्थान उपयोग करें', 'nearby.refreshGps': 'GPS रीफ्रेश करें', 'nearby.homeLocked': 'घर/GPS लॉक • ', 'nearby.homeApprox': 'घर का स्थान (GPS लॉक करें) • ',
  'nearby.nearestHome': 'घर से सबसे नज़दीक', 'nearby.hospital': 'अस्पताल', 'nearby.clinic': 'क्लिनिक', 'nearby.pharmacy': 'फ़ार्मेसी', 'nearby.network': 'नेटवर्क सारांश', 'nearby.locations': 'स्थान', 'nearby.open24': '24×7 खुले', 'nearby.nearest': 'सबसे नज़दीक',
  'nearby.search': 'अस्पताल, क्लिनिक, फ़ार्मेसी या सेवा खोजें...', 'nearby.sortNearest': 'सबसे नज़दीक पहले', 'nearby.sortCap': 'उच्चतम क्षमता', 'nearby.all': 'सभी', 'nearby.hospitals': 'अस्पताल', 'nearby.clinics': 'क्लिनिक', 'nearby.pharmacies': 'फ़ार्मेसी और मेडिकल दुकान', 'nearby.ambulance': 'एम्बुलेंस', 'nearby.open247': '24×7 खुला',
  'nearby.fromHome': 'घर से', 'nearby.routeHere': 'मरीज़ को यहाँ भेजें', 'nearby.routed': 'भेजा और अलर्ट किया', 'nearby.call': 'कॉल करें', 'nearby.openMeds': 'दवाइयाँ खोलें', 'nearby.beds': 'बेड', 'nearby.medsAvail': 'दवाइयाँ उपलब्ध', 'nearby.delivery': 'डिलीवरी', 'nearby.details': 'विवरण देखें', 'nearby.noMatch': 'कोई परिणाम नहीं मिला।', 'nearby.demo': 'दूरी आपके घर/GPS से Haversine द्वारा निकाली गई है।',
  'med.title': 'दवाई उपलब्धता और फ़ार्मेसी', 'med.subtitle': 'दवाइयाँ खोजें, उपलब्धता देखें, पिकअप या होम डिलीवरी माँगें', 'med.search': 'दवाई या जेनरिक नाम खोजें...', 'med.allCats': 'सभी श्रेणियाँ', 'med.inStock': 'उपलब्ध', 'med.out': 'खत्म', 'med.add': 'जोड़ें', 'med.rx': 'पर्ची चाहिए', 'med.otc': 'बिना पर्ची',
  'med.selectPharmacy': 'फ़ार्मेसी / मेडिकल दुकान चुनें', 'med.pickup': 'पिकअप', 'med.homeDelivery': 'होम डिलीवरी', 'med.cart': 'कार्ट', 'med.cartEmpty': 'फ़ार्मेसी से माँगने के लिए दवाइयाँ जोड़ें।', 'med.total': 'कुल', 'med.request': 'अनुरोध', 'med.from': 'से', 'med.recent': 'हाल के दवा अनुरोध', 'med.noOrders': 'अभी कोई दवा अनुरोध नहीं।', 'med.demo': 'डेमो मात्र। पर्ची वाली दवाओं के लिए डॉक्टर की मंज़ूरी आवश्यक है।',
};

const mk = (base: Dict, o: Partial<Dict>): Dict => ({ ...base, ...o } as Dict);

const ta: Dict = mk(en, {
  'app.tag': 'உள்ளூர் மொழி குரல் முதல் அறிகுறி மதிப்பீடு மற்றும் நேரடி மருத்துவமனை வழிமாற்றம்',
  'nav.split': 'நேரடி பார்வை', 'nav.patient': 'நோயாளர் செயலி', 'nav.clinic': 'மருத்துவமனை போர்டல்', 'nav.nearby': 'அருகிலுள்ள பராமரிப்பு', 'nav.medicines': 'மருந்துகள்', 'nav.settings': 'அமைப்புகள்',
  'settings.title': 'அமைப்புகள்', 'settings.language': 'இணையதள மொழி', 'settings.languageHint': 'மொழியைத் தேர்ந்தெடுக்கவும் அல்லது குரல் மூலம் கண்டறியவும்.', 'settings.autoDetect': 'குரலில் இருந்து மொழியை கண்டறி', 'settings.close': 'மூடு',
  'patient.title': 'நோயாளர் குரல் செயலி', 'patient.subtitle': 'உங்கள் மொழியில் பேசுங்கள், வழிகாட்டலை கேளுங்கள்', 'patient.tapSpeak': 'பேச அழுத்தவும்', 'patient.stop': 'நிறுத்து', 'patient.listening': 'கேட்கிறது... குரல் மற்றும் அழுத்தம் பகுப்பாய்வு.', 'patient.speakNaturally': 'உங்கள் மொழியில் இயல்பாக பேசுங்கள்.', 'patient.detectedLang': 'கண்டறிந்த மொழி',
  'patient.triage': 'மதிப்பீடு', 'patient.priority': 'முன்னுரிமை', 'patient.routedTo': 'அனுப்பப்பட்டது', 'patient.followup': 'தானியங்கி பின்தொடர்தல்', 'patient.play': 'குரல் இயக்கு', 'patient.stopAudio': 'நிறுத்து',
  'nearby.title': 'அருகிலுள்ள மருத்துவமனைகள், கிளினிக்குகள் & மருந்தகங்கள்', 'nearby.useLocation': 'என் இருப்பிடத்தை பயன்படுத்து', 'nearby.search': 'மருத்துவமனை, கிளினிக், மருந்தகம் தேடுங்கள்...', 'nearby.all': 'அனைத்தும்', 'nearby.hospitals': 'மருத்துவமனைகள்', 'nearby.clinics': 'கிளினிக்குகள்', 'nearby.pharmacies': 'மருந்தகங்கள்', 'nearby.fromHome': 'வீட்டிலிருந்து', 'nearby.routeHere': 'இங்கே அனுப்பு', 'nearby.call': 'அழை', 'nearby.openMeds': 'மருந்துகள் திற',
  'med.title': 'மருந்து அணுகல் & மருந்தகம்', 'med.subtitle': 'மருந்துகளை கண்டுபிடித்து ஆர்டர் செய்யுங்கள்', 'med.search': 'மருந்து தேடுங்கள்...', 'med.add': 'சேர்', 'med.cart': 'கூடை', 'med.total': 'மொத்தம்', 'med.pickup': 'எடுத்துக்கொள்', 'med.homeDelivery': 'வீட்டு டெலிவரி',
});

const kn: Dict = mk(en, {
  'app.tag': 'ಸ್ಥಳೀಯ ಭಾಷೆ ಧ್ವನಿ-ಮೊದಲ ರೋಗಲಕ್ಷಣ ಟ್ರಯಾಜ್ ಮತ್ತು ನೇರ ಕ್ಲಿನಿಕ್ ರೂಟಿಂಗ್',
  'nav.split': 'ಲೈವ್ ವೀಕ್ಷಣೆ', 'nav.patient': 'ರೋಗಿ ಅಪ್ಲಿಕೇಶನ್', 'nav.clinic': 'ಕ್ಲಿನಿಕ್ ಪೋರ್ಟಲ್', 'nav.nearby': 'ಹತ್ತಿರದ ಆರೈಕೆ', 'nav.medicines': 'ಔಷಧಿಗಳು', 'nav.settings': 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
  'settings.title': 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು', 'settings.language': 'ವೆಬ್‌ಸೈಟ್ ಭಾಷೆ', 'settings.autoDetect': 'ಧ್ವನಿಯಿಂದ ಭಾಷೆ ಪತ್ತೆಮಾಡಿ', 'settings.close': 'ಮುಚ್ಚಿ',
  'patient.title': 'ರೋಗಿ ಧ್ವನಿ ಅಪ್ಲಿಕೇಶನ್', 'patient.subtitle': 'ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ ಮಾತನಾಡಿ ಮತ್ತು ಮಾರ್ಗದರ್ಶನ ಪಡೆಯಿರಿ', 'patient.tapSpeak': 'ಮಾತನಾಡಲು ಒತ್ತಿ', 'patient.stop': 'ನಿಲ್ಲಿಸಿ', 'patient.listening': 'ಕೇಳುತ್ತಿದೆ... ಧ್ವನಿ ವಿಶ್ಲೇಷಣೆ ನಡೆಯುತ್ತಿದೆ.', 'patient.detectedLang': 'ಪತ್ತೆಯಾದ ಭಾಷೆ',
  'patient.triage': 'ಟ್ರಯಾಜ್', 'patient.priority': 'ಆದ್ಯತೆ', 'patient.routedTo': 'ಕಳುಹಿಸಲಾಗಿದೆ', 'patient.followup': 'ಸ್ವಯಂಚಾಲಿತ ಅನುಸರಣೆ', 'patient.play': 'ಧ್ವನಿ ಪ್ಲೇ', 'patient.stopAudio': 'ನಿಲ್ಲಿಸಿ',
  'nearby.title': 'ಹತ್ತಿರದ ಆಸ್ಪತ್ರೆಗಳು, ಕ್ಲಿನಿಕ್‌ಗಳು ಮತ್ತು ಫಾರ್ಮಸಿಗಳು', 'nearby.useLocation': 'ನನ್ನ ಸ್ಥಳ ಬಳಸಿ', 'nearby.search': 'ಆಸ್ಪತ್ರೆ, ಕ್ಲಿನಿಕ್, ಫಾರ್ಮಸಿ ಹುಡುಕಿ...', 'nearby.all': 'ಎಲ್ಲಾ', 'nearby.hospitals': 'ಆಸ್ಪತ್ರೆಗಳು', 'nearby.clinics': 'ಕ್ಲಿನಿಕ್‌ಗಳು', 'nearby.pharmacies': 'ಫಾರ್ಮಸಿಗಳು', 'nearby.fromHome': 'ಮನೆಯಿಂದ', 'nearby.routeHere': 'ಇಲ್ಲಿಗೆ ಕಳುಹಿಸಿ', 'nearby.call': 'ಕರೆ', 'nearby.openMeds': 'ಔಷಧಿ ತೆರೆಯಿರಿ',
  'med.title': 'ಔಷಧಿ ಪ್ರವೇಶ ಮತ್ತು ಫಾರ್ಮಸಿ', 'med.search': 'ಔಷಧಿ ಹುಡುಕಿ...', 'med.add': 'ಸೇರಿಸಿ', 'med.cart': 'ಕಾರ್ಟ್', 'med.total': 'ಒಟ್ಟು', 'med.pickup': 'ಪಿಕಪ್', 'med.homeDelivery': 'ಮನೆ ವಿತರಣೆ',
});

const te: Dict = mk(en, {
  'app.tag': 'స్థానిక భాష వాయిస్-ఫస్ట్ లక్షణ ట్రయాజ్ మరియు రియల్-టైమ్ క్లినిక్ రూటింగ్',
  'nav.split': 'లైవ్ వీక్షణ', 'nav.patient': 'రోగి యాప్', 'nav.clinic': 'క్లినిక్ పోర్టల్', 'nav.nearby': 'సమీప సంరక్షణ', 'nav.medicines': 'మందులు', 'nav.settings': 'సెట్టింగ్‌లు',
  'settings.title': 'సెట్టింగ్‌లు', 'settings.language': 'వెబ్‌సైట్ భాష', 'settings.autoDetect': 'వాయిస్ నుండి భాష గుర్తించు', 'settings.close': 'మూసివేయి',
  'patient.title': 'రోగి వాయిస్ యాప్', 'patient.subtitle': 'మీ భాషలో మాట్లాడండి, మార్గదర్శకం పొందండి', 'patient.tapSpeak': 'మాట్లాడటానికి నొక్కండి', 'patient.stop': 'ఆపు', 'patient.listening': 'వింటోంది... విశ్లేషణ జరుగుతోంది.', 'patient.detectedLang': 'గుర్తించిన భాష',
  'patient.triage': 'ట్రయాజ్', 'patient.priority': 'ప్రాధాన్యత', 'patient.routedTo': 'పంపబడింది', 'patient.followup': 'ఆటో ఫాలో-అప్', 'patient.play': 'వాయిస్ ప్లే', 'patient.stopAudio': 'ఆపు',
  'nearby.title': 'సమీప ఆసుపత్రులు, క్లినిక్‌లు & ఫార్మసీలు', 'nearby.useLocation': 'నా స్థానం ఉపయోగించు', 'nearby.search': 'ఆసుపత్రి, క్లినిక్, ఫార్మసీ వెతకండి...', 'nearby.all': 'అన్నీ', 'nearby.hospitals': 'ఆసుపత్రులు', 'nearby.clinics': 'క్లినిక్‌లు', 'nearby.pharmacies': 'ఫార్మసీలు', 'nearby.fromHome': 'ఇంటి నుండి', 'nearby.routeHere': 'ఇక్కడికి పంపండి', 'nearby.call': 'కాల్', 'nearby.openMeds': 'మందులు తెరువు',
  'med.title': 'మందుల యాక్సెస్ & ఫార్మసీ', 'med.search': 'మందు వెతకండి...', 'med.add': 'జోడించు', 'med.cart': 'కార్ట్', 'med.total': 'మొత్తం', 'med.pickup': 'పికప్', 'med.homeDelivery': 'హోమ్ డెలివరీ',
});

const bn: Dict = mk(en, {
  'app.tag': 'স্থানীয় ভাষা ভয়েস-ফার্স্ট উপসর্গ ট্রাইএজ এবং রিয়েল-টাইম ক্লিনিক রাউটিং',
  'nav.split': 'লাইভ ভিউ', 'nav.patient': 'রোগী অ্যাপ', 'nav.clinic': 'ক্লিনিক পোর্টাল', 'nav.nearby': 'কাছাকাছি সেবা', 'nav.medicines': 'ওষুধ', 'nav.settings': 'সেটিংস',
  'settings.title': 'সেটিংস', 'settings.language': 'ওয়েবসাইট ভাষা', 'settings.autoDetect': 'ভয়েস থেকে ভাষা শনাক্ত করুন', 'settings.close': 'বন্ধ করুন',
  'patient.title': 'রোগী ভয়েস অ্যাপ', 'patient.subtitle': 'আপনার ভাষায় বলুন এবং নির্দেশনা পান', 'patient.tapSpeak': 'বলতে চাপুন', 'patient.stop': 'থামুন', 'patient.listening': 'শুনছে... বিশ্লেষণ চলছে।', 'patient.detectedLang': 'শনাক্ত করা ভাষা',
  'patient.triage': 'ট্রাইএজ', 'patient.priority': 'অগ্রাধিকার', 'patient.routedTo': 'পাঠানো হয়েছে', 'patient.followup': 'স্বয়ংক্রিয় ফলো-আপ', 'patient.play': 'ভয়েস চালান', 'patient.stopAudio': 'থামান',
  'nearby.title': 'কাছাকাছি হাসপাতাল, ক্লিনিক ও ফার্মেসি', 'nearby.useLocation': 'আমার অবস্থান ব্যবহার করুন', 'nearby.search': 'হাসপাতাল, ক্লিনিক, ফার্মেসি খুঁজুন...', 'nearby.all': 'সব', 'nearby.hospitals': 'হাসপাতাল', 'nearby.clinics': 'ক্লিনিক', 'nearby.pharmacies': 'ফার্মেসি', 'nearby.fromHome': 'বাড়ি থেকে', 'nearby.routeHere': 'এখানে পাঠান', 'nearby.call': 'কল', 'nearby.openMeds': 'ওষুধ খুলুন',
  'med.title': 'ওষুধ অ্যাক্সেস ও ফার্মেসি', 'med.search': 'ওষুধ খুঁজুন...', 'med.add': 'যোগ করুন', 'med.cart': 'কার্ট', 'med.total': 'মোট', 'med.pickup': 'পিকআপ', 'med.homeDelivery': 'হোম ডেলিভারি',
});

const mr: Dict = mk(en, {
  'app.tag': 'स्थानिक भाषा व्हॉइस-फर्स्ट लक्षण ट्रायाज आणि रिअल-टाइम क्लिनिक रूटिंग',
  'nav.split': 'लाइव्ह दृश्य', 'nav.patient': 'रुग्ण अॅप', 'nav.clinic': 'क्लिनिक पोर्टल', 'nav.nearby': 'जवळची काळजी', 'nav.medicines': 'औषधे', 'nav.settings': 'सेटिंग्ज',
  'settings.title': 'सेटिंग्ज', 'settings.language': 'वेबसाइट भाषा', 'settings.autoDetect': 'व्हॉइसवरून भाषा ओळखा', 'settings.close': 'बंद करा',
  'patient.title': 'रुग्ण व्हॉइस अॅप', 'patient.subtitle': 'तुमच्या भाषेत बोला आणि मार्गदर्शन मिळवा', 'patient.tapSpeak': 'बोलण्यासाठी दाबा', 'patient.stop': 'थांबा', 'patient.listening': 'ऐकत आहे... विश्लेषण सुरू आहे.', 'patient.detectedLang': 'ओळखलेली भाषा',
  'patient.triage': 'ट्रायाज', 'patient.priority': 'प्राधान्य', 'patient.routedTo': 'पाठवले', 'patient.followup': 'स्वयंचलित फॉलो-अप', 'patient.play': 'आवाज चालवा', 'patient.stopAudio': 'थांबवा',
  'nearby.title': 'जवळची रुग्णालये, क्लिनिक आणि फार्मसी', 'nearby.useLocation': 'माझे स्थान वापरा', 'nearby.search': 'रुग्णालय, क्लिनिक, फार्मसी शोधा...', 'nearby.all': 'सर्व', 'nearby.hospitals': 'रुग्णालये', 'nearby.clinics': 'क्लिनिक', 'nearby.pharmacies': 'फार्मसी', 'nearby.fromHome': 'घरापासून', 'nearby.routeHere': 'इथे पाठवा', 'nearby.call': 'कॉल', 'nearby.openMeds': 'औषधे उघडा',
  'med.title': 'औषध प्रवेश आणि फार्मसी', 'med.search': 'औषध शोधा...', 'med.add': 'जोडा', 'med.cart': 'कार्ट', 'med.total': 'एकूण', 'med.pickup': 'पिकअप', 'med.homeDelivery': 'होम डिलिव्हरी',
});

export const translations: Record<UiLanguage, Dict> = { en, hi, ta, kn, te, bn, mr };

export function detectLanguageFromText(text: string): UiLanguage | null {
  const t = text.trim();
  if (!t) return null;
  const scripts: { lang: UiLanguage; re: RegExp }[] = [
    { lang: 'hi', re: /[\u0900-\u097F]/ }, // Devanagari - also used by Marathi; disambiguate below
    { lang: 'ta', re: /[\u0B80-\u0BFF]/ },
    { lang: 'te', re: /[\u0C00-\u0C7F]/ },
    { lang: 'kn', re: /[\u0C80-\u0CFF]/ },
    { lang: 'bn', re: /[\u0980-\u09FF]/ },
  ];
  for (const s of scripts) {
    if (s.re.test(t)) {
      if (s.lang === 'hi') {
        // Marathi-specific chars/words heuristic
        if (/[\u0933]|आहे|नाही|खूप|काय/.test(t)) return 'mr';
        return 'hi';
      }
      return s.lang;
    }
  }
  // Latin script: English is the default. Only switch to an Indian language
  // when there is strong, unambiguous transliterated evidence (whole words).
  if (/[a-zA-Z]/.test(t)) {
    const lower = t.toLowerCase();
    const has = (w: string) => new RegExp(`\\b${w}\\b`).test(lower);

    const englishWords = [
      'i', 'my', 'me', 'the', 'and', 'is', 'are', 'was', 'have', 'has', 'feel', 'feeling',
      'pain', 'chest', 'breath', 'breathing', 'cough', 'coughing', 'fever', 'doctor', 'sir',
      'help', 'hospital', 'medicine', 'difficulty', 'suddenly', 'while', 'very', 'severe',
      'since', 'days', 'hours', 'blood', 'head', 'stomach', 'vomit', 'work', 'farm', 'speak',
    ];
    const englishScore = englishWords.filter(has).length;

    const translit: Record<Exclude<UiLanguage, 'en'>, string[]> = {
      hi: ['saans', 'dard', 'bukhar', 'khansi', 'seene', 'mujhe', 'hai', 'teek'],
      ta: ['vali', 'irumal', 'moochu', 'nenju', 'kaay', 'suzhu'],
      kn: ['novu', 'usiru', 'kemmu', 'jwara', 'nanna', 'hennu'],
      te: ['noppi', 'daggu', 'jwaram', 'oopiri', 'nenu', 'chala'],
      bn: ['byatha', 'kashi', 'jor', 'shash', 'amake', 'khub'],
      mr: ['dukhat', 'khokla', 'taap', 'shwas', 'mala', 'ahe'],
    };
    let bestLang: UiLanguage = 'en';
    let bestScore = 0;
    (Object.keys(translit) as Array<Exclude<UiLanguage, 'en'>>).forEach((lang) => {
      const s = translit[lang].filter(has).length;
      if (s > bestScore) { bestScore = s; bestLang = lang; }
    });
    // Require at least 2 whole-word matches AND more evidence than English.
    return bestScore >= 2 && bestScore > englishScore ? bestLang : 'en';
  }
  return null;
}
