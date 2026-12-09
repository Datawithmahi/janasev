import type { LanguageCode, SchemeDomain, ServiceCaseStage } from '../types/janaseva';

export const LANGUAGES: { code: LanguageCode; label: string; native: string }[] = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'kn', label: 'Kannada', native: 'ಕನ್ನಡ' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी' },
  { code: 'te', label: 'Telugu', native: 'తెలుగు' },
];

export const DOMAIN_LABELS: Record<SchemeDomain | 'all', string> = {
  all: 'All Domains',
  agriculture: 'Agriculture',
  education: 'Education',
  healthcare: 'Healthcare',
  women_child: 'Women & Child',
  social_security: 'Social Security',
  housing_employment: 'Youth & Employment',
};

export const CASE_STAGES: ServiceCaseStage[] = [
  'Initial Categorization',
  'Priority Assessment',
  'Expert Assignment',
  'Resolution Delivery',
  'Satisfaction Verification',
];

export const UI_STRINGS: Record<
  LanguageCode,
  {
    heroTitle: string;
    heroSubtitle: string;
    voicePromptHint: string;
    sendLabel: string;
    recordStart: string;
    recordStop: string;
    navAssistant: string;
    navSchemes: string;
    navFamily: string;
    navCases: string;
    navGovernance: string;
    preliminaryDisclaimer: string;
  }
> = {
  en: {
    heroTitle: 'One Voice. Every Benefit. No Citizen Left Behind.',
    heroSubtitle:
      'Ask in Kannada, English, Hindi, or Telugu by voice or text. Every recommendation is backed by verified guidelines and transparent eligibility rules.',
    voicePromptHint: 'Speak or type your question about farming, scholarships, healthcare, or pensions...',
    sendLabel: 'Ask Assistant',
    recordStart: 'Speak',
    recordStop: 'Stop Recording',
    navAssistant: 'Assistant',
    navSchemes: 'Schemes',
    navFamily: 'Family Map',
    navCases: 'Case Desk',
    navGovernance: 'Governance',
    preliminaryDisclaimer:
      'Preliminary eligibility guidance only. Official sanction rests with the authorized government department.',
  },
  kn: {
    heroTitle: 'ಒಂದು ಧ್ವನಿ. ಪ್ರತಿಯೊಂದು ಸೌಲಭ್ಯ. ಯಾವ ನಾಗರಿಕರೂ ವಂಚಿತರಾಗದಿರಲಿ.',
    heroSubtitle:
      'ಕನ್ನಡ, ಇಂಗ್ಲಿಷ್, ಹಿಂದಿ ಅಥವಾ ತೆಲುಗಿನಲ್ಲಿ ಧ್ವನಿ ಅಥವಾ ಪಠ್ಯದ ಮೂಲಕ ಕೇಳಿ. ಪ್ರತಿಯೊಂದು ಶಿಫಾರಸು ಪರಿಶೀಲಿಸಿದ ಸರ್ಕಾರಿ ನಿಯಮಗಳನ್ನು ಆಧರಿಸಿದೆ.',
    voicePromptHint: 'ಕೃಷಿ, ವಿದ್ಯಾರ್ಥಿವೇತನ, ಆರೋಗ್ಯ ಅಥವಾ ಪಿಂಚಣಿ ಯೋಜನೆಗಳ ಬಗ್ಗೆ ಮಾತನಾಡಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ...',
    sendLabel: 'ಸಹಾಯ ಪಡೆಯಿರಿ',
    recordStart: 'ಮಾತನಾಡಿ',
    recordStop: 'ನಿಲ್ಲಿಸಿ',
    navAssistant: 'ಸಹಾಯಕ',
    navSchemes: 'ಯೋಜನೆಗಳು',
    navFamily: 'ಕುಟುಂಬ ನಕ್ಷೆ',
    navCases: 'ಸೇವಾ ಕೇಂದ್ರ',
    navGovernance: 'ಆಡಳಿತ',
    preliminaryDisclaimer:
      'ಇದು ಪ್ರಾಥಮಿಕ ಅರ್ಹತಾ ಮಾರ್ಗದರ್ಶನ ಮಾತ್ರ. ಅಂತಿಮ ಅನುಮೋದನೆ ಸಂಬಂಧಿತ ಸರ್ಕಾರಿ ಇಲಾಖೆಗೆ ಸೇರಿದೆ.',
  },
  hi: {
    heroTitle: 'एक आवाज़। हर लाभ। कोई भी नागरिक पीछे न छूटे।',
    heroSubtitle:
      'कन्नड़, अंग्रेजी, हिंदी या तेलुगु में आवाज़ या टेक्स्ट से पूछें। हर सिफारिश सत्यापित सरकारी दिशानिर्देशों और पारदर्शी नियमों पर आधारित है।',
    voicePromptHint: 'खेती, छात्रवृत्ति, स्वास्थ्य या पेंशन योजनाओं के बारे में बोलें या लिखें...',
    sendLabel: 'पूछें',
    recordStart: 'बोलें',
    recordStop: 'रिकॉर्डिंग रोकें',
    navAssistant: 'सहायक',
    navSchemes: 'योजनाएं',
    navFamily: 'परिवार मानचित्र',
    navCases: 'सेवा डेस्क',
    navGovernance: 'शासन',
    preliminaryDisclaimer:
      'यह केवल प्रारंभिक पात्रता मार्गदर्शन है। अंतिम स्वीकृति अधिकृत सरकारी विभाग द्वारा की जाती है।',
  },
  te: {
    heroTitle: 'ఒకే స్వరం. ప్రతి ప్రయోజనం. ఏ పౌరుడూ వెనుకబడకూడదు.',
    heroSubtitle:
      'కన్నడ, ఇంగ్లీష్, హిందీ లేదా తెలుగులో వాయిస్ లేదా టెక్స్ట్ ద్వారా అడగండి. ప్రతి సిఫార్సు ధృవీకరించిన ప్రభుత్వ నియమాలపై ఆధారపడి ఉంటుంది.',
    voicePromptHint: 'వ్యవసాయం, స్కాలర్‌షిప్, ఆరోగ్యం లేదా పెన్షన్ పథకాల గురించి మాట్లాడండి లేదా టైప్ చేయండి...',
    sendLabel: 'అడగండి',
    recordStart: 'మాట్లాడండి',
    recordStop: 'ఆపండి',
    navAssistant: 'సహాయకుడు',
    navSchemes: 'పథకాలు',
    navFamily: 'కుటుంబ మ్యాప్',
    navCases: 'సేవా కేంద్రం',
    navGovernance: 'పాలన',
    preliminaryDisclaimer:
      'ఇది ప్రాథమిక అర్హత మార్గదర్శనం మాత్రమే. తుది ఆమోదం సంబంధిత ప్రభుత్వ శాఖకు చెందుతుంది.',
  },
};

