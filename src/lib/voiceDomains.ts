export type DomainId =
  | 'civic'
  | 'healthcare'
  | 'education'
  | 'small-business'
  | 'everyday-access';

export interface VoiceSample {
  id: string;
  language: string;
  label: string;
  utterance: string;
  translation: string;
}

export interface VoiceDomain {
  id: DomainId;
  number: string;
  title: string;
  shortTitle: string;
  example: string;
  unlocks: string;
  pastelBg: string;
  badgeBg: string;
  imagePath: string;
  imageAlt: string;
  studioPromptPlaceholder: string;
  samples: VoiceSample[];
}

export interface LanguageOption {
  code: string;
  name: string;
  nativeLabel: string;
  bcp47: string;
}

export interface ChallengeRound {
  number: string;
  title: string;
  window: string;
  summary: string;
  deliverable: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'hi', name: 'Hindi', nativeLabel: 'हिन्दी', bcp47: 'hi-IN' },
  { code: 'ta', name: 'Tamil', nativeLabel: 'தமிழ்', bcp47: 'ta-IN' },
  { code: 'te', name: 'Telugu', nativeLabel: 'తెలుగు', bcp47: 'te-IN' },
  { code: 'bn', name: 'Bengali', nativeLabel: 'বাংলা', bcp47: 'bn-IN' },
  { code: 'mr', name: 'Marathi', nativeLabel: 'मराठी', bcp47: 'mr-IN' },
  { code: 'kn', name: 'Kannada', nativeLabel: 'ಕನ್ನಡ', bcp47: 'kn-IN' },
  { code: 'en', name: 'English / Hinglish', nativeLabel: 'English', bcp47: 'en-IN' },
];

