import React, { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import {
    auth,
    getUserProfileFromFirestore,
    syncLanguageToFirestore,
} from "@/lib/firebase";

export const LANGUAGES = [
    { code: "en", label: "English", nativeLabel: "English" },
    { code: "hi", label: "Hindi", nativeLabel: "हिन्दी" },
    { code: "ta", label: "Tamil", nativeLabel: "தமிழ்" },
    { code: "te", label: "Telugu", nativeLabel: "తెలుగు" },
    { code: "kn", label: "Kannada", nativeLabel: "ಕನ್ನಡ" },
    { code: "ml", label: "Malayalam", nativeLabel: "മലയാളം" },
    { code: "bn", label: "Bengali", nativeLabel: "বাংলা" },
];

export const TRANSLATIONS = {
    en: {
        brand: "lawExplorer",
        subtitle: "Personal Law Assistant",
        languageLabel: "Language",
        tellMeAbout: "Tell me about ",
        typewriterWords: [
            "my rights which I have",
            "Indian law and my powers",
            "ruling government and its powers",
            "constitution of India and its sections",
        ],
        getStarted: "Get started",
        searchLawsCta: "Search Laws & Constitution",
        signIn: "Sign In",
        signUp: "Sign Up",
        termsOfUse: "Terms of Use",
        privacyPolicy: "Privacy Policy",
        copyright: "© 2026 Eta Helix. All rights reserved.",
        chatSubtitle: "AI Advocate & Constitution of India • Eta Helix",
        tabSearch: "AI Advocate Search",
        tabConstitution: "Constitution of India",
        searchPlaceholder:
            "Search any Indian law, Constitution article, or crime (e.g., Theft punishment, Article 21, Cybercrime)...",
        askAdvocate: "Ask Advocate",
        analyzing: "Analyzing...",
        analysisHeading: "Advocate Legal Analysis",
        crimesHeading: "Crime Details & Punishments (BNS / IPC)",
        punishmentLabel: "Punishment: ",
        loopholesHeading:
            "Legal Loopholes, Exceptions & Advocate Defence Strategies",
        exceptionLabel: "Exception / Loophole: ",
        strategyLabel: "Advocate Strategy: ",
        articlesHeading: "Related Articles — Constitution of India",
        filterPlaceholder:
            "Filter Constitution articles (e.g., Article 21, Fundamental Rights, Writ, Privacy)...",
        askAboutPrefix: "Ask Advocate about",
        phoneNumber: "Phone Number",
        enterPhone: "Enter your Phone Number",
        sendOtp: "Send OTP",
        otp: "OTP",
        enterOtp: "Enter OTP",
        dontHaveAccount: "Don't have an account?",
        alreadyHaveAccount: "Already have an account?",
        name: "Name",
        enterName: "Enter your name",
        email: "E-mail",
        enterEmail: "Enter your E-mail",
        password: "Password",
        enterPassword: "Enter your password",
        didntReceiveOtp: "Didn't receive OTP?",
        sendAgain: "Send again",
    },
    hi: {
        brand: "lawExplorer",
        subtitle: "व्यक्तिगत कानूनी सहायक",
        languageLabel: "भाषा",
        tellMeAbout: "मुझे बताएं ",
        typewriterWords: [
            "मेरे संवैधानिक अधिकारों के बारे में",
            "भारतीय कानून और मेरी शक्तियों के बारे में",
            "सरकार और उसकी शक्तियों के बारे में",
            "भारत के संविधान और उसकी धाराओं के बारे में",
        ],
        getStarted: "शुरू करें",
        searchLawsCta: "कानून और संविधान खोजें",
        signIn: "साइन इन करें",
        signUp: "साइन अप करें",
        termsOfUse: "उपयोग की शर्तें",
        privacyPolicy: "गोपनीयता नीति",
        copyright: "© 2026 Eta Helix. सर्वाधिकार सुरक्षित।",
        chatSubtitle: "AI अधिवक्ता एवं भारत का संविधान • Eta Helix",
        tabSearch: "AI अधिवक्ता खोज",
        tabConstitution: "भारत का संविधान",
        searchPlaceholder:
            "कोई भी भारतीय कानून, संविधान का अनुच्छेद या अपराध खोजें (जैसे, चोरी की सजा, अनुच्छेद 21, साइबर अपराध)...",
        askAdvocate: "अधिवक्ता से पूछें",
        analyzing: "विश्लेषण हो रहा है...",
        analysisHeading: "अधिवक्ता कानूनी विश्लेषण",
        crimesHeading: "अपराध विवरण एवं दंड (BNS / IPC)",
        punishmentLabel: "दंड: ",
        loopholesHeading: "कानूनी बचाव, अपवाद एवं अधिवक्ता रणनीतियाँ",
        exceptionLabel: "अपवाद / खामी: ",
        strategyLabel: "अधिवक्ता रणनीति: ",
        articlesHeading: "संबंधित अनुच्छेद — भारत का संविधान",
        filterPlaceholder:
            "संविधान के अनुच्छेद फ़िल्टर करें (जैसे, अनुच्छेद 21, मौलिक अधिकार, रिट, गोपनीयता)...",
        askAboutPrefix: "अधिवक्ता से पूछें:",
        phoneNumber: "फ़ोन नंबर",
        enterPhone: "अपना फ़ोन नंबर दर्ज करें",
        sendOtp: "OTP भेजें",
        otp: "OTP",
        enterOtp: "OTP दर्ज करें",
        dontHaveAccount: "खाता नहीं है?",
        alreadyHaveAccount: "पहले से खाता है?",
        name: "नाम",
        enterName: "अपना नाम दर्ज करें",
        email: "ई-मेल",
        enterEmail: "अपना ई-मेल दर्ज करें",
        password: "पासवर्ड",
        enterPassword: "अपना पासवर्ड दर्ज करें",
        didntReceiveOtp: "OTP नहीं मिला?",
        sendAgain: "पुनः भेजें",
    },
    ta: {
        brand: "lawExplorer",
        subtitle: "தனிப்பட்ட சட்ட உதவியாளர்",
        languageLabel: "மொழி",
        tellMeAbout: "எனக்குக் கூறுங்கள் ",
        typewriterWords: [
            "எனக்குள்ள உரிமைகள் பற்றி",
            "இந்திய சட்டமும் என் அதிகாரங்களும் பற்றி",
            "ஆளும் அரசும் அதன் அதிகாரங்களும் பற்றி",
            "இந்திய அரசியலமைப்பும் அதன் பிரிவுகளும் பற்றி",
        ],
        getStarted: "தொடங்குங்கள்",
        searchLawsCta: "சட்டங்கள் & அரசியலமைப்பைத் தேடுங்கள்",
        signIn: "உள்நுழைக",
        signUp: "பதிவு செய்க",
        termsOfUse: "பயன்பாட்டு விதிமுறைகள்",
        privacyPolicy: "தனியுரிமைக் கொள்கை",
        copyright: "© 2026 Eta Helix. அனைத்து உரிமைகளும் பாதுகாக்கப்பட்டவை.",
        chatSubtitle: "AI வழக்கறிஞர் & இந்திய அரசியலமைப்பு • Eta Helix",
        tabSearch: "AI வழக்கறிஞர் தேடல்",
        tabConstitution: "இந்திய அரசியலமைப்பு",
        searchPlaceholder:
            "இந்திய சட்டம், அரசியலமைப்பு பிரிவு அல்லது குற்றத்தைத் தேடுங்கள் (எ.கா., திருட்டு தண்டனை, பிரிவு 21, சைபர் குற்றம்)...",
        askAdvocate: "வழக்கறிஞரிடம் கேளுங்கள்",
        analyzing: "ஆய்வு செய்கிறது...",
        analysisHeading: "வழக்கறிஞர் சட்டப் பகுப்பாய்வு",
        crimesHeading: "குற்ற விவரங்கள் & தண்டனைகள் (BNS / IPC)",
        punishmentLabel: "தண்டனை: ",
        loopholesHeading:
            "சட்ட ஓட்டைகள், விதிவிலக்குகள் & வழக்கறிஞர் பாதுகாப்பு உத்திகள்",
        exceptionLabel: "விதிவிலக்கு / ஓட்டை: ",
        strategyLabel: "வழக்கறிஞர் உத்தி: ",
        articlesHeading: "தொடர்புடைய பிரிவுகள் — இந்திய அரசியலமைப்பு",
        filterPlaceholder:
            "அரசியலமைப்பு பிரிவுகளை வடிகட்டவும் (எ.கா., பிரிவு 21, அடிப்படை உரிமைகள், ரிட், தனியுரிமை)...",
        askAboutPrefix: "வழக்கறிஞரிடம் கேளுங்கள்:",
        phoneNumber: "தொலைபேசி எண்",
        enterPhone: "உங்கள் தொலைபேசி எண்ணை உள்ளிடவும்",
        sendOtp: "OTP அனுப்பவும்",
        otp: "OTP",
        enterOtp: "OTP-ஐ உள்ளிடவும்",
        dontHaveAccount: "கணக்கு இல்லையா?",
        alreadyHaveAccount: "ஏற்கனவே கணக்கு உள்ளதா?",
        name: "பெயர்",
        enterName: "உங்கள் பெயரை உள்ளிடவும்",
        email: "மின்னஞ்சல்",
        enterEmail: "உங்கள் மின்னஞ்சலை உள்ளிடவும்",
        password: "கடவுச்சொல்",
        enterPassword: "உங்கள் கடவுச்சொல்லை உள்ளிடவும்",
        didntReceiveOtp: "OTP வரவில்லையா?",
        sendAgain: "மீண்டும் அனுப்பு",
    },
    te: {
        brand: "lawExplorer",
        subtitle: "వ్యక్తిగత న్యాయ సహాయకుడు",
        languageLabel: "భాష",
        tellMeAbout: "నాకు తెలియజేయండి ",
        typewriterWords: [
            "నాకున్న హక్కుల గురించి",
            "భారత చట్టం మరియు నా అధికారాల గురించి",
            "పాలక ప్రభుత్వం మరియు దాని అధికారాల గురించి",
            "భారత రాజ్యాంగం మరియు దాని విభాగాల గురించి",
        ],
        getStarted: "ప్రారంభించండి",
        searchLawsCta: "చట్టాలు & రాజ్యాంగాన్ని శోధించండి",
        signIn: "సైన్ ఇన్",
        signUp: "సైన్ అప్",
        termsOfUse: "వినియోగ నిబంధనలు",
        privacyPolicy: "గోప్యతా విధానం",
        copyright: "© 2026 Eta Helix. సర్వ హక్కులు ప్రత్యేకించబడినవి.",
        chatSubtitle: "AI న్యాయవాది & భారత రాజ్యాంగం • Eta Helix",
        tabSearch: "AI న్యాయవాది శోధన",
        tabConstitution: "భారత రాజ్యాంగం",
        searchPlaceholder:
            "ఏదైనా భారత చట్టం, రాజ్యాంగ అధికరణం లేదా నేరాన్ని శోధించండి...",
        askAdvocate: "న్యాయవాదిని అడగండి",
        analyzing: "విశ్లేషిస్తోంది...",
        analysisHeading: "న్యాయవాది చట్టపరమైన విశ్లేషణ",
        crimesHeading: "నేర వివరాలు & శిక్షలు (BNS / IPC)",
        punishmentLabel: "శిక్ష: ",
        loopholesHeading: "చట్టపరమైన మినహాయింపులు & రక్షణ వ్యూహాలు",
        exceptionLabel: "మినహాయింపు / లోపం: ",
        strategyLabel: "న్యాయవాది వ్యూహం: ",
        articlesHeading: "సంబంధిత అధికరణలు — భారత రాజ్యాంగం",
        filterPlaceholder: "రాజ్యాంగ అధికరణలను ఫిల్టర్ చేయండి...",
        askAboutPrefix: "దీని గురించి అడగండి:",
        phoneNumber: "ఫోన్ నంబర్",
        enterPhone: "మీ ఫోన్ నంబర్‌ను నమోదు చేయండి",
        sendOtp: "OTP పంపండి",
        otp: "OTP",
        enterOtp: "OTP నమోదు చేయండి",
        dontHaveAccount: "ఖాతా లేదా?",
        alreadyHaveAccount: "ఇప్పటికే ఖాతా ఉందా?",
        name: "పేరు",
        enterName: "మీ పేరును నమోదు చేయండి",
        email: "ఈమెయిల్",
        enterEmail: "మీ ఈమెయిల్ నమోదు చేయండి",
        password: "పాస్‌వర్డ్",
        enterPassword: "మీ పాస్‌వర్డ్ నమోదు చేయండి",
        didntReceiveOtp: "OTP అందలేదా?",
        sendAgain: "మళ్లీ పంపండి",
    },
    kn: {
        brand: "lawExplorer",
        subtitle: "ವೈಯಕ್ತಿಕ ಕಾನೂನು ಸಹಾಯಕ",
        languageLabel: "ಭಾಷೆ",
        tellMeAbout: "ನನಗೆ ತಿಳಿಸಿ ",
        typewriterWords: [
            "ನನಗಿರುವ ಹಕ್ಕುಗಳ ಬಗ್ಗೆ",
            "ಭಾರತೀಯ ಕಾನೂನು ಮತ್ತು ನನ್ನ ಅಧಿಕಾರಗಳ ಬಗ್ಗೆ",
            "ಆಡಳಿತ ಸರ್ಕಾರ ಮತ್ತು ಅದರ ಅಧಿಕಾರಗಳ ಬಗ್ಗೆ",
            "ಭಾರತದ ಸಂವಿಧಾನ ಮತ್ತು ಅದರ ವಿಧಿಗಳ ಬಗ್ಗೆ",
        ],
        getStarted: "ಪ್ರಾರಂಭಿಸಿ",
        searchLawsCta: "ಕಾನೂನುಗಳು ಮತ್ತು ಸಂವಿಧಾನ ಹುಡುಕಿ",
        signIn: "ಸೈನ್ ಇನ್",
        signUp: "ಸೈನ್ ಅಪ್",
        termsOfUse: "ಬಳಕೆಯ ನಿಯಮಗಳು",
        privacyPolicy: "ಗೌಪ್ಯತಾ ನೀತಿ",
        copyright: "© 2026 Eta Helix. ಎಲ್ಲ ಹಕ್ಕುಗಳು ಕಾಯ್ದಿರಿಸಲ್ಪಟ್ಟಿವೆ.",
        chatSubtitle: "AI ವಕೀಲರು ಮತ್ತು ಭಾರತದ ಸಂವಿಧಾನ • Eta Helix",
        tabSearch: "AI ವಕೀಲರ ಹುಡುಕಾಟ",
        tabConstitution: "ಭಾರತದ ಸಂವಿಧಾನ",
        searchPlaceholder:
            "ಯಾವುದೇ ಭಾರತೀಯ ಕಾನೂನು, ಸಂವಿಧಾನದ ವಿಧಿ ಅಥವಾ ಅಪರಾಧವನ್ನು ಹುಡುಕಿ...",
        askAdvocate: "ವಕೀಲರನ್ನು ಕೇಳಿ",
        analyzing: "ವಿಶ್ಲೇಷಿಸಲಾಗುತ್ತಿದೆ...",
        analysisHeading: "ವಕೀಲರ ಕಾನೂನು ವಿಶ್ಲೇಷಣೆ",
        crimesHeading: "ಅಪರಾಧ ವಿವರಗಳು ಮತ್ತು ಶಿಕ್ಷೆಗಳು (BNS / IPC)",
        punishmentLabel: "ಶಿಕ್ಷೆ: ",
        loopholesHeading: "ಕಾನೂನು ವಿನಾಯಿತಿಗಳು ಮತ್ತು ರಕ್ಷಣಾ ತಂತ್ರಗಳು",
        exceptionLabel: "ವಿನಾಯಿತಿ / ಲೋಪದೋಷ: ",
        strategyLabel: "ವಕೀಲರ ತಂತ್ರ: ",
        articlesHeading: "ಸಂಬಂಧಿತ ವಿಧಿಗಳು — ಭಾರತದ ಸಂವಿಧಾನ",
        filterPlaceholder: "ಸಂವಿಧಾನದ ವಿಧಿಗಳನ್ನು ಫಿಲ್ಟರ್ ಮಾಡಿ...",
        askAboutPrefix: "ವಕೀಲರನ್ನು ಕೇಳಿ:",
        phoneNumber: "ಫೋನ್ ಸಂಖ್ಯೆ",
        enterPhone: "ನಿಮ್ಮ ಫೋನ್ ಸಂಖ್ಯೆ ನಮೂದಿಸಿ",
        sendOtp: "OTP ಕಳುಹಿಸಿ",
        otp: "OTP",
        enterOtp: "OTP ನಮೂದಿಸಿ",
        dontHaveAccount: "ಖಾತೆ ಇಲ್ಲವೇ?",
        alreadyHaveAccount: "ಈಗಾಗಲೇ ಖಾತೆ ಇದೆಯೇ?",
        name: "ಹೆಸರು",
        enterName: "ನಿಮ್ಮ ಹೆಸರು ನಮೂದಿಸಿ",
        email: "ಇಮೇಲ್",
        enterEmail: "ನಿಮ್ಮ ಇಮೇಲ್ ನಮೂದಿಸಿ",
        password: "ಪಾಸ್‌ವರ್ಡ್",
        enterPassword: "ನಿಮ್ಮ ಪಾಸ್‌ವರ್ಡ್ ನಮೂದಿಸಿ",
        didntReceiveOtp: "OTP ಬಂದಿಲ್ಲವೇ?",
        sendAgain: "ಮತ್ತೆ ಕಳುಹಿಸಿ",
    },
    ml: {
        brand: "lawExplorer",
        subtitle: "വ്യക്തിഗത നിയമ സഹായി",
        languageLabel: "ഭാഷ",
        tellMeAbout: "എന്നോട് പറയൂ ",
        typewriterWords: [
            "എനിക്കുള്ള അവകാശങ്ങളെക്കുറിച്ച്",
            "ഇന്ത്യൻ നിയമത്തെയും എന്റെ അധികാരങ്ങളെയും കുറിച്ച്",
            "ഭരണകൂടത്തെയും അതിന്റെ അധികാരങ്ങളെയും കുറിച്ച്",
            "ഇന്ത്യൻ ഭരണഘടനയെയും അതിന്റെ വകുപ്പുകളെയും കുറിച്ച്",
        ],
        getStarted: "ആരംഭിക്കുക",
        searchLawsCta: "നിയമങ്ങളും ഭരണഘടനയും തിരയുക",
        signIn: "സൈൻ ഇൻ",
        signUp: "സൈൻ അപ്പ്",
        termsOfUse: "ഉപയോഗ നിബന്ധനകൾ",
        privacyPolicy: "സ്വകാര്യതാ നയം",
        copyright: "© 2026 Eta Helix. എല്ലാ അവകാശങ്ങളും നിക്ഷിപ്തം.",
        chatSubtitle: "AI അഭിഭാഷകൻ & ഇന്ത്യൻ ഭരണഘടന • Eta Helix",
        tabSearch: "AI അഭിഭാഷക തിരയൽ",
        tabConstitution: "ഇന്ത്യൻ ഭരണഘടന",
        searchPlaceholder:
            "ഇന്ത്യൻ നിയമം, ഭരണഘടനാ വകുപ്പ് അല്ലെങ്കിൽ കുറ്റകൃത്യം തിരയുക...",
        askAdvocate: "അഭിഭാഷകനോട് ചോദിക്കുക",
        analyzing: "വിശകലനം ചെയ്യുന്നു...",
        analysisHeading: "അഭിഭാഷക നിയമ വിശകലനം",
        crimesHeading: "കുറ്റവിവരങ്ങളും ശിക്ഷകളും (BNS / IPC)",
        punishmentLabel: "ശിക്ഷ: ",
        loopholesHeading: "നിയമപരമായ ഇളവുകളും പ്രതിരോധ തന്ത്രങ്ങളും",
        exceptionLabel: "ഇളവ് / പഴുത്: ",
        strategyLabel: "അഭിഭാഷക തന്ത്രം: ",
        articlesHeading: "ബന്ധപ്പെട്ട വകുപ്പുകൾ — ഇന്ത്യൻ ഭരണഘടന",
        filterPlaceholder: "ഭരണഘടനാ വകുപ്പുകൾ ഫിൽട്ടർ ചെയ്യുക...",
        askAboutPrefix: "ഇതിനെക്കുറിച്ച് ചോദിക്കുക:",
        phoneNumber: "ഫോൺ നമ്പർ",
        enterPhone: "നിങ്ങളുടെ ഫോൺ നമ്പർ നൽകുക",
        sendOtp: "OTP അയയ്ക്കുക",
        otp: "OTP",
        enterOtp: "OTP നൽകുക",
        dontHaveAccount: "അക്കൗണ്ട് ഇല്ലേ?",
        alreadyHaveAccount: "ഇതിനകം അക്കൗണ്ട് ഉണ്ടോ?",
        name: "പേര്",
        enterName: "നിങ്ങളുടെ പേര് നൽകുക",
        email: "ഇ-മെയിൽ",
        enterEmail: "നിങ്ങളുടെ ഇ-മെയിൽ നൽകുക",
        password: "പാസ്‌വേഡ്",
        enterPassword: "നിങ്ങളുടെ പാസ്‌വേഡ് നൽകുക",
        didntReceiveOtp: "OTP ലഭിച്ചില്ലേ?",
        sendAgain: "വീണ്ടും അയയ്ക്കുക",
    },
    bn: {
        brand: "lawExplorer",
        subtitle: "ব্যক্তিগত আইনি সহায়ক",
        languageLabel: "ভাষা",
        tellMeAbout: "আমাকে বলুন ",
        typewriterWords: [
            "আমার অধিকার সম্পর্কে",
            "ভারতীয় আইন ও আমার ক্ষমতা সম্পর্কে",
            "সরকার এবং তার ক্ষমতা সম্পর্কে",
            "ভারতের সংবিধান ও এর ধারা সম্পর্কে",
        ],
        getStarted: "শুরু করুন",
        searchLawsCta: "আইন ও সংবিধান খুঁজুন",
        signIn: "সাইন ইন",
        signUp: "সাইন আপ",
        termsOfUse: "ব্যবহারের শর্তাবলী",
        privacyPolicy: "গোপনীয়তা নীতি",
        copyright: "© 2026 Eta Helix. সর্বস্বত্ব সংরক্ষিত।",
        chatSubtitle: "AI আইনজীবী ও ভারতের সংবিধান • Eta Helix",
        tabSearch: "AI আইনজীবী অনুসন্ধান",
        tabConstitution: "ভারতের সংবিধান",
        searchPlaceholder:
            "যেকোনো ভারতীয় আইন, সংবিধানের অনুচ্ছেদ বা অপরাধ খুঁজুন...",
        askAdvocate: "আইনজীবীকে জিজ্ঞাসা করুন",
        analyzing: "বিশ্লেষণ করা হচ্ছে...",
        analysisHeading: "আইনজীবীর আইনি বিশ্লেষণ",
        crimesHeading: "অপরাধের বিবরণ ও শাস্তি (BNS / IPC)",
        punishmentLabel: "শাস্তি: ",
        loopholesHeading: "আইনি ব্যতিক্রম ও প্রতিরক্ষা কৌশল",
        exceptionLabel: "ব্যতিক্রম / ফাঁক: ",
        strategyLabel: "আইনজীবীর কৌশল: ",
        articlesHeading: "সম্পর্কিত অনুচ্ছেদ — ভারতের সংবিধান",
        filterPlaceholder: "সংবিধানের অনুচ্ছেদ ফিল্টার করুন...",
        askAboutPrefix: "জিজ্ঞাসা করুন:",
        phoneNumber: "ফোন নম্বর",
        enterPhone: "আপনার ফোন নম্বর লিখুন",
        sendOtp: "OTP পাঠান",
        otp: "OTP",
        enterOtp: "OTP লিখুন",
        dontHaveAccount: "অ্যাকাউন্ট নেই?",
        alreadyHaveAccount: "ইতিমধ্যে অ্যাকাউন্ট আছে?",
        name: "নাম",
        enterName: "আপনার নাম লিখুন",
        email: "ই-মেইল",
        enterEmail: "আপনার ই-মেইল লিখুন",
        password: "পাসওয়ার্ড",
        enterPassword: "আপনার পাসওয়ার্ড লিখুন",
        didntReceiveOtp: "OTP পাননি?",
        sendAgain: "আবার পাঠান",
    },
};

const STORAGE_KEY = "lawexplorer_lang";

const LanguageContext = createContext({
    lang: "en",
    setLang: () => {},
    t: TRANSLATIONS.en,
});

export function LanguageProvider({ children }) {
    const [lang, setLangState] = useState("en");

    useEffect(() => {
        let initialSaved = "en";
        try {
            const saved = window.localStorage.getItem(STORAGE_KEY);
            if (saved && TRANSLATIONS[saved]) {
                initialSaved = saved;
                setLangState(saved);
                document.documentElement.lang = saved;
            }
        } catch {
            // Ignore storage access errors in restricted frames
        }

        const unsub = onAuthStateChanged(auth, async (fbUser) => {
            if (!fbUser?.uid) return;
            try {
                const profile = await getUserProfileFromFirestore();
                if (
                    profile?.preferredLang &&
                    TRANSLATIONS[profile.preferredLang]
                ) {
                    setLangState(profile.preferredLang);
                    try {
                        window.localStorage.setItem(
                            STORAGE_KEY,
                            profile.preferredLang,
                        );
                    } catch {
                        // Ignore storage errors
                    }
                    if (typeof document !== "undefined") {
                        document.documentElement.lang = profile.preferredLang;
                    }
                } else {
                    await syncLanguageToFirestore(initialSaved);
                }
            } catch {
                // Non-fatal if profile doc is not initialized yet
            }
        });

        return () => unsub();
    }, []);

    const setLang = (nextLang) => {
        if (!TRANSLATIONS[nextLang]) return;
        setLangState(nextLang);
        try {
            window.localStorage.setItem(STORAGE_KEY, nextLang);
        } catch {
            // Ignore storage access errors
        }
        if (typeof document !== "undefined") {
            document.documentElement.lang = nextLang;
        }
        if (auth.currentUser) {
            syncLanguageToFirestore(nextLang).catch(() => null);
        }
    };

    const value = {
        lang,
        setLang,
        t: TRANSLATIONS[lang] || TRANSLATIONS.en,
    };

    return (
        <LanguageContext.Provider value={value}>
            {children}
        </LanguageContext.Provider>
    );
}

export function useLanguage() {
    return useContext(LanguageContext);
}
