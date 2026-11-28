import type { DialectCode, DialectConfig } from '../types';

export const DIALECTS: Record<DialectCode, DialectConfig> = {
  'hi-IN': {
    code: 'hi-IN',
    label: 'Hindi',
    nativeName: 'हिन्दी',
    region: 'North & Central India',
    samples: {
      ruralRespiratory: {
        native: 'अरे डॉक्टर साहब, खेत में काम करते वक्त अचानक सांस फूलने लगी है, बहुत जोर से खांसी आ रही है और सीने में जकड़न लग रही है।',
        transliteration: 'Are doctor sahab, khet mein kaam karte waqt achanak saans phoolne lagi hai, bahut zor se khansi aa rahi hai aur seene mein jakdan lag rahi hai.',
        english: 'Doctor, while working in the field I suddenly developed severe difficulty breathing, heavy coughing, and tightness in my chest.',
      },
      urbanCardiac: {
        native: 'मेरे सीने में बाईं तरफ अचानक तेज दर्द और दबाव महसूस हो रहा है, बायां हाथ भी सुन्न लग रहा है और पसीना आ रहा है।',
        transliteration: 'Mere seene mein baayein taraf achanak tez dard aur dabaav mehsoos ho raha hai, baayan haath bhi sunn lag raha hai aur paseena aa raha hai.',
        english: 'I am feeling sudden severe pain and pressure on the left side of my chest, my left arm feels numb, and I am sweating.',
      },
      routineFever: {
        native: 'कल रात से हल्का बुखार और गले में खराश है, लेकिन सांस लेने में कोई दिक्कत नहीं है।',
        transliteration: 'Kal raat se halka bukhar aur gale mein kharash hai, lekin saans lene mein koi dikkat nahi hai.',
        english: 'I have had a mild fever and sore throat since last night, but no trouble breathing.',
      },
    },
    guidance: {
      CRITICAL: {
        native: 'शांत रहें और तुरंत बैठ जाएं। कोई भी मेहनत न करें। एम्बुलेंस 108 को आपकी लाइव लोकेशन भेज दी गई है और मदद रास्ते में है।',
        english: 'Stay calm and sit down immediately. Do not exert yourself. Emergency ambulance 108 has received your live location and is on the way.',
        steps: [
          'आराम से बैठ जाएं और कसकर बंधे कपड़े ढीले कर लें (Sit comfortably and loosen tight clothing)',
          'अकेले चलकर जाने की कोशिश न करें (Do not try to walk or drive yourself)',
          'एम्बुलेंस 108 को लोकेशन भेज दी गई है — फोन चालू रखें (Location sent to 108 EMS — keep phone active)',
        ],
      },
      URGENT: {
        native: 'तुरंत नजदीकी प्राथमिक स्वास्थ्य केंद्र (PHC) जाएं। आपकी रिपोर्ट डॉक्टर को पहले ही भेज दी गई है ताकि आपको इंतजार न करना पड़े।',
        english: 'Go to the nearest Primary Health Center (PHC) immediately. Your triage summary has been pre-synced with the doctor so you can be seen right away.',
        steps: [
          'सीधे बैठें और धीरे-धीरे सांस लेने की कोशिश करें (Sit upright and breathe slowly)',
          'परिवार के किसी सदस्य के साथ नजदीकी PHC जाएं (Have a family member accompany you to the PHC)',
          'डॉक्टर को SMS और पोर्टल से अलर्ट मिल चुका है (Doctor alerted via SMS & PHC portal)',
        ],
      },
      ROUTINE: {
        native: 'चिंता न करें। गुनगुना पानी पिएं और आराम करें। कल सुबह आपकी भाषा में एक ऑटोमैटिक फॉलो-अप कॉल आएगी।',
        english: 'No emergency signs detected. Drink warm fluids and rest. You will receive an automated voice check-in call tomorrow morning.',
        steps: [
          'पर्याप्त पानी और गुनगुना तरल पदार्थ लें (Stay hydrated with warm fluids)',
          'अगर सांस फूलने लगे तो तुरंत दोबारा बोलें (Re-check immediately if breathing worsens)',
          '24 घंटे बाद ऑटोमैटिक वॉयस फॉलो-अप शेड्यूल किया गया (Automated 24h voice follow-up scheduled)',
        ],
      },
    },
  },
  'ta-IN': {
    code: 'ta-IN',
    label: 'Tamil',
    nativeName: 'தமிழ்',
    region: 'Tamil Nadu',
    samples: {
      ruralRespiratory: {
        native: 'ஐயா, வயலில் வேலை செய்யும்போது திடீரென்று மூச்சு விட முடியவில்லை, தொடர்ந்து இருமல் வருகிறது.',
        transliteration: 'Aiya, vayalil velai seiyumbothu thideerendru moochu vida mudiyavillai, thodarndhu irumal varugirathu.',
        english: 'Sir, while working in the field I suddenly cannot breathe properly and have continuous coughing.',
      },
      urbanCardiac: {
        native: 'என் நெஞ்சின் இடது பக்கத்தில் திடீரென கடுமையான வலி மற்றும் இறுக்கம் உள்ளது, வியர்க்கிறது.',
        transliteration: 'En nenjin idathu pakkathil thideerena kadumaiyana vali matrum irukkam ullathu, viyarkkirathu.',
        english: 'I have sudden severe pain and tightness on the left side of my chest and I am sweating.',
      },
      routineFever: {
        native: 'நேற்று இரவு முதல் லேசான காய்ச்சல் மற்றும் தொண்டை வலி உள்ளது.',
        transliteration: 'Netru iravu muthal lesana kaaichal matrum thondai vali ullathu.',
        english: 'I have had a mild fever and throat pain since last night.',
      },
    },
    guidance: {
      CRITICAL: {
        native: 'அமைதியாக உட்காரவும். நகர வேண்டாம். 108 ஆம்புலன்ஸ் உங்கள் இருப்பிடத்திற்கு அனுப்பப்பட்டுள்ளது.',
        english: 'Sit down calmly. Do not move around. 108 Ambulance has been dispatched to your live location.',
        steps: [
          'உடனடியாக உட்கார்ந்து இறுக்கமான உடைகளைத் தளர்த்தவும் (Sit down and loosen tight clothing)',
          'நடக்க முயற்சிக்க வேண்டாம் (Do not attempt to walk)',
          'அவசர உதவிக்குழுவிற்கு GPS தகவல் அனுப்பப்பட்டது (GPS transmitted to emergency responders)',
        ],
      },
      URGENT: {
        native: 'உடனடியாக அருகிலுள்ள ஆரம்ப சுகாதார நிலையத்திற்கு (PHC) செல்லவும். மருத்துவர் தயாராக உள்ளார்.',
        english: 'Proceed immediately to the nearest Primary Health Center (PHC). The doctor has been alerted.',
        steps: [
          'நேராக உட்கார்ந்து ஓய்வெடுக்கவும் (Sit upright)',
          'அருகிலுள்ள PHC-க்கு உடனடியாகச் செல்லவும் (Go to nearest PHC immediately)',
          'மருத்துவருக்கு உங்கள் தகவல் முன்கூட்டியே அனுப்பப்பட்டது (Summary pre-synced with clinic)',
        ],
      },
      ROUTINE: {
        native: 'பயப்பட வேண்டாம். வெந்நீர் குடித்து ஓய்வெடுக்கவும். நாளை காலை மீண்டும் அழைப்பு வரும்.',
        english: 'Do not worry. Drink warm water and rest. A follow-up voice call is scheduled for tomorrow morning.',
        steps: [
          'சூடான நீர் குடிக்கவும் (Drink warm water)',
          'ஓய்வெடுக்கவும் (Take rest)',
          '24 மணி நேரத்தில் தானியங்கி பின்தொடர்தல் அழைப்பு (24h automated follow-up scheduled)',
        ],
      },
    },
  },
  'kn-IN': {
    code: 'kn-IN',
    label: 'Kannada',
    nativeName: 'ಕನ್ನಡ',
    region: 'Karnataka',
    samples: {
      ruralRespiratory: {
        native: 'ಸಾರ್, ಹೊಲದಲ್ಲಿ ಕೆಲಸ ಮಾಡುವಾಗ ಇದ್ದಕ್ಕಿದ್ದಂತೆ ಉಸಿರಾಡಲು ಕಷ್ಟವಾಗುತ್ತಿದೆ ಮತ್ತು ಜೋರಾಗಿ ಕೆಮ್ಮು ಬರುತ್ತಿದೆ.',
        transliteration: 'Sir, holadalli kelasa maaduvaga iddakkiddante usiraadalu kashtavaaguttide mattu jooraagi kemmu baruttide.',
        english: 'Sir, while working in the farm I suddenly have difficulty breathing and severe coughing.',
      },
      urbanCardiac: {
        native: 'ನನ್ನ ಎದೆಯ ಎಡಭಾಗದಲ್ಲಿ ಇದ್ದಕ್ಕಿದ್ದಂತೆ ತೀವ್ರ ನೋವು ಮತ್ತು ಬಿಗಿತ ಕಾಣಿಸಿಕೊಂಡಿದೆ, ಬೆವರು ಬರುತ್ತಿದೆ.',
        transliteration: 'Nanna edeya edabhagadalli iddakkiddante teevra novu mattu bigita kaanisikondide, bevaru baruttide.',
        english: 'I have sudden severe pain and tightness on the left side of my chest, along with sweating.',
      },
      routineFever: {
        native: 'ನಿನ್ನೆ ರಾತ್ರಿಯಿಂದ ಸ್ವಲ್ಪ ಜ್ವರ ಮತ್ತು ಗಂಟಲು ನೋವು ಇದೆ.',
        transliteration: 'Ninne raatriyinda swalpa jwara mattu gantalu novu ide.',
        english: 'I have mild fever and sore throat since last night.',
      },
    },
    guidance: {
      CRITICAL: {
        native: 'ಶಾಂತವಾಗಿ ಕುಳಿತುಕೊಳ್ಳಿ. ನಡೆಯಬೇಡಿ. 108 ಆಂಬ್ಯುಲೆನ್ಸ್ ನಿಮ್ಮ ಸ್ಥಳಕ್ಕೆ ಬರುತ್ತಿದೆ.',
        english: 'Sit down calmly. Do not walk. 108 Ambulance has been dispatched to your live location.',
        steps: [
          'ತಕ್ಷಣ ಕುಳಿತುಕೊಳ್ಳಿ ಮತ್ತು ಬಿಗಿಯಾದ ಬಟ್ಟೆ ಸಡಿಲಗೊಳಿಸಿ (Sit immediately and loosen tight clothes)',
          '108 ತುರ್ತು ಸೇವೆಗೆ ಲೈವ್ ಲೊಕೇಶನ್ ಕಳುಹಿಸಲಾಗಿದೆ (Live location sent to 108 EMS)',
          'ಸಹಾಯ ಬರುವವರೆಗೆ ಫೋನ್ ಆನ್ ಇರಲಿ (Keep phone on until help arrives)',
        ],
      },
      URGENT: {
        native: 'ತಕ್ಷಣ ಹತ್ತಿರದ ಪ್ರಾಥಮಿಕ ಆರೋಗ್ಯ ಕೇಂದ್ರಕ್ಕೆ (PHC) ಹೋಗಿ. ವೈದ್ಯರಿಗೆ ಈಗಾಗಲೇ ಮಾಹಿತಿ ನೀಡಲಾಗಿದೆ.',
        english: 'Go to the nearest Primary Health Center (PHC) immediately. The doctor has already been notified.',
        steps: [
          'ನೇರವಾಗಿ ಕುಳಿತುಕೊಳ್ಳಿ (Sit upright)',
          'ಹತ್ತಿರದ PHC ಗೆ ತಕ್ಷಣ ತೆರಳಿ (Go to nearest PHC immediately)',
          'ವೈದ್ಯರಿಗೆ SMS ಮತ್ತು ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಮೂಲಕ ಮಾಹಿತಿ ತಲುಪಿದೆ (Doctor alerted via SMS & portal)',
        ],
      },
      ROUTINE: {
        native: 'ಗಾಬರಿಯಾಗಬೇಡಿ. ಬಿಸಿ ನೀರು ಕುಡಿದು ವಿಶ್ರಾಂತಿ ಪಡೆಯಿರಿ. ನಾಳೆ ಬೆಳಿಗ್ಗೆ ಫಾಲೋ-ಅಪ್ ಕರೆ ಬರುತ್ತದೆ.',
        english: 'Do not panic. Drink warm water and rest. An automated follow-up call will arrive tomorrow.',
        steps: [
          'ಬಿಸಿ ನೀರು ಮತ್ತು ವಿಶ್ರಾಂತಿ (Warm fluids & rest)',
          'ರೋಗಲಕ್ಷಣ ಹೆಚ್ಚಾದರೆ ಮತ್ತೆ ಪರೀಕ್ಷಿಸಿ (Re-check if symptoms worsen)',
          '24 ಗಂಟೆಗಳ ಫಾಲೋ-ಅಪ್ ನಿಗದಿಯಾಗಿದೆ (24h follow-up scheduled)',
        ],
      },
    },
  },
  'te-IN': {
    code: 'te-IN',
    label: 'Telugu',
    nativeName: 'తెలుగు',
    region: 'Andhra Pradesh & Telangana',
    samples: {
      ruralRespiratory: {
        native: 'డాక్టర్ గారు, పొలంలో పని చేస్తుంటే అకస్మాత్తుగా ఊపిరి ఆడటం లేదు, దగ్గు ఎక్కువగా వస్తోంది.',
        transliteration: 'Doctor garu, polamlo pani chestunte akasmatthuga oopiri adatam ledu, daggu ekkuvaga vastondi.',
        english: 'Doctor, while working in the field I suddenly cannot breathe and am coughing heavily.',
      },
      urbanCardiac: {
        native: 'నా ఛాతీ ఎడమ వైపు అకస్మాత్తుగా తీవ్రమైన నొప్పి మరియు బిగుతుగా ఉంది, చెమటలు పడుతున్నాయి.',
        transliteration: 'Naa chhaati edama vaipu akasmatthuga teevramaina noppi mariyu bigutuga undi, chematalu padutunnayi.',
        english: 'I have sudden severe pain and tightness in the left side of my chest and I am sweating.',
      },
      routineFever: {
        native: 'నిన్న రాత్రి నుండి కొంచెం జ్వరం, గొంతు నొప్పిగా ఉంది.',
        transliteration: 'Ninna raatri nundi konchem jwaram, gontu noppiga undi.',
        english: 'I have mild fever and sore throat since last night.',
      },
    },
    guidance: {
      CRITICAL: {
        native: 'ప్రశాంతంగా కూర్చోండి. కదలకండి. 108 అంబులెన్స్ మీ లొకేషన్‌కు బయలుదేరింది.',
        english: 'Sit calmly. Do not move. 108 Ambulance is on the way to your live location.',
        steps: [
          'వెంటనే కూర్చోండి (Sit down immediately)',
          '108 అత్యవసర సేవలకు GPS పంపబడింది (GPS sent to 108 EMS)',
          'సహాయం వచ్చే వరకు ప్రశాంతంగా ఉండండి (Stay calm until help arrives)',
        ],
      },
      URGENT: {
        native: 'వెంటనే సమీపంలోని ప్రాథమిక ఆరోగ్య కేంద్రానికి (PHC) వెళ్ళండి. డాక్టర్‌కు సమాచారం పంపబడింది.',
        english: 'Go to the nearest PHC immediately. Your summary has been pre-synced with the doctor.',
        steps: [
          'నిటారుగా కూర్చోండి (Sit upright)',
          'సమీప PHC కి వెంటనే వెళ్ళండి (Visit nearest PHC now)',
          'డాక్టర్‌కు SMS అలర్ట్ పంపబడింది (SMS alert sent to doctor)',
        ],
      },
      ROUTINE: {
        native: 'ఆందోళన చెందకండి. వేడి నీరు తాగి విశ్రాంతి తీసుకోండి. రేపు ఉదయం ఫాలో-అప్ కాల్ వస్తుంది.',
        english: 'Do not worry. Drink warm water and rest. A follow-up voice call is scheduled for tomorrow.',
        steps: [
          'వేడి నీరు త్రాగండి (Drink warm fluids)',
          'విశ్రాంతి తీసుకోండి (Take rest)',
          '24 గంటల్లో ఫాలో-అప్ కాల్ (24h voice follow-up scheduled)',
        ],
      },
    },
  },
  'bn-IN': {
    code: 'bn-IN',
    label: 'Bengali',
    nativeName: 'বাংলা',
    region: 'West Bengal',
    samples: {
      ruralRespiratory: {
        native: 'ডাক্তারবাবু, মাঠে কাজ করার সময় হঠাৎ শ্বাস নিতে খুব কষ্ট হচ্ছে আর প্রচণ্ড কাশি হচ্ছে।',
        transliteration: 'Daktarbabu, mathe kaaj korar somoy hothat shash nite khub koshto hochhe ar prochondo kashi hochhe.',
        english: 'Doctor, while working in the field I suddenly have severe difficulty breathing and heavy coughing.',
      },
      urbanCardiac: {
        native: 'আমার বুকের বাম দিকে হঠাৎ তীব্র ব্যথা আর চাপ লাগছে, খুব ঘাম হচ্ছে।',
        transliteration: 'Amar buker baam dike hothat tibro byatha ar chaap lagche, khub gham hochhe.',
        english: 'I have sudden severe pain and pressure on the left side of my chest and heavy sweating.',
      },
      routineFever: {
        native: 'গত রাত থেকে হালকা জ্বর আর গলা ব্যথা আছে।',
        transliteration: 'Goto raat theke halka jor ar gola byatha ache.',
        english: 'I have mild fever and sore throat since last night.',
      },
    },
    guidance: {
      CRITICAL: {
        native: 'শান্ত হয়ে বসুন। হাঁটবেন না। ১০৮ অ্যাম্বুলেন্স আপনার লোকেশনে পাঠানো হয়েছে।',
        english: 'Sit down calmly. Do not walk. 108 Ambulance has been dispatched to your location.',
        steps: [
          'এখনই বসে পড়ুন (Sit down immediately)',
          '১০৮ জরুরি পরিষেবায় লোকেশন পাঠানো হয়েছে (Location sent to 108 EMS)',
          'সাহায্য আসা পর্যন্ত শান্ত থাকুন (Stay calm until help arrives)',
        ],
      },
      URGENT: {
        native: 'অবিলম্বে নিকটবর্তী প্রাথমিক স্বাস্থ্য কেন্দ্রে (PHC) যান। ডাক্তারকে আগেই জানানো হয়েছে।',
        english: 'Go to the nearest PHC immediately. The doctor has been pre-alerted.',
        steps: [
          'সোজা হয়ে বসুন (Sit upright)',
          'নিকটবর্তী PHC-তে যান (Go to nearest PHC)',
          'ডাক্তারের কাছে রিপোর্ট পাঠানো হয়েছে (Report pre-synced with doctor)',
        ],
      },
      ROUTINE: {
        native: 'চিন্তা করবেন না। গরম জল পান করুন ও বিশ্রাম নিন। আগামীকাল ফলো-আপ কল পাবেন।',
        english: 'Do not worry. Drink warm water and rest. You will get an automated follow-up call tomorrow.',
        steps: [
          'গরম জল পান করুন (Drink warm fluids)',
          'বিশ্রাম নিন (Rest)',
          '২৪ ঘণ্টায় ফলো-আপ কল নির্ধারিত (24h follow-up scheduled)',
        ],
      },
    },
  },
  'mr-IN': {
    code: 'mr-IN',
    label: 'Marathi',
    nativeName: 'मराठी',
    region: 'Maharashtra',
    samples: {
      ruralRespiratory: {
        native: 'डॉक्टर साहेब, शेतात काम करताना अचानक श्वास घ्यायला त्रास होत आहे आणि खूप खोकला येत आहे.',
        transliteration: 'Doctor saheb, shetat kaam kartana achanak shwas ghyayla traas hot aahe aani khoop khokla yet aahe.',
        english: 'Doctor, while working in the farm I suddenly have difficulty breathing and heavy coughing.',
      },
      urbanCardiac: {
        native: 'माझ्या छातीत डाव्या बाजूला अचानक तीव्र वेदना आणि दडपण जाणवत आहे, घाम येत आहे.',
        transliteration: 'Majhya chhatit davya bajula achanak teevra vedna aani dadpan janvat aahe, ghaam yet aahe.',
        english: 'I feel sudden severe pain and tightness on the left side of my chest and I am sweating.',
      },
      routineFever: {
        native: 'काल रात्रीपासून सौम्य ताप आणि घसा खवखवत आहे.',
        transliteration: 'Kaal ratripasun saumya taap aani ghasa khavkhavat aahe.',
        english: 'I have mild fever and sore throat since last night.',
      },
    },
    guidance: {
      CRITICAL: {
        native: 'शांत बसा. अजिबात हालचाल करू नका. १०८ रुग्णवाहिका तुमच्या लोकेशनवर येत आहे.',
        english: 'Sit down calmly. Do not exert yourself. 108 Ambulance is on the way to your live location.',
        steps: [
          'तात्काळ बसा आणि घट्ट कपडे सैल करा (Sit immediately & loosen tight clothes)',
          '१०८ आपत्कालीन सेवेला लोकेशन पाठवले आहे (Location sent to 108 EMS)',
          'मदत येईपर्यंत शांत रहा (Stay calm until help arrives)',
        ],
      },
      URGENT: {
        native: 'तात्काळ जवळच्या प्राथमिक आरोग्य केंद्रात (PHC) जा. डॉक्टरांना आधीच माहिती पाठवली आहे.',
        english: 'Go to the nearest PHC immediately. The doctor has been pre-alerted.',
        steps: [
          'सरळ बसा (Sit upright)',
          'जवळच्या PHC मध्ये तात्काळ जा (Visit nearest PHC now)',
          'डॉक्टरांना SMS अलर्ट पाठवला आहे (SMS alert sent to doctor)',
        ],
      },
      ROUTINE: {
        native: 'काळजी करू नका. कोमट पाणी प्या आणि विश्रांती घ्या. उद्या सकाळी फॉलो-अप कॉल येईल.',
        english: 'Do not worry. Drink warm water and rest. An automated follow-up call is scheduled for tomorrow.',
        steps: [
          'कोमट पाणी प्या (Drink warm fluids)',
          'विश्रांती घ्या (Rest)',
          '२४ तासांत व्हॉइस फॉलो-अप (24h voice follow-up scheduled)',
        ],
      },
    },
  },
  'en-IN': {
    code: 'en-IN',
    label: 'English (India)',
    nativeName: 'English',
    region: 'Pan-India',
    samples: {
      ruralRespiratory: {
        native: 'Doctor, I was working in the field and suddenly I am struggling to breathe with severe coughing and chest tightness.',
        transliteration: 'Doctor, I was working in the field and suddenly I am struggling to breathe with severe coughing and chest tightness.',
        english: 'Doctor, I was working in the field and suddenly I am struggling to breathe with severe coughing and chest tightness.',
      },
      urbanCardiac: {
        native: 'I have sudden crushing pain and tightness in the left side of my chest, radiating to my left arm, and I am sweating heavily.',
        transliteration: 'I have sudden crushing pain and tightness in the left side of my chest, radiating to my left arm, and I am sweating heavily.',
        english: 'I have sudden crushing pain and tightness in the left side of my chest, radiating to my left arm, and I am sweating heavily.',
      },
      routineFever: {
        native: 'I have had a mild fever and scratchy throat since yesterday evening, breathing is completely normal.',
        transliteration: 'I have had a mild fever and scratchy throat since yesterday evening, breathing is completely normal.',
        english: 'I have had a mild fever and scratchy throat since yesterday evening, breathing is completely normal.',
      },
    },
    guidance: {
      CRITICAL: {
        native: 'Stay calm and sit down immediately. Loosen any tight clothing. Emergency 108 ambulance has your live GPS location and is en route.',
        english: 'Stay calm and sit down immediately. Loosen any tight clothing. Emergency 108 ambulance has your live GPS location and is en route.',
        steps: [
          'Sit down calmly and loosen tight clothing',
          'Do not attempt to walk or drive yourself',
          'Live GPS transmitted to 108 Emergency Responders',
        ],
      },
      URGENT: {
        native: 'Please proceed to the nearest Primary Health Center immediately. Your pre-arrival triage report has been synced with the doctor.',
        english: 'Please proceed to the nearest Primary Health Center immediately. Your pre-arrival triage report has been synced with the doctor.',
        steps: [
          'Sit upright and take slow, steady breaths',
          'Have someone accompany you to the nearest PHC',
          'Doctor alerted via Clinic Portal & SMS Gateway',
        ],
      },
      ROUTINE: {
        native: 'No urgent warning signs detected. Rest at home, stay hydrated, and expect an automated voice follow-up in 24 hours.',
        english: 'No urgent warning signs detected. Rest at home, stay hydrated, and expect an automated voice follow-up in 24 hours.',
        steps: [
          'Stay hydrated with warm fluids and rest',
          'Re-run voice check if any new symptoms appear',
          'Automated 24-hour voice follow-up scheduled',
        ],
      },
    },
  },
};

export const DIALECT_LIST = Object.values(DIALECTS);