export const VOICE_DOMAINS: VoiceDomain[] = [
  {
    id: 'civic',
    number: '01',
    title: 'Civic services',
    shortTitle: 'Civic',
    example: 'e.g. Voice-based grievance filing',
    unlocks: "Public services for people who can't fill a form",
    pastelBg: '#E6DEFA',
    badgeBg: '#EAE3FB',
    imagePath: '/src/assets/images/civic_services_office_1795936733536.jpg',
    imageAlt: 'Citizen speaking into a smartphone inside an Indian municipal office surrounded by paper files',
    studioPromptPlaceholder: 'Describe a street light outage, water supply issue, or ration card correction in any language...',
    samples: [
      {
        id: 'civic-hi',
        language: 'hi',
        label: 'Hindi · Streetlight outage',
        utterance: 'हमारे वार्ड 14 में गांधी नगर गली नंबर 3 की स्ट्रीट लाइट पाँच दिन से खराब है, रात में बहुत अँधेरा रहता है।',
        translation: 'Streetlight in Ward 14, Gandhi Nagar Lane 3 has been broken for five days.',
      },
      {
        id: 'civic-bn',
        language: 'bn',
        label: 'Bengali · Water supply',
        utterance: 'বেহালা ১৪ নম্বর ওয়ার্ডে গত তিন দিন ধরে পানীয় জলের লাইন থেকে নোংরা জল আসছে, দয়া করে পরীক্ষা করুন।',
        translation: 'Dirty drinking water coming from the supply line in Behala Ward 14 for three days.',
      },
      {
        id: 'civic-en',
        language: 'en',
        label: 'Hinglish · Road pothole',
        utterance: 'Indiranagar 12th Main bus stop ke paas bada pothole hai, baarish mein paani bhar jaata hai aur traffic rukta hai.',
        translation: 'Large pothole near Indiranagar 12th Main bus stop causing waterlogging.',
      },
    ],
  },
  {
    id: 'healthcare',
    number: '02',
    title: 'Healthcare',
    shortTitle: 'Healthcare',
    example: 'e.g. Symptom intake in regional languages',
    unlocks: 'Care for patients who think in their mother tongue',
    pastelBg: '#FADCEB',
    badgeBg: '#FCE2EF',
    imagePath: '/src/assets/images/healthcare_clinic_1795936733694.jpg',
    imageAlt: 'Elderly woman speaking with a rural clinic doctor holding a smartphone across a desk',
    studioPromptPlaceholder: 'Describe symptoms, duration, and patient age in your mother tongue...',
    samples: [
      {
        id: 'health-ta',
        language: 'ta',
        label: 'Tamil · Fever & cough',
        utterance: 'என் அம்மாவுக்கு மூன்று நாட்களாக இரவில் காய்ச்சலும் தொடர் இருமலும் உள்ளது, பசியும் குறைந்துள்ளது.',
        translation: 'My mother has had fever at night and persistent cough for three days with low appetite.',
      },
      {
        id: 'health-hi',
        language: 'hi',
        label: 'Hindi · Dizziness & BP',
        utterance: 'सुबह से चक्कर आ रहे हैं और सिर के पीछे हल्का दर्द है, मेरी उम्र 62 साल है और बीपी की दवा लेती हूँ।',
        translation: 'Feeling dizzy since morning with mild back-of-head ache; age 62, on blood pressure medicine.',
      },
      {
        id: 'health-te',
        language: 'te',
        label: 'Telugu · Child stomach ache',
        utterance: 'మా బాబుకు నిన్న రాత్రి నుండి కడుపు నొప్పి మరియు రెండుసార్లు వాంతులు అయ్యాయి.',
        translation: 'Our boy has had stomach pain and vomited twice since last night.',
      },
    ],
  },
  {
    id: 'education',
    number: '03',
    title: 'Education',
    shortTitle: 'Education',
    example: "e.g. Spoken quizzes in a student's own language",
    unlocks: 'Learning for first-generation students',
    pastelBg: '#DEE4FD',
    badgeBg: '#E3E8FE',
    imagePath: '/src/assets/images/education_classroom_1795936734248.jpg',
    imageAlt: 'Smiling Indian schoolchildren in blue uniforms gathered around their teacher in a sunlit classroom',
    studioPromptPlaceholder: 'Ask for a spoken quiz on science, math, or history—or speak your answer to the current question...',
    samples: [
      {
        id: 'edu-hi',
        language: 'hi',
        label: 'Hindi · Science quiz',
        utterance: 'कक्षा 7 के लिए पौधों में प्रकाश संश्लेषण पर एक आसान मौखिक प्रश्न पूछिए।',
        translation: 'Ask a simple oral quiz question on photosynthesis in plants for Class 7.',
      },
      {
        id: 'edu-mr',
        language: 'mr',
        label: 'Marathi · Fractions practice',
        utterance: 'अपूर्णांकांची बेरीज कशी करायची यावर एक सोपा तोंडी प्रश्न विचारा.',
        translation: 'Ask an easy spoken question on how to add fractions.',
      },
      {
        id: 'edu-en',
        language: 'en',
        label: 'Hinglish · Answer check',
        utterance: 'Photosynthesis mein plants sunlight, water aur carbon dioxide use karke apna khana banate hain.',
        translation: 'In photosynthesis, plants use sunlight, water, and carbon dioxide to make food.',
      },
    ],
  },
  {
    id: 'small-business',
    number: '04',
    title: 'Small business',
    shortTitle: 'Small Business',
    example: 'e.g. Voice bookkeeping for shopkeepers',
    unlocks: "Digital tools for India's kirana stores",
    pastelBg: '#FDE5D0',
    badgeBg: '#FEE9D6',
    imagePath: '/src/assets/images/small_business_kirana_1795936734970.jpg',
    imageAlt: 'Kirana shopkeeper speaking into a smartphone in front of stocked grocery shelves',
    studioPromptPlaceholder: 'Speak a sale or udhaar entry, e.g. "Ramesh ji ne 2 kilo chawal udhaar liya 140 rupaye"...',
    samples: [
      {
        id: 'biz-hi',
        language: 'hi',
        label: 'Hindi · Udhaar entry',
        utterance: 'रमेश भैया ने दो किलो आटा और एक लीटर सरसों तेल उधार लिया, कुल 265 रुपये लिख दो।',
        translation: 'Ramesh bhai took 2 kg flour and 1 litre mustard oil on credit, record ₹265.',
      },
      {
        id: 'biz-kn',
        language: 'kn',
        label: 'Kannada · Cash sale',
        utterance: 'ಐದು ಪ್ಯಾಕೆಟ್ ಹಾಲು ಮತ್ತು ಎರಡು ಬ್ರೆಡ್ ನಗದು ಮಾರಾಟ 190 ರೂಪಾಯಿ.',
        translation: 'Five packets of milk and two breads cash sale for ₹190.',
      },
      {
        id: 'biz-en',
        language: 'en',
        label: 'Hinglish · UPI payment',
        utterance: 'Sunita aunty ne 380 rupaye ka rashan liya aur UPI se cash de diya.',
        translation: 'Sunita aunty bought ₹380 groceries and paid via UPI.',
      },
    ],
  },
  {
    id: 'everyday-access',
    number: '05',
    title: 'Everyday access',
    shortTitle: 'Everyday Access',
    example: 'e.g. Hands-free apps for older users',
    unlocks: 'Independence for elders and people with disabilities',
    pastelBg: '#D5EFE3',
    badgeBg: '#DCF3E8',
    imagePath: '/src/assets/images/everyday_access_elder_1795936735617.jpg',
    imageAlt: 'Smiling silver-haired grandfather holding a smartphone outdoors with his young granddaughter',
    studioPromptPlaceholder: 'Ask to set a medicine reminder, explain a utility bill, or read a message aloud...',
    samples: [
      {
        id: 'acc-hi',
        language: 'hi',
        label: 'Hindi · Medicine reminder',
        utterance: 'रोज़ रात आठ बजे खाना खाने के बाद शुगर की गोली लेने का रिमाइंडर लगा दो।',
        translation: 'Set a daily 8 PM reminder after dinner to take the diabetes tablet.',
      },
      {
        id: 'acc-mr',
        language: 'mr',
        label: 'Marathi · Electricity bill',
        utterance: 'या महिन्याचे वीज बिल १,४२० रुपये आले आहे, ते भरण्याची शेवटची तारीख काय आहे ते सोप्या भाषेत सांग.',
        translation: 'This month electricity bill is ₹1,420; tell me the due date in simple words.',
      },
      {
        id: 'acc-en',
        language: 'en',
        label: 'English · Call doctor',
        utterance: 'Call Dr. Deshmukh clinic and remind me to carry last month blood test report tomorrow morning.',
        translation: 'Prepare call to Dr. Deshmukh clinic and morning report reminder.',
      },
    ],
  },
];

export const CHALLENGE_ROUNDS: ChallengeRound[] = [
  {
    number: '01',
    title: 'Voice Workflow Prototype',
    window: 'Week 1 · Concept & Flow',
    summary:
      'Pick one of the five tracks and map a zero-typing interaction from first spoken sentence to completed real-world action.',
    deliverable: 'Working voice flow + structured output schema',
  },
  {
    number: '02',
    title: 'Regional Dialect & Code-Switch Eval',
    window: 'Week 2 · Multilingual Accuracy',
    summary:
      'Test real Hinglish, Tanglish, and regional accents in noisy environments like kirana counters, clinic waiting rooms, and street corners.',
    deliverable: 'Benchmarked accuracy across 3+ Indian languages',
  },
  {
    number: '03',
    title: 'Live Field Demo Day',
    window: 'Week 3 · Real Users',
    summary:
      'Demonstrate hands-free completion with first-time users who never touch a keyboard, judged on speed, clarity, and dignity.',
    deliverable: 'Live 3-minute voice demonstration',
  },
];
