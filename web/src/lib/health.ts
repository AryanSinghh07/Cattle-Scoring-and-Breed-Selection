/**
 * Health help content. Every fact, sign and number comes from
 * NDDB (2024) Handbook of Good Dairy Husbandry Practices; `page` is the printed
 * page number. See docs/health-sources.md.
 *
 * This is guidance for farmers, not a diagnosis: medicines and doses are left
 * out on purpose; the action is always to call a veterinarian.
 */

type Text = { en: string; hi: string };
type List = { en: string[]; hi: string[] };

export type Urgency = "now" | "today" | "plan";
export type Group = "calving" | "udder" | "feeding" | "infectious" | "ticks" | "calves" | "other";

export type Condition = {
  id: string;
  group: Group;
  urgency: Urgency;
  /** printed page(s) in the NDDB 2024 handbook */
  page: string;
  /** people can catch it from animals */
  zoonotic?: boolean;
  name: Text;
  about: Text;
  signs: List;
  act: List;
  prevent: List;
};

export const HANDBOOK = {
  title: "NDDB (2024) Handbook of Good Dairy Husbandry Practices",
  url: "https://www.dairyknowledge.in/sites/default/files/pdfs/Pashupalan_Nirdeshika_English_2024.pdf",
};

/** Toll-free animal helpline for Mobile Veterinary Units (DAHD); available in many states. */
export const HELPLINE = {
  number: "1962",
  source: "https://pib.gov.in/PressReleasePage.aspx?PRID=1823690",
};

/** Normal values for a daily check (handbook p. 3). */
export const NORMALS = {
  breathsAdult: [10, 30],
  breathsCalf: [30, 50],
  rumenPerMinute: [2, 3],
  ruminationHours: [7, 10],
} as const;

