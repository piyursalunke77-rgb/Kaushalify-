import { LanguageOption, SupportedLanguage } from '../../src/types';

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', nativeName: 'English', englishName: 'English', dir: 'ltr' },
  { code: 'hi', nativeName: 'हिन्दी', englishName: 'Hindi', dir: 'ltr' },
  { code: 'mr', nativeName: 'मराठी', englishName: 'Marathi', dir: 'ltr' },
  { code: 'sa', nativeName: 'संस्कृतम्', englishName: 'Sanskrit', dir: 'ltr' },
  { code: 'gu', nativeName: 'ગુજરાતી', englishName: 'Gujarati', dir: 'ltr' },
  { code: 'bn', nativeName: 'বাংলা', englishName: 'Bengali', dir: 'ltr' },
  { code: 'ta', nativeName: 'தமிழ்', englishName: 'Tamil', dir: 'ltr' },
  { code: 'te', nativeName: 'తెలుగు', englishName: 'Telugu', dir: 'ltr' },
  { code: 'kn', nativeName: 'ಕನ್ನಡ', englishName: 'Kannada', dir: 'ltr' },
  { code: 'ml', nativeName: 'മലയാളം', englishName: 'Malayalam', dir: 'ltr' },
  { code: 'pa', nativeName: 'ਪੰਜਾਬੀ', englishName: 'Punjabi', dir: 'ltr' },
  { code: 'ur', nativeName: 'اردو', englishName: 'Urdu', dir: 'rtl' },
];

export type TranslationKeys =
  | 'nav.home'
  | 'nav.about'
  | 'nav.howItWorks'
  | 'nav.opportunities'
  | 'nav.login'
  | 'nav.getStarted'
  | 'nav.dashboard'
  | 'nav.profile'
  | 'nav.assessments'
  | 'nav.projects'
  | 'nav.applications'
  | 'nav.manageJobs'
  | 'nav.blindCandidates'
  | 'nav.compare'
  | 'nav.shortlist'
  | 'nav.analytics'
  | 'nav.notifications'
  | 'nav.settings'
  | 'nav.logout'
  | 'hero.tagline'
  | 'hero.title'
  | 'hero.subtitle'
  | 'hero.ctaPrimary'
  | 'hero.ctaSecondary'
  | 'common.search'
  | 'common.apply'
  | 'common.applied'
  | 'common.shortlist'
  | 'common.shortlisted'
  | 'common.revealIdentity'
  | 'common.identityRevealed'
  | 'common.save'
  | 'common.cancel'
  | 'common.delete'
  | 'common.edit'
  | 'common.viewDetails'
  | 'common.exportCsv'
  | 'common.resetFilters'
  | 'common.welcome'
  | 'common.profileCompletion'
  | 'common.skillPoints'
  | 'common.appliedJobs'
  | 'common.shortlistedApps'
  | 'common.assessmentScore'
  | 'common.matchScore'
  | 'common.verifiedSkills'
  | 'common.selfDeclared'
  | 'common.totalStudents'
  | 'common.totalRecruiters'
  | 'common.activeJobs'
  | 'common.totalApplicants'
  | 'common.auditLogs';

type Dictionary = Record<TranslationKeys, string>;