export interface DemoScenario {
  id: string;
  label: string;
  language: LanguageCode;
  prompt: string;
  tag: string;
}

export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: 'raichur-farmer-kn',
    label: 'Raichur Farmer (Kannada)',
    language: 'kn',
    prompt: 'ನಾನು ರಾಯಚೂರು ಜಿಲ್ಲೆಯ ರೈತ. ನನಗೆ ಸರ್ಕಾರದಿಂದ ಯಾವ ಯೋಜನೆಗಳ ಸಹಾಯ ಸಿಗುತ್ತದೆ?',
    tag: 'Kannada Voice Demo',
  },
  {
    id: 'student-scholarship-en',
    label: 'Undergraduate Student',
    language: 'en',
    prompt:
      'I am a 19-year-old OBC undergraduate student in Raichur from a farmer family with ₹95,000 income. Which scholarships apply to me?',
    tag: 'Education Rules',
  },
  {
    id: 'gruha-lakshmi-te',
    label: 'Woman Household Head (Telugu)',
    language: 'te',
    prompt:
      'నేను కర్ణాటకలో ఉండే గృహిణిని, మాకు BPL రేషన్ కార్డు ఉంది మరియు ఆదాయపు పన్ను కట్టము. గృహ లక్ష్మి పథకం అందుతుందా?',
    tag: 'Telugu NLU',
  },
  {
    id: 'senior-health-hi',
    label: 'Senior Pension & Health (Hindi)',
    language: 'hi',
    prompt:
      'मेरे 68 वर्षीय पिताजी कर्नाटक में रहते हैं और उनकी वार्षिक आय ₹18,000 है। क्या उन्हें पेंशन और आयुष्मान भारत मिलेगा?',
    tag: 'Hindi NLU',
  },
  {
    id: 'krishi-bhagya-review',
    label: 'Pending Verification Check',
    language: 'en',
    prompt: 'Can I get Krishi Bhagya farm pond subsidy in Karnataka right now?',
    tag: 'Safety Guardrail',
  },
  {
    id: 'abstention-test',
    label: 'Unverified Scheme Test',
    language: 'en',
    prompt: 'Tell me about the Pradhan Mantri Flying Car Subsidy 2030 scheme.',
    tag: 'Abstention Check',
  },
];