export const CONDITIONS: Condition[] = [
  {
    id: "bloat",
    group: "feeding",
    urgency: "now",
    page: "41",
    name: { en: "Bloat", hi: "अफारा" },
    about: {
      en: "Too much gas trapped in the rumen. Severe bloat can kill quickly.",
      hi: "रूमेन (पेट) में बहुत गैस भर जाना। गंभीर अफारा जल्दी जान ले सकता है।",
    },
    signs: {
      en: ["The left side of the belly balloons out", "Kicks at its belly or stands with back legs wide apart", "Difficulty breathing"],
      hi: ["पेट का बायाँ हिस्सा गुब्बारे की तरह फूल जाता है", "पेट पर लात मारता है या पिछले पैर फैलाकर खड़ा रहता है", "साँस लेने में कठिनाई"],
    },
    act: {
      en: ["Call the vet at once. If the animal struggles to breathe, any delay can kill it", "Something stuck in the throat can also cause bloat. Tell the vet if you suspect it"],
      hi: ["तुरंत पशु-चिकित्सक को बुलाएँ। साँस में तकलीफ़ हो तो ज़रा-सी देर भी जानलेवा हो सकती है", "गले में कुछ फँसने से भी अफारा होता है। ऐसा लगे तो डॉक्टर को बताएँ"],
    },
    prevent: {
      en: [
        "Don't turn animals onto wet pasture in the morning",
        "Don't let very hungry animals graze lush pasture; give dry, cut grass first",
        "Clover, lucerne (alfalfa) and other fast-growing green fodder are the riskiest",
        "Avoid feeding leftovers such as dry bread",
      ],
      hi: [
        "सुबह गीले चरागाह में पशु न छोड़ें",
        "बहुत भूखे पशु को हरे-भरे चरागाह में न चराएँ; पहले सूखी कटी घास दें",
        "बरसीम, लूसर्न (रिजका) और तेज़ी से बढ़ने वाला हरा चारा सबसे ज़्यादा ख़तरनाक",
        "बची हुई सूखी रोटी/ब्रेड जैसा खाना न खिलाएँ",
      ],
    },
  },
  {
    id: "milk-fever",
    group: "calving",
    urgency: "now",
    page: "36",
    name: { en: "Milk fever (low calcium)", hi: "दुग्ध ज्वर (कैल्शियम की कमी)" },
    about: {
      en: "Low calcium in the blood, usually within 72 hours of calving. Despite the name, there is no fever.",
      hi: "ब्याने के 72 घंटों के भीतर खून में कैल्शियम की कमी। नाम के बावजूद बुख़ार नहीं होता।",
    },
    signs: {
      en: [
        "Early: excitable, fine trembling over the flank, ear twitching, head bobbing",
        "Cannot stand; lies with the neck turned to one side, then flat on its side",
        "Last stage: unconscious, body colder than normal",
      ],
      hi: [
        "शुरुआत: बेचैनी, कोख पर हल्की कँपकँपी, कान फड़कना, सिर हिलाना",
        "खड़ी नहीं हो पाती; गर्दन एक ओर मोड़कर बैठती है, फिर करवट लेट जाती है",
        "आख़िरी चरण: बेहोशी, शरीर सामान्य से ठंडा",
      ],
    },
    act: {
      en: ["Call the vet immediately. Animals respond to treatment quickly, but die if left untreated", "Some relapse within 24–48 hours, so keep watching"],
      hi: ["तुरंत पशु-चिकित्सक को बुलाएँ। इलाज से पशु जल्दी ठीक होता है, पर बिना इलाज के मर जाता है", "कुछ पशु 24–48 घंटे में फिर बीमार होते हैं, इसलिए नज़र रखें"],
    },
    prevent: {
      en: ["Don't feed extra calcium supplements in late pregnancy", "Taking all the milk in the first 48 hours after calving can trigger it in some cows"],
      hi: ["गर्भ के आख़िरी दिनों में ज़्यादा कैल्शियम सप्लीमेंट न दें", "ब्याने के पहले 48 घंटों में पूरा दूध निकालने से कुछ गायों में यह हो सकता है"],
    },
  },
  {
    id: "prolapse",
    group: "calving",
    urgency: "now",
    page: "38",
    name: { en: "Uterus comes out (prolapse)", hi: "बच्चेदानी बाहर आना (प्रोलैप्स)" },
    about: {
      en: "The womb comes out through the vulva, before or after calving. More common in buffaloes.",
      hi: "ब्याने से पहले या बाद में बच्चेदानी योनि से बाहर आ जाती है। भैंसों में ज़्यादा।",
    },
    signs: { en: ["A large red mass hangs out from behind the animal"], hi: ["पशु के पीछे से बड़ा लाल मांस का गोला लटकता दिखता है"] },
    act: {
      en: [
        "Rest the mass gently on a clean surface and protect it from dirt, flies and birds",
        "Do not remove anything or push it back. This can cause severe bleeding",
        "If it is very dirty, wash it gently with saline (salt) water",
        "Call the vet as soon as possible",
      ],
      hi: [
        "बाहर आए हिस्से को धीरे से साफ़ सतह पर रखें और गंदगी, मक्खियों व पक्षियों से बचाएँ",
        "कुछ भी निकालने या अंदर धकेलने की कोशिश न करें। इससे बहुत ख़ून बह सकता है",
        "बहुत गंदा हो तो नमक वाले पानी (सलाइन) से धीरे से धोएँ",
        "जल्द से जल्द पशु-चिकित्सक को बुलाएँ",
      ],
    },
    prevent: {
      en: ["Keep animals prone to it with the hindquarters slightly raised", "Before buying an animal, check near the vulva for stitch marks"],
      hi: ["जिन पशुओं में ख़तरा हो, उनका पिछला हिस्सा थोड़ा ऊँचा रखें", "पशु ख़रीदने से पहले योनि के पास टाँकों के निशान देखें"],
    },
  },
  {
    id: "retained-placenta",
    group: "calving",
    urgency: "today",
    page: "38",
    name: { en: "Afterbirth not coming out", hi: "जेर न गिरना" },
    about: {
      en: "The afterbirth normally comes out 3–8 hours after calving. If it is still in after 12 hours, it is retained.",
      hi: "जेर सामान्यतः ब्याने के 3–8 घंटे में निकल जाती है। 12 घंटे बाद भी न निकले तो इसे जेर रुकना कहते हैं।",
    },
    signs: {
      en: ["Afterbirth still inside or hanging 12 hours after calving", "More likely after an abortion, a difficult birth, milk fever or twins"],
      hi: ["ब्याने के 12 घंटे बाद भी जेर अंदर या लटकी हुई", "गर्भपात, कठिन प्रसव, दुग्ध ज्वर या जुड़वाँ होने पर ज़्यादा संभावना"],
    },
    act: {
      en: ["Never pull the afterbirth yourself", "Call the vet. This avoids womb infection and blood poisoning, which can kill", "Bury the removed afterbirth deep, and don't handle it with bare hands"],
      hi: ["जेर को ख़ुद कभी न खींचें", "पशु-चिकित्सक को बुलाएँ। इससे बच्चेदानी के संक्रमण और ख़ून में ज़हर फैलने से बचाव होता है, जो जानलेवा हो सकता है", "निकाली गई जेर को गहरा गाड़ें और नंगे हाथों से न छुएँ"],
    },
    prevent: { en: [], hi: [] },
  },
  {
    id: "ketosis",
    group: "calving",
    urgency: "today",
    page: "37",
    name: { en: "Ketosis", hi: "कीटोसिस" },
    about: {
      en: "An energy shortage in milking animals, usually in the first 2 months after calving.",
      hi: "दूध देने वाले पशुओं में ऊर्जा की कमी, आमतौर पर ब्याने के बाद पहले 2 महीनों में।",
    },
    signs: {
      en: [
        "Eats a little less, gives less milk, dull; firm dung covered in mucus",
        "Later: marked weight loss, licks or chews odd things, humped back",
        "Some stagger, circle, press their head against things or turn aggressive",
      ],
      hi: [
        "थोड़ा कम खाना, कम दूध, सुस्ती; सख़्त गोबर पर चिकनी परत",
        "बाद में: तेज़ी से वज़न घटना, अजीब चीज़ें चाटना-चबाना, कमर झुकाकर खड़े रहना",
        "कुछ पशु लड़खड़ाते, गोल घूमते, सिर टिकाते या आक्रामक हो जाते हैं",
      ],
    },
    act: {
      en: ["Call the vet when you see these signs", "Without treatment, milk falls to almost nothing. It often comes back in later lactations"],
      hi: ["ये लक्षण दिखें तो पशु-चिकित्सक को बुलाएँ", "इलाज न हो तो दूध लगभग ख़त्म हो जाता है। अगले ब्यांत में यह फिर हो सकता है"],
    },
    prevent: {
      en: ["Feed well in late lactation and the dry period", "Aim for body condition 3.5 (on the 1–5 scale) at calving", "Avoid sudden feed changes and overfeeding"],
      hi: ["ब्यांत के आख़िर और सूखे समय में अच्छा आहार दें", "ब्याने के समय शारीरिक स्थिति 3.5 (1–5 पैमाने पर) रखें", "अचानक चारा बदलने और ज़्यादा खिलाने से बचें"],
    },
  },
  {
    id: "mastitis",
    group: "udder",
    urgency: "now",
    page: "44–45",
    name: { en: "Mastitis (udder infection)", hi: "थनैला (मैस्टाइटिस)" },
    about: {
      en: "Inflammation of the udder, mostly from bacteria. Exotic and crossbred cows are most at risk, and buffaloes the least.",
      hi: "थन/अयन की सूजन, ज़्यादातर बैक्टीरिया से। विदेशी और संकर गायों में सबसे ज़्यादा ख़तरा, भैंसों में सबसे कम।",
    },
    signs: {
      en: ["Udder visibly swollen and inflamed", "Visible changes in the milk", "Milk yield drops"],
      hi: ["अयन में साफ़ दिखती सूजन", "दूध में साफ़ दिखता बदलाव", "दूध कम हो जाता है"],
    },
    act: {
      en: [
        "Call the vet immediately. Treatment within 2–3 hours gives the best chance; delay can cost the udder or the animal",
        "Throw away the milk for at least 4 days after treatment ends, or as long as the vet says",
      ],
      hi: [
        "तुरंत पशु-चिकित्सक को बुलाएँ। 2–3 घंटे में इलाज से ठीक होने की सबसे अच्छी संभावना; देर से अयन या पशु तक जा सकता है",
        "इलाज ख़त्म होने के बाद कम से कम 4 दिन, या डॉक्टर के कहे अनुसार, दूध फेंक दें",
      ],
    },
    prevent: {
      en: [
        "Wash the udder with clean water and dry it with a separate clean cloth for each animal",
        "Milk quickly, completely and cleanly; milk animals with long-term mastitis last",
        "Dip the teats right after milking, and keep the animal standing for 30–45 minutes",
        "Keep the shed floor dry and free of holes, and control flies",
      ],
      hi: [
        "अयन को साफ़ पानी से धोएँ और हर पशु के लिए अलग साफ़ कपड़े से पोंछें",
        "जल्दी, पूरा और साफ़-सफ़ाई से दुहें; पुराने थनैला वाले पशु को सबसे आख़िर में दुहें",
        "दुहने के तुरंत बाद थन डुबोएँ (टीट डिप) और पशु को 30–45 मिनट खड़ा रखें",
        "बाड़े का फ़र्श सूखा और बिना गड्ढों के रखें, मक्खियाँ नियंत्रित करें",
      ],
    },
  },
  {
    id: "calf-diarrhoea",
    group: "calves",
    urgency: "today",
    page: "11",
    name: { en: "Diarrhoea in calves", hi: "बछड़ों में दस्त" },
    about: {
      en: "Calves with diarrhoea lose water and salts fast and can die very quickly.",
      hi: "दस्त में बछड़े तेज़ी से पानी और नमक खोते हैं और बहुत जल्दी मर सकते हैं।",
    },
    signs: {
      en: [
        "Loose dung",
        "Weak, sunken eyes; pinched skin on the neck takes 2–6 seconds to fall back",
        "Danger: lying down, very sunken eyes, dry gums, skin stays up longer than 6 seconds",
      ],
      hi: [
        "पतला गोबर",
        "कमज़ोरी, धँसी आँखें; गर्दन की चमड़ी चुटकी से उठाने पर 2–6 सेकंड में वापस जाती है",
        "ख़तरा: लेटा रहना, बहुत धँसी आँखें, सूखे मसूड़े, चमड़ी 6 सेकंड से ज़्यादा उठी रहती है",
      ],
    },
    act: {
      en: [
        "Give 2–4 litres of electrolyte solution a day, on top of the calf's normal milk",
        "Home solution for 1 litre of warm water: 5 teaspoons of glucose, 1 teaspoon of baking soda and 1 teaspoon of table salt. Use glucose, not table sugar",
        "Call the vet early. If the calf cannot stand or the skin stays up over 6 seconds, it needs a drip immediately",
      ],
      hi: [
        "सामान्य दूध के अलावा रोज़ 2–4 लीटर इलेक्ट्रोलाइट घोल पिलाएँ",
        "घर का घोल, 1 लीटर गुनगुने पानी में: 5 चम्मच ग्लूकोज़, 1 चम्मच खाने का सोडा और 1 चम्मच नमक। चीनी नहीं, ग्लूकोज़ ही डालें",
        "जल्दी पशु-चिकित्सक को बुलाएँ। बछड़ा खड़ा न हो पाए या चमड़ी 6 सेकंड से ज़्यादा उठी रहे तो तुरंत ड्रिप चाहिए",
      ],
    },
    prevent: {
      en: ["Feed enough colostrum (first milk) within 6 hours of birth", "Keep the calf in a clean, dry place", "Clean the udder before the calf suckles"],
      hi: ["जन्म के 6 घंटे के भीतर भरपूर खीस (पहला दूध) पिलाएँ", "बछड़े को साफ़, सूखी जगह रखें", "बछड़े के दूध पीने से पहले अयन साफ़ करें"],
    },
  },
  {
    id: "fmd",
    group: "infectious",
    urgency: "today",
    page: "13",
    name: { en: "Foot and mouth disease (FMD)", hi: "खुरपका-मुँहपका (FMD)" },
    about: {
      en: "A highly contagious virus. It rarely kills adults but cuts milk, fertility and work power for life. It is usually fatal in calves.",
      hi: "बहुत तेज़ी से फैलने वाला वायरस। बड़े पशु कम मरते हैं पर दूध, प्रजनन और काम की ताक़त जीवन भर घट जाती है। बछड़ों में अक्सर जानलेवा।",
    },
    signs: {
      en: ["Sudden drop in milk or working power", "Fever, watery nose and heavy drooling", "Blisters on the tongue, gums and lips, between the hooves (lameness) and on the teats"],
      hi: ["दूध या काम की ताक़त में अचानक गिरावट", "बुख़ार, नाक से पानी और बहुत लार", "जीभ, मसूड़ों, होंठों, खुरों के बीच (लंगड़ापन) और थनों पर छाले"],
    },
    act: {
      en: [
        "Separate the sick animal at once",
        "Contact the vet; treatment eases the symptoms while the disease runs its course",
        "Tell the animal husbandry authorities quickly so they can stop the spread",
        "Destroy feed the sick animal touched, and clean tools and the shed with 4% washing soda (sodium carbonate) solution",
      ],
      hi: [
        "बीमार पशु को तुरंत अलग करें",
        "पशु-चिकित्सक से संपर्क करें; इलाज से तकलीफ़ कम होती है, बीमारी अपना समय लेती है",
        "पशुपालन विभाग को जल्दी सूचना दें ताकि फैलाव रोका जा सके",
        "बीमार पशु का छुआ चारा नष्ट करें; औज़ार और बाड़ा 4% कपड़े धोने के सोडे (सोडियम कार्बोनेट) के घोल से साफ़ करें",
      ],
    },
    prevent: {
      en: ["Vaccinate animals from 4 months of age, with a booster after 1 month, then every 6 months"],
      hi: ["4 महीने की उम्र से टीका, 1 महीने बाद बूस्टर, फिर हर 6 महीने"],
    },
  },
  {
    id: "hs",
    group: "infectious",
    urgency: "now",
    page: "14",
    name: { en: "Haemorrhagic septicaemia (HS)", hi: "गलघोंटू (HS)" },
    about: {
      en: "A fast bacterial disease, usually in the monsoon. Up to 80% of affected animals may die. Buffaloes are more at risk than cattle.",
      hi: "तेज़ फैलने वाला बैक्टीरियल रोग, ज़्यादातर बरसात में। 80% तक बीमार पशु मर सकते हैं। गायों से ज़्यादा भैंसों में ख़तरा।",
    },
    signs: {
      en: ["High fever and a sudden fall in milk", "Drooling and a watery nose", "Large swelling of the throat; hard breathing with a grunting sound"],
      hi: ["तेज़ बुख़ार और दूध में अचानक गिरावट", "लार और नाक से पानी", "गले में भारी सूजन; घुरघुराहट के साथ कठिन साँस"],
    },
    act: {
      en: ["Call the vet at the very first sign of fever. Treatment works only very early; the animal can die within 1–2 days", "Separate the sick animal, and keep feed, fodder and water clean"],
      hi: ["बुख़ार दिखते ही तुरंत पशु-चिकित्सक को बुलाएँ। इलाज बहुत शुरू में ही काम करता है; पशु 1–2 दिन में मर सकता है", "बीमार पशु को अलग करें और चारा-पानी साफ़ रखें"],
    },
    prevent: {
      en: ["Where HS is common, vaccinate animals 6 months and older every year before the monsoon", "Avoid crowding animals in the wet season"],
      hi: ["जहाँ गलघोंटू आम है, 6 महीने से बड़े पशुओं को हर साल बरसात से पहले टीका लगवाएँ", "बरसात में पशुओं को भीड़ में न रखें"],
    },
  },
  {
    id: "bq",
    group: "infectious",
    urgency: "now",
    page: "15",
    name: { en: "Black quarter (BQ)", hi: "लंगड़ी बुख़ार (BQ)" },
    about: {
      en: "A bacterial disease that mostly strikes healthy cattle aged 6 months to 2 years. Buffaloes usually get a milder form.",
      hi: "बैक्टीरियल रोग, जो ज़्यादातर 6 महीने से 2 साल के स्वस्थ गोवंश को होता है। भैंसों में आमतौर पर हल्का।",
    },
    signs: {
      en: [
        "Sudden high fever (107–108 °F); stops eating and chewing the cud",
        "Hot, painful swelling on the hindquarters causing lameness; it crackles when pressed",
        "Death can follow within 24–48 hours",
      ],
      hi: [
        "अचानक तेज़ बुख़ार (107–108 °F); खाना और जुगाली बंद",
        "पुट्ठों पर गर्म, दर्दनाक सूजन से लंगड़ापन; दबाने पर चरचराहट",
        "24–48 घंटे में मौत हो सकती है",
      ],
    },
    act: { en: ["Call the vet immediately. Treatment can work only in the early stage"], hi: ["तुरंत पशु-चिकित्सक को बुलाएँ। इलाज सिर्फ़ शुरुआती चरण में काम कर सकता है"] },
    prevent: {
      en: ["Where BQ is common, vaccinate animals 6 months and older every year before the monsoon", "Sprinkle lime over a carcass when burying it"],
      hi: ["जहाँ यह आम है, 6 महीने से बड़े पशुओं को हर साल बरसात से पहले टीका लगवाएँ", "मरे पशु को गाड़ते समय ऊपर चूना छिड़कें"],
    },
  },
  {
    id: "brucellosis",
    group: "infectious",
    urgency: "today",
    page: "16",
    zoonotic: true,
    name: { en: "Brucellosis (contagious abortion)", hi: "ब्रूसेलोसिस (संक्रामक गर्भपात)" },
    about: {
      en: "A bacterial disease that causes abortion after the 5th month of pregnancy. There is no cure once an animal is infected. People can catch it from raw milk or birth fluids.",
      hi: "बैक्टीरियल रोग जो गर्भ के 5वें महीने के बाद गर्भपात कराता है। संक्रमित पशु का कोई इलाज नहीं। लोगों को कच्चे दूध या प्रसव के तरल से हो सकता है।",
    },
    signs: {
      en: ["Abortion from the 5th month of pregnancy", "Afterbirth retained, weak calves, repeat breeding", "Swollen joints"],
      hi: ["गर्भ के 5वें महीने से गर्भपात", "जेर रुकना, कमज़ोर बछड़े, बार-बार गर्मी में आना", "जोड़ों में सूजन"],
    },
    act: {
      en: [
        "Treat any abortion from the 5th month as possible brucellosis. Isolate the animal for at least 20 days and ask the vet to test",
        "Bury the aborted calf, afterbirth and bedding at least 4 feet deep with plenty of lime",
        "Don't touch these with bare hands, and disinfect the shed",
      ],
      hi: [
        "5वें महीने के बाद किसी भी गर्भपात को ब्रूसेलोसिस मानें। पशु को कम से कम 20 दिन अलग रखें और डॉक्टर से जाँच कराएँ",
        "गिरे बच्चे, जेर और बिछावन को भरपूर चूने के साथ कम से कम 4 फ़ुट गहरा गाड़ें",
        "इन्हें नंगे हाथों से न छुएँ और बाड़ा कीटाणुरहित करें",
      ],
    },
    prevent: {
      en: ["Vaccinate female calves aged 4–8 months, once in their life (not male calves)"],
      hi: ["4–8 महीने की मादा बछियों को जीवन में एक बार टीका (नर बछड़ों को नहीं)"],
    },
  },
  {
    id: "lumpy-skin",
    group: "infectious",
    urgency: "today",
    page: "28",
    name: { en: "Lumpy skin disease", hi: "लम्पी त्वचा रोग" },
    about: { en: "A virus spread by biting insects and ticks.", hi: "काटने वाले कीड़ों और किलनी से फैलने वाला वायरस।" },
    signs: {
      en: ["Fever and a big drop in milk", "Firm, round lumps 2–5 cm across all over the body within 48 hours of the fever", "Swollen lymph nodes, watery eyes and nose, drooling"],
      hi: ["बुख़ार और दूध में भारी गिरावट", "बुख़ार के 48 घंटे में पूरे शरीर पर 2–5 सेमी की सख़्त, गोल गाँठें", "सूजी गिल्टियाँ, आँख-नाक से पानी, लार"],
    },
    act: { en: ["Call the vet immediately"], hi: ["तुरंत पशु-चिकित्सक को बुलाएँ"] },
    prevent: { en: ["Control ticks and biting insects"], hi: ["किलनी और काटने वाले कीड़ों पर नियंत्रण रखें"] },
  },
  {
    id: "tick-fever",
    group: "ticks",
    urgency: "today",
    page: "19, 30",
    name: { en: "Tick fevers (babesiosis, anaplasmosis, theileriosis)", hi: "किलनी बुख़ार (बबेसियोसिस, एनाप्लाज़्मोसिस, थाइलेरियोसिस)" },
    about: {
      en: "Blood infections spread by ticks. Young exotic and crossbred cattle get theileriosis badly; Indian breeds resist it better.",
      hi: "किलनी से फैलने वाले ख़ून के संक्रमण। विदेशी और संकर बछड़ों में थाइलेरियोसिस गंभीर; देसी नस्लें ज़्यादा प्रतिरोधी।",
    },
    signs: {
      en: ["Fever and a sharp fall in milk", "Pale or yellow eyes and gums (anaemia, jaundice)", "Red or dark urine (babesiosis)", "Swollen lymph nodes (theileriosis)"],
      hi: ["बुख़ार और दूध में तेज़ गिरावट", "पीली या फीकी आँखें और मसूड़े (ख़ून की कमी, पीलिया)", "लाल या गहरे रंग का पेशाब (बबेसियोसिस)", "सूजी गिल्टियाँ (थाइलेरियोसिस)"],
    },
    act: { en: ["Call the vet early. These can be cured if treated early; delay can kill"], hi: ["जल्दी पशु-चिकित्सक को बुलाएँ। जल्दी इलाज से ठीक हो सकते हैं; देर जानलेवा"] },
    prevent: {
      en: ["Control ticks regularly", "Vaccinate exotic and crossbred cattle against theileriosis once, from 3 months of age"],
      hi: ["नियमित रूप से किलनी नियंत्रण करें", "विदेशी और संकर गोवंश को 3 महीने की उम्र से एक बार थाइलेरियोसिस का टीका"],
    },
  },
  {
    id: "foot-rot",
    group: "other",
    urgency: "today",
    page: "25",
    name: { en: "Foot rot (lameness)", hi: "खुर सड़न (लंगड़ापन)" },
    about: {
      en: "A bacterial infection of the foot. Stony ground, sharp gravel and wet, dirty floors make it more likely.",
      hi: "पैर का बैक्टीरियल संक्रमण। पथरीली ज़मीन, नुकीली बजरी और गीला-गंदा फ़र्श इसकी संभावना बढ़ाते हैं।",
    },
    signs: {
      en: ["Swelling between the claws with a foul smell", "Severe lameness: holds the leg up; hind feet most often", "Fever, off feed, less milk"],
      hi: ["खुरों के बीच सूजन और बदबू", "तेज़ लंगड़ापन: पैर ऊपर उठाए रखना; ज़्यादातर पिछले पैर", "बुख़ार, खाना कम, दूध कम"],
    },
    act: {
      en: ["Call the vet promptly; it needs medicine by injection, not just on the foot", "If there is no improvement in 3–4 days, the infection may have gone deep", "Keep the animal apart until the lameness is gone"],
      hi: ["जल्दी पशु-चिकित्सक को बुलाएँ; केवल ऊपर से नहीं, इंजेक्शन से दवा चाहिए", "3–4 दिन में सुधार न हो तो संक्रमण गहरा हो सकता है", "लंगड़ापन ख़त्म होने तक पशु को अलग रखें"],
    },
    prevent: {
      en: ["Keep feet clean and dry, and remove sharp objects", "Drain the ground around water troughs, gates and paths", "A footbath (5% copper sulphate and 10% zinc sulphate) helps prevent it"],
      hi: ["खुर साफ़ और सूखे रखें, नुकीली चीज़ें हटाएँ", "पानी की हौदी, दरवाज़ों और रास्तों के आसपास पानी न रुकने दें", "फ़ुटबाथ (5% कॉपर सल्फ़ेट और 10% ज़िंक सल्फ़ेट) बचाव में मदद करता है"],
    },
  },
  {
    id: "heat-stress",
    group: "other",
    urgency: "today",
    page: "105–108",
    name: { en: "Heat stress", hi: "गर्मी का तनाव (लू)" },
    about: {
      en: "Hot, humid weather cuts feed intake, milk and fertility, and severe heat stress can kill.",
      hi: "गर्म और उमस भरे मौसम में खाना, दूध और प्रजनन घटता है; गंभीर गर्मी जानलेवा हो सकती है।",
    },
    signs: {
      en: ["Fast panting with drool or foam (over 70 breaths a minute)", "Danger: open-mouth breathing with the tongue out and neck stretched", "Eats less, drinks more, gives less milk"],
      hi: ["तेज़ हाँफना, मुँह से लार या झाग (मिनट में 70 से ज़्यादा साँस)", "ख़तरा: जीभ बाहर निकालकर, गर्दन तानकर मुँह खोलकर साँस लेना", "कम खाना, ज़्यादा पानी पीना, कम दूध"],
    },
    act: {
      en: [
        "Move the animal into shade and give plenty of clean water; a cow needs about 100 litres a day in the heat",
        "Spray or mist water on the body, at least three times an hour",
        "Improve air flow with fans or open ventilation",
      ],
      hi: [
        "पशु को छाया में ले जाएँ और भरपूर साफ़ पानी दें; गर्मी में गाय को रोज़ लगभग 100 लीटर पानी चाहिए",
        "शरीर पर पानी का छिड़काव/फुहार करें, घंटे में कम से कम तीन बार",
        "पंखे या खुले रोशनदान से हवा का बहाव बढ़ाएँ",
      ],
    },
    prevent: {
      en: ["Give shade: a thatched roof at least 9 feet high, or trees", "Feed in the morning, evening and night, and graze only in the early morning and evening", "Keep drinking water in the shade"],
      hi: ["छाया दें: कम से कम 9 फ़ुट ऊँची छप्पर की छत, या पेड़", "सुबह, शाम और रात में खिलाएँ; चराई सिर्फ़ सुबह जल्दी और शाम को", "पीने का पानी छाया में रखें"],
    },
  },
  {
    id: "poisoning",
    group: "feeding",
    urgency: "now",
    page: "52–53",
    name: { en: "Poisoning (young sorghum, pesticides)", hi: "ज़हर (कच्ची ज्वार, कीटनाशक)" },
    about: {
      en: "Young sorghum, tapioca leaves and some grasses can release cyanide. Tick sprays and crop pesticides (organophosphates) are poisons too.",
      hi: "कच्ची ज्वार, टैपिओका की पत्तियाँ और कुछ घासें साइनाइड बना सकती हैं। किलनी की दवा और फ़सल के कीटनाशक (ऑर्गनोफ़ॉस्फ़ेट) भी ज़हर हैं।",
    },
    signs: {
      en: [
        "Cyanide (15–20 minutes to a few hours after eating): excitement, fast hard breathing, drooling, collapse within an hour",
        "Pesticide: heavy drooling, frequent urination, diarrhoea, twitching muscles, tiny pupils, fits",
      ],
      hi: [
        "साइनाइड (खाने के 15–20 मिनट से कुछ घंटे में): बेचैनी, तेज़ और कठिन साँस, लार, एक घंटे में गिर पड़ना",
        "कीटनाशक: बहुत लार, बार-बार पेशाब, दस्त, मांसपेशियाँ फड़कना, बहुत छोटी पुतलियाँ, दौरे",
      ],
    },
    act: {
      en: ["Call the vet immediately. Treatment works well if it is given in time", "Take away the suspected fodder or pesticide"],
      hi: ["तुरंत पशु-चिकित्सक को बुलाएँ। समय पर इलाज बहुत असरदार है", "संदिग्ध चारा या कीटनाशक हटा दें"],
    },
    prevent: {
      en: [
        "Don't feed young sorghum; it should be several feet tall. Wait until risky grasses are 15–18 inches tall",
        "Wash pesticide-sprayed fodder before feeding it",
        "Give water before spraying ticks, follow the label, and don't spray calves under 3 months or sick animals",
        "Keep pesticide containers away from animals and feed",
      ],
      hi: [
        "कच्ची ज्वार न खिलाएँ; वह कई फ़ुट ऊँची होनी चाहिए। जोखिम वाली घास 15–18 इंच की होने तक रुकें",
        "कीटनाशक छिड़का चारा धोकर खिलाएँ",
        "किलनी की दवा छिड़कने से पहले पानी पिलाएँ, लेबल के अनुसार छिड़कें, 3 महीने से छोटे बछड़ों और बीमार पशुओं पर न छिड़कें",
        "कीटनाशक के डिब्बे पशुओं और चारे से दूर रखें",
      ],
    },
  },
  {
    id: "rabies",
    group: "infectious",
    urgency: "now",
    page: "18",
    zoonotic: true,
    name: { en: "Rabies (after a dog bite)", hi: "रेबीज़ (कुत्ते के काटने के बाद)" },
    about: {
      en: "A deadly virus, mostly from the bite of a rabid dog. People can catch it too.",
      hi: "जानलेवा वायरस, ज़्यादातर पागल कुत्ते के काटने से। इंसानों को भी हो सकता है।",
    },
    signs: {
      en: ["Over-excited, drooling, hoarse bellowing", "Aggression or paralysis", "Signs can appear 3 weeks to 5–6 months after the bite; once they do, the animal will die"],
      hi: ["बहुत बेचैनी, लार, भारी आवाज़ में रँभाना", "आक्रामकता या लकवा", "लक्षण काटने के 3 हफ़्ते से 5–6 महीने बाद दिख सकते हैं; दिखने के बाद पशु बचता नहीं"],
    },
    act: {
      en: ["Wash the bite under running water for 5–10 minutes, then gently with bath soap", "Call the vet immediately for after-bite vaccination"],
      hi: ["काटे हुए घाव को 5–10 मिनट बहते पानी में धोएँ, फिर नहाने के साबुन से धीरे से", "काटने के बाद के टीके के लिए तुरंत पशु-चिकित्सक को बुलाएँ"],
    },
    prevent: { en: ["Vaccinate pet dogs and cats every year"], hi: ["पालतू कुत्तों और बिल्लियों को हर साल टीका लगवाएँ"] },
  },
  {
    id: "anthrax",
    group: "infectious",
    urgency: "now",
    page: "19",
    zoonotic: true,
    name: { en: "Anthrax (sudden death)", hi: "एंथ्रेक्स (अचानक मौत)" },
    about: {
      en: "A very deadly bacterial disease. Its spores survive in soil for up to 30 years. People can catch it.",
      hi: "बहुत जानलेवा बैक्टीरियल रोग। इसके बीजाणु मिट्टी में 30 साल तक जीवित रहते हैं। इंसानों को भी हो सकता है।",
    },
    signs: {
      en: ["High fever and difficulty breathing", "Bleeding from the nose, mouth or other openings", "Sudden death"],
      hi: ["तेज़ बुख़ार और साँस में तकलीफ़", "नाक, मुँह या दूसरे छिद्रों से ख़ून", "अचानक मौत"],
    },
    act: {
      en: ["Never open the body of an animal that may have died of anthrax", "Call the vet immediately and ask what control steps to take"],
      hi: ["एंथ्रेक्स से मरे संदिग्ध पशु का शरीर कभी न खोलें", "तुरंत पशु-चिकित्सक को बुलाएँ और रोकथाम के उपाय पूछें"],
    },
    prevent: {
      en: ["Where anthrax is common, vaccinate every year, at least a month before it usually appears"],
      hi: ["जहाँ एंथ्रेक्स आम है, हर साल टीका लगवाएँ, आमतौर पर फैलने से कम से कम एक महीना पहले"],
    },
  },
];