const EN: Dictionary = {
  'nav.home': 'Home',
  'nav.about': 'About',
  'nav.howItWorks': 'How It Works',
  'nav.opportunities': 'Opportunities',
  'nav.login': 'Login',
  'nav.getStarted': 'Get Started',
  'nav.dashboard': 'Dashboard',
  'nav.profile': 'My Profile',
  'nav.assessments': 'Skill Assessments',
  'nav.projects': 'Projects & Certs',
  'nav.applications': 'Applications',
  'nav.manageJobs': 'Manage Jobs',
  'nav.blindCandidates': 'Blind Candidates',
  'nav.compare': 'Compare',
  'nav.shortlist': 'Shortlist',
  'nav.analytics': 'Analytics & Reports',
  'nav.notifications': 'Notifications',
  'nav.settings': 'Settings',
  'nav.logout': 'Log out',
  'hero.tagline': 'WHERE SKILLS MEET OPPORTUNITIES',
  'hero.title': 'Proof over pedigree in technical hiring',
  'hero.subtitle':
    'Evaluate candidates by verified skills, practical projects, and assessment performance — hiding college names and personal bias until shortlisting.',
  'hero.ctaPrimary': 'Start as Candidate',
  'hero.ctaSecondary': 'Browse Opportunities',
  'common.search': 'Search',
  'common.apply': 'Apply Now',
  'common.applied': 'Applied',
  'common.shortlist': 'Shortlist',
  'common.shortlisted': 'Shortlisted',
  'common.revealIdentity': 'Reveal Identity',
  'common.identityRevealed': 'Identity Revealed',
  'common.save': 'Save Changes',
  'common.cancel': 'Cancel',
  'common.delete': 'Delete',
  'common.edit': 'Edit',
  'common.viewDetails': 'View Details',
  'common.exportCsv': 'Export CSV',
  'common.resetFilters': 'Reset Filters',
  'common.welcome': 'Welcome back',
  'common.profileCompletion': 'Profile Completion',
  'common.skillPoints': 'Skill Points',
  'common.appliedJobs': 'Applied Opportunities',
  'common.shortlistedApps': 'Shortlisted',
  'common.assessmentScore': 'Assessment Avg',
  'common.matchScore': 'Match Score',
  'common.verifiedSkills': 'Verified Skills',
  'common.selfDeclared': 'Self-declared',
  'common.totalStudents': 'Total Students',
  'common.totalRecruiters': 'Total Recruiters',
  'common.activeJobs': 'Active Jobs',
  'common.totalApplicants': 'Total Applicants',
  'common.auditLogs': 'Audit Logs',
};

const TRANSLATIONS: Record<SupportedLanguage, Partial<Dictionary>> = {
  en: EN,
  hi: {
    'nav.home': 'होम',
    'nav.about': 'हमारे बारे में',
    'nav.howItWorks': 'यह कैसे काम करता है',
    'nav.opportunities': 'अवसर',
    'nav.login': 'लॉगिन',
    'nav.getStarted': 'शुरू करें',
    'nav.dashboard': 'डैशबोर्ड',
    'nav.profile': 'मेरी प्रोफ़ाइल',
    'nav.assessments': 'कौशल मूल्यांकन',
    'nav.projects': 'प्रोजेक्ट और प्रमाणपत्र',
    'nav.applications': 'आवेदन',
    'nav.manageJobs': 'नौकरी प्रबंधन',
    'nav.blindCandidates': 'अनाम उम्मीदवार',
    'nav.compare': 'तुलना करें',
    'nav.shortlist': 'शॉर्टलिस्ट',
    'nav.analytics': 'विश्लेषण और रिपोर्ट',
    'nav.notifications': 'सूचनाएं',
    'nav.settings': 'सेटिंग्स',
    'nav.logout': 'लॉगआउट',
    'hero.tagline': 'जहाँ कौशल अवसरों से मिलते हैं',
    'hero.title': 'तकनीकी भर्ती में डिग्री नहीं, प्रमाण की पहचान',
    'hero.subtitle':
      'सत्यापित कौशल, व्यावहारिक प्रोजेक्ट और मूल्यांकन प्रदर्शन के आधार पर उम्मीदवारों का निष्पक्ष मूल्यांकन करें।',
    'hero.ctaPrimary': 'उम्मीदवार के रूप में शुरू करें',
    'hero.ctaSecondary': 'अवसर देखें',
    'common.search': 'खोजें',
    'common.apply': 'आवेदन करें',
    'common.applied': 'आवेदित',
    'common.shortlist': 'शॉर्टलिस्ट करें',
    'common.shortlisted': 'शॉर्टलिस्ट किया गया',
    'common.revealIdentity': 'पहचान उजागर करें',
    'common.identityRevealed': 'पहचान उजागर',
    'common.save': 'बदलाव सहेजें',
    'common.cancel': 'रद्द करें',
    'common.delete': 'हटाएं',
    'common.edit': 'संपादित करें',
    'common.viewDetails': 'विवरण देखें',
    'common.exportCsv': 'CSV निर्यात करें',
    'common.resetFilters': 'फ़िल्टर रीसेट करें',
    'common.welcome': 'वापसी पर स्वागत है',
    'common.profileCompletion': 'प्रोफ़ाइल पूर्णता',
    'common.skillPoints': 'कौशल अंक',
    'common.appliedJobs': 'आवेदित अवसर',
    'common.shortlistedApps': 'शॉर्टलिस्ट',
    'common.assessmentScore': 'मूल्यांकन औसत',
    'common.matchScore': 'मैच स्कोर',
    'common.verifiedSkills': 'सत्यापित कौशल',
    'common.selfDeclared': 'स्व-घोषित',
    'common.totalStudents': 'कुल छात्र',
    'common.totalRecruiters': 'कुल भर्तीकर्ता',
    'common.activeJobs': 'सक्रिय नौकरियाँ',
    'common.totalApplicants': 'कुल आवेदक',
    'common.auditLogs': 'ऑडिट लॉग',
  },
  mr: {
    'nav.home': 'मुख्यपृष्ठ',
    'nav.about': 'आमच्याबद्दल',
    'nav.howItWorks': 'कार्यपद्धती',
    'nav.opportunities': 'संधी',
    'nav.login': 'लॉगिन',
    'nav.getStarted': 'सुरू करा',
    'nav.dashboard': 'डॅशबोर्ड',
    'nav.profile': 'माझे प्रोफाइल',
    'nav.assessments': 'कौशल्य चाचण्या',
    'nav.projects': 'प्रकल्प आणि प्रमाणपत्रे',
    'nav.applications': 'अर्ज',
    'nav.manageJobs': 'नोकरी व्यवस्थापन',
    'nav.blindCandidates': 'अनामिक उमेदवार',
    'nav.compare': 'तुलना करा',
    'nav.shortlist': 'शॉर्टलिस्ट',
    'nav.analytics': 'विश्लेषण आणि अहवाल',
    'nav.notifications': 'सूचना',
    'nav.settings': 'सेटिंग्ज',
    'nav.logout': 'लॉगआउट',
    'hero.tagline': 'जिथे कौशल्य संधींना भेटते',
    'hero.title': 'पदवीपेक्षा कौशल्याच्या पुराव्याला प्राधान्य',
    'hero.subtitle': 'सत्यापित कौशल्ये, प्रकल्प आणि चाचण्यांवर आधारित निष्पक्ष उमेदवार निवड.',
    'hero.ctaPrimary': 'उमेदवार म्हणून सुरू करा',
    'hero.ctaSecondary': 'संधी पहा',
    'common.apply': 'अर्ज करा',
    'common.applied': 'अर्ज केला',
    'common.shortlist': 'शॉर्टलिस्ट करा',
    'common.revealIdentity': 'ओळख उघड करा',
    'common.welcome': 'पुन्हा स्वागत आहे',
    'common.save': 'जतन करा',
    'common.cancel': 'रद्द करा',
  },
  sa: {
    'nav.home': 'गृहम्',
    'nav.about': 'अस्माकं विषये',
    'nav.howItWorks': 'कार्यविधिः',
    'nav.opportunities': 'अवसराः',
    'nav.login': 'प्रवेशः',
    'nav.getStarted': 'प्रारम्भः',
    'nav.dashboard': 'नियन्त्रणपटलम्',
    'nav.profile': 'परिचयः',
    'nav.assessments': 'कौशलपरीक्षा',
    'nav.applications': 'आवेदनानि',
    'nav.notifications': 'सूचनाः',
    'nav.settings': 'विन्यासः',
    'nav.logout': 'निर्गमनम्',
    'hero.tagline': 'यत्र कौशलम् अवसरं मिलति',
    'hero.title': 'प्रमाणं पदवीतः श्रेष्ठम्',
    'common.apply': 'आवेदनं करोतु',
    'common.welcome': 'पुनः स्वागतम्',
  },
  gu: {
    'nav.home': 'હોમ',
    'nav.about': 'અમારા વિશે',
    'nav.howItWorks': 'કેવી રીતે કામ કરે છે',
    'nav.opportunities': 'તકો',
    'nav.login': 'લોગિન',
    'nav.getStarted': 'શરૂ કરો',
    'nav.dashboard': 'ડેશબોર્ડ',
    'nav.profile': 'મારી પ્રોફાઇલ',
    'nav.assessments': 'કૌશલ્ય મૂલ્યાંકન',
    'nav.notifications': 'સૂચનાઓ',
    'nav.settings': 'સેટિંગ્સ',
    'nav.logout': 'લોગઆઉટ',
    'hero.tagline': 'જ્યાં કૌશલ્ય તકોને મળે છે',
    'common.apply': 'અરજી કરો',
    'common.welcome': 'ફરી સ્વાગત છે',
  },
  bn: {
    'nav.home': 'হোম',
    'nav.about': 'আমাদের সম্পর্কে',
    'nav.howItWorks': 'কিভাবে কাজ করে',
    'nav.opportunities': 'সুযোগ',
    'nav.login': 'লগইন',
    'nav.getStarted': 'শুরু করুন',
    'nav.dashboard': 'ড্যাশবোর্ড',
    'nav.profile': 'আমার প্রোফাইল',
    'nav.assessments': 'দক্ষতা মূল্যায়ন',
    'nav.notifications': 'বিজ্ঞপ্তি',
    'nav.settings': 'সেটিংস',
    'nav.logout': 'লগআউট',
    'hero.tagline': 'যেখানে দক্ষতা সুযোগের সাথে মিলিত হয়',
    'common.apply': 'আবেদন করুন',
    'common.welcome': 'স্বাগতম',
  },
  ta: {
    'nav.home': 'முகப்பு',
    'nav.about': 'எங்களை பற்றி',
    'nav.howItWorks': 'செயல்முறை',
    'nav.opportunities': 'வாய்ப்புகள்',
    'nav.login': 'உள்நுழைவு',
    'nav.getStarted': 'தொடங்குங்கள்',
    'nav.dashboard': 'டாஷ்போர்டு',
    'nav.profile': 'என் சுயவிவரம்',
    'nav.assessments': 'திறன் மதிப்பீடு',
    'nav.notifications': 'அறிவிப்புகள்',
    'nav.settings': 'அமைப்புகள்',
    'nav.logout': 'வெளியேறு',
    'hero.tagline': 'திறன்கள் வாய்ப்புகளைச் சந்திக்கும் இடம்',
    'common.apply': 'விண்ணப்பிக்கவும்',
    'common.welcome': 'மீண்டும் வருக',
  },
  te: {
    'nav.home': 'హోమ్',
    'nav.about': 'మా గురించి',
    'nav.howItWorks': 'ఎలా పనిచేస్తుంది',
    'nav.opportunities': 'అవకాశాలు',
    'nav.login': 'లాగిన్',
    'nav.getStarted': 'ప్రారంభించండి',
    'nav.dashboard': 'డాష్‌బోర్డ్',
    'nav.profile': 'నా ప్రొఫైల్',
    'nav.assessments': 'నైపుణ్య పరీక్షలు',
    'nav.notifications': 'నోటిఫికేషన్లు',
    'nav.settings': 'సెట్టింగ్స్',
    'nav.logout': 'లాగ్ అవుట్',
    'hero.tagline': 'నైపుణ్యాలు అవకాశాలను కలిసే చోట',
    'common.apply': 'దరఖాస్తు చేయండి',
    'common.welcome': 'తిరిగి స్వాగతం',
  },
  kn: {
    'nav.home': 'ಮುಖಪುಟ',
    'nav.about': 'ನಮ್ಮ ಬಗ್ಗೆ',
    'nav.howItWorks': 'ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ',
    'nav.opportunities': 'ಅವಕಾಶಗಳು',
    'nav.login': 'ಲಾಗಿನ್',
    'nav.getStarted': 'ಪ್ರಾರಂಭಿಸಿ',
    'nav.dashboard': 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    'nav.profile': 'ನನ್ನ ಪ್ರೊಫೈಲ್',
    'nav.assessments': 'ಕೌಶಲ್ಯ ಮೌಲ್ಯಮಾಪನ',
    'nav.notifications': 'ಅಧಿಸೂಚನೆಗಳು',
    'nav.settings': 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
    'nav.logout': 'ಲಾಗ್ ಔಟ್',
    'hero.tagline': 'ಕೌಶಲ್ಯಗಳು ಅವಕಾಶಗಳನ್ನು ಭೇಟಿಯಾಗುವ ಸ್ಥಳ',
    'common.apply': 'ಅರ್ಜಿ ಸಲ್ಲಿಸಿ',
    'common.welcome': 'ಮರಳಿ ಸ್ವಾಗತ',
  },
  ml: {
    'nav.home': 'ഹോം',
    'nav.about': 'ഞങ്ങളെക്കുറിച്ച്',
    'nav.howItWorks': 'എങ്ങനെ പ്രവർത്തിക്കുന്നു',
    'nav.opportunities': 'അവസരങ്ങൾ',
    'nav.login': 'ലോഗിൻ',
    'nav.getStarted': 'ആരംഭിക്കുക',
    'nav.dashboard': 'ഡാഷ്‌ബോർഡ്',
    'nav.profile': 'എന്റെ പ്രൊഫൈൽ',
    'nav.assessments': 'കഴിവ് വിലയിരുത്തൽ',
    'nav.notifications': 'അറിയിപ്പുകൾ',
    'nav.settings': 'ക്രമീകരണങ്ങൾ',
    'nav.logout': 'ലോഗൗട്ട്',
    'hero.tagline': 'കഴിവുകൾ അവസരങ്ങളെ കാണുന്നിടം',
    'common.apply': 'അപേക്ഷിക്കുക',
    'common.welcome': 'വീണ്ടും സ്വാഗതം',
  },
  pa: {
    'nav.home': 'ਮੁੱਖ ਪੰਨਾ',
    'nav.about': 'ਸਾਡੇ ਬਾਰੇ',
    'nav.howItWorks': 'ਇਹ ਕਿਵੇਂ ਕੰਮ ਕਰਦਾ ਹੈ',
    'nav.opportunities': 'ਮੌਕੇ',
    'nav.login': 'ਲਾਗਇਨ',
    'nav.getStarted': 'ਸ਼ੁਰੂ ਕਰੋ',
    'nav.dashboard': 'ਡੈਸ਼ਬੋਰਡ',
    'nav.profile': 'ਮੇਰੀ ਪ੍ਰੋਫਾਈਲ',
    'nav.assessments': 'ਹੁਨਰ ਮੁਲਾਂਕਣ',
    'nav.notifications': 'ਸੂਚਨਾਵਾਂ',
    'nav.settings': 'ਸੈਟਿੰਗਾਂ',
    'nav.logout': 'ਲਾਗਆਊਟ',
    'hero.tagline': 'ਜਿੱਥੇ ਹੁਨਰ ਮੌਕਿਆਂ ਨੂੰ ਮਿਲਦੇ ਹਨ',
    'common.apply': 'ਅਰਜ਼ੀ ਦਿਓ',
    'common.welcome': 'ਮੁੜ ਜੀ ਆਇਆਂ ਨੂੰ',
  },
  ur: {
    'nav.home': 'ہوم',
    'nav.about': 'ہمارے بارے میں',
    'nav.howItWorks': 'طریقہ کار',
    'nav.opportunities': 'مواقع',
    'nav.login': 'لاگ ان',
    'nav.getStarted': 'شروع کریں',
    'nav.dashboard': 'ڈیش بورڈ',
    'nav.profile': 'میری پروفائل',
    'nav.assessments': 'مہارت کا جائزہ',
    'nav.notifications': 'اطلاعات',
    'nav.settings': 'ترتیبات',
    'nav.logout': 'لاگ آؤٹ',
    'hero.tagline': 'جہاں مہارت مواقع سے ملتی ہے',
    'common.apply': 'درخواست دیں',
    'common.welcome': 'خوش آمدید',
  },
};

/**
 * Built-in dictionary translation adapter.
 * Falls back cleanly to English when a key is not yet translated in the target language.
 * Ready to connect to an external Translation API (e.g. Google Cloud Translation / Bhashini)
 * for dynamic user-generated job descriptions and project summaries.
 */
export function t(lang: SupportedLanguage, key: TranslationKeys): string {
  const dict = TRANSLATIONS[lang];
  return dict?.[key] ?? EN[key] ?? key;
}

export function getLanguageCoverage(lang: SupportedLanguage): number {
  if (lang === 'en') return 100;
  const total = Object.keys(EN).length;
  const translated = Object.keys(TRANSLATIONS[lang] ?? {}).length;
  return Math.round((translated / total) * 100);
}

export function getLanguageDir(lang: SupportedLanguage): 'ltr' | 'rtl' {
  return SUPPORTED_LANGUAGES.find((l) => l.code === lang)?.dir ?? 'ltr';
}
