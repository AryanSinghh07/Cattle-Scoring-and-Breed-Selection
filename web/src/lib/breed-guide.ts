/**
 * Breed guide content for the 16 breeds the model knows.
 *
 * Every fact and number comes from the NDDB Dairy Knowledge Portal breed
 * articles ("Compiled by Animal Breeding Group, NDDB from the Information
 * System on Animal Genetic Resources of India (AGRI-IS), NBAGR, Karnal").
 * The source link for each breed is in `source`. See docs/breed-sources.md.
 * Milk yields are kg per lactation; fat is % in milk.
 */
import { BREEDS, type BreedInfo } from "./breeds";

type Text = { en: string; hi: string };
type List = { en: string[]; hi: string[] };

export type Purpose = "milk" | "dual" | "draught";

export type Milk = {
  avg: number;
  /** true when the source gives the average as "around" a value */
  approx?: boolean;
  min?: number;
  max?: number;
  fat?: number;
  fatMin?: number;
  fatMax?: number;
};

export type Photo = { file: string; page: string; artist: string; license: string; licenseUrl: string };

export type BreedGuide = BreedInfo & {
  purpose: Purpose;
  aka: List;
  home: Text;
  look: List;
  notes: List;
  milk: Milk;
  source: string;
  photo?: Photo;
};

const DK = "https://www.dairyknowledge.in/article/";
const BY_SA_3 = { license: "CC BY-SA 3.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0" };
const BY_SA_4 = { license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0" };
const commons = (file: string, artist: string, lic: typeof BY_SA_3): Photo => ({
  file,
  page: `https://commons.wikimedia.org/wiki/File:${file.replaceAll(" ", "_")}`,
  artist,
  ...lic,
});

type Entry = Omit<BreedGuide, keyof BreedInfo>;

const GUIDE: Record<string, Entry> = {
  gir: {
    purpose: "milk",
    aka: { en: ["Bhodali", "Desan", "Gujarati", "Kathiawari", "Sorthi", "Surati"], hi: ["भोडाली", "देसन", "गुजराती", "काठियावाड़ी", "सोरठी", "सुरती"] },
    home: { en: "Saurashtra region of Gujarat, named after the Gir forest", hi: "गुजरात का सौराष्ट्र क्षेत्र; नाम गिर वन से पड़ा" },
    look: {
      en: [
        "Red coat; some animals are speckled red",
        "Horns curve sideways, down and back, then up and inward: a half-moon shape",
        "Long, hanging ears folded like a leaf",
      ],
      hi: [
        "लाल रंग; कुछ पशु चितकबरे लाल होते हैं",
        "सींग बगल में नीचे-पीछे जाकर फिर ऊपर और अंदर मुड़ते हैं — आधे चाँद जैसे",
        "लंबे लटकते कान, पत्ते की तरह मुड़े हुए",
      ],
    },
    notes: {
      en: [
        "Tolerates stress well and resists many tropical diseases; gives more milk on less feed",
        "Bullocks pull heavy loads on sandy, black or rocky soil",
        "Also bred in Brazil, the USA, Venezuela and Mexico",
      ],
      hi: [
        "तनाव अच्छी तरह सहती है और कई उष्ण-कटिबंधीय बीमारियों से लड़ती है; कम चारे में अधिक दूध",
        "बैल रेतीली, काली या पथरीली मिट्टी पर भारी बोझ खींचते हैं",
        "ब्राज़ील, अमेरिका, वेनेज़ुएला और मेक्सिको में भी पाली जाती है",
      ],
    },
    // The source prints the range as "800 to 330 kg"; 3,300 is meant (see docs/breed-sources.md).
    milk: { avg: 2110, min: 800, max: 3300, fat: 4.6, fatMin: 3.9, fatMax: 5.1 },
    source: `${DK}gir`,
    photo: commons("Gir 01.JPG", "Pavanaja", BY_SA_3),
  },
  sahiwal: {
    purpose: "milk",
    aka: { en: ["Lambi Bar", "Lola", "Montgomery", "Multani", "Teli"], hi: ["लंबी बार", "लोला", "मॉन्टगोमरी", "मुल्तानी", "तेली"] },
    home: { en: "Ferozepur and Amritsar (Punjab) and Sri Ganganagar (Rajasthan)", hi: "फ़िरोज़पुर और अमृतसर (पंजाब) तथा श्रीगंगानगर (राजस्थान)" },
    look: {
      en: [
        "Brownish red, from mahogany red-brown to greyish red; sometimes white patches",
        "Bulls are darker at the head, legs and tail",
        "Well-developed udder, short horns, medium dewlap",
      ],
      hi: [
        "भूरा-लाल रंग, गहरे महोगनी से धूसर-लाल तक; कभी-कभी सफ़ेद धब्बे",
        "सांडों में सिर, पैर और पूँछ का रंग गहरा होता है",
        "अच्छा विकसित थन, छोटे सींग, मध्यम गलकंबल",
      ],
    },
    notes: {
      en: [
        "One of the best milk breeds of India",
        "Up to 6,000 litres in one lactation has been recorded on organised farms",
        "Australia used Sahiwal to develop the Australian Milking Zebu",
      ],
      hi: [
        "भारत की सबसे अच्छी दुधारू नस्लों में से एक",
        "संगठित फ़ार्म पर एक ब्यांत में 6,000 लीटर तक दूध दर्ज हुआ है",
        "ऑस्ट्रेलिया ने साहीवाल से 'ऑस्ट्रेलियन मिल्किंग ज़ेबू' नस्ल बनाई",
      ],
    },
    milk: { avg: 2325, min: 1600, max: 2750 },
    source: `${DK}sahiwal`,
    photo: commons("Sahiwala 01.JPG", "Pavanaja", BY_SA_3),
  },
  ongole: {
    purpose: "dual",
    aka: { en: ["Nellore"], hi: ["नेल्लोर"] },
    home: { en: "Coastal Andhra Pradesh: Ongole, Guntur, Nellore, East Godavari and Kurnool", hi: "तटीय आंध्र प्रदेश: ओंगोल, गुंटूर, नेल्लोर, पूर्वी गोदावरी और कुरनूल" },
    look: {
      en: [
        "Glossy white coat; bulls have dark markings on the head, neck and hump",
        "Short, stumpy horns, thick at the base",
        "Large, fan-shaped, fleshy dewlap and a majestic walk",
      ],
      hi: [
        "चमकदार सफ़ेद रंग; सांडों के सिर, गर्दन और कूबड़ पर गहरे निशान",
        "छोटे, मोटे सींग, जड़ पर मोटे",
        "बड़ा, पंखे जैसा मांसल गलकंबल और शान वाली चाल",
      ],
    },
    notes: {
      en: [
        "Hardy and disease resistant; thrives on scanty feed",
        "Used for both milk and draught work",
        "Exported to the USA, Brazil, Australia, Sri Lanka, Fiji and Jamaica",
      ],
      hi: [
        "मज़बूत और रोग-प्रतिरोधी; कम चारे में भी अच्छी रहती है",
        "दूध और खेती के काम, दोनों के लिए",
        "अमेरिका, ब्राज़ील, ऑस्ट्रेलिया, श्रीलंका, फ़िजी और जमैका भेजी गई",
      ],
    },
    milk: { avg: 798, fat: 3.79 },
    source: `${DK}ongole`,
    photo: commons("Ongole 01.JPG", "Pavanaja", BY_SA_3),
  },
  hallikar: {
    purpose: "draught",
    aka: { en: ["Mysore"], hi: ["मैसूर"] },
    home: { en: "Southern Karnataka: Mysuru, Mandya, Bengaluru, Kolar, Tumakuru, Hassan and Chitradurga", hi: "दक्षिण कर्नाटक: मैसूरु, मांड्या, बेंगलुरु, कोलार, तुमकुरु, हासन और चित्रदुर्ग" },
    look: {
      en: [
        "White to light grey; young bulls have darker shoulders and hindquarters",
        "Horns start close together on top of the head, go up and back, then slightly forward with pointed tips",
      ],
      hi: [
        "सफ़ेद से हल्का धूसर रंग; युवा सांडों के कंधे और पिछला हिस्सा गहरा",
        "सींग सिर के ऊपर पास-पास से निकलकर ऊपर-पीछे जाते हैं, फिर नुकीले सिरों के साथ थोड़ा आगे मुड़ते हैं",
      ],
    },
    notes: {
      en: [
        "Considered the best draught breed of South India",
        "Green fodder is mostly finger millet (ragi), grass, sorghum or pearl millet",
      ],
      hi: [
        "दक्षिण भारत की सबसे अच्छी भार-वाहक (काम वाली) नस्ल मानी जाती है",
        "हरा चारा मुख्यतः रागी, घास, ज्वार या बाजरा",
      ],
    },
    milk: { avg: 542, min: 227, max: 1134, fat: 5.7 },
    source: `${DK}hallikar`,
    photo: commons("Hallikaru 02.JPG", "Pavanaja", BY_SA_3),
  },
  rathi: {
    purpose: "milk",
    aka: { en: [], hi: [] },
    home: { en: "Thar desert of Rajasthan: Bikaner, Ganganagar and Jaisalmer (mostly Lunkaransar, Bikaner)", hi: "राजस्थान का थार मरुस्थल: बीकानेर, गंगानगर और जैसलमेर (मुख्यतः लूणकरणसर, बीकानेर)" },
    look: {
      en: ["Usually brown with white patches all over", "Some are fully brown, or black with white patches"],
      hi: ["आमतौर पर भूरा, पूरे शरीर पर सफ़ेद धब्बे", "कुछ पूरे भूरे, या सफ़ेद धब्बों वाले काले"],
    },
    notes: {
      en: [
        "Named after the Raths, a pastoral community",
        "Copes with 50 °C summers, 2 °C winters and under 200 mm of rain a year",
        "Selected cows have given about 4,800 kg in a lactation at the farmer's door",
      ],
      hi: [
        "नाम 'राठ' पशुपालक समुदाय से पड़ा",
        "50 °C की गर्मी, 2 °C की सर्दी और साल में 200 मिमी से कम बारिश सह लेती है",
        "चुनी हुई गायों ने किसान के घर पर एक ब्यांत में लगभग 4,800 किलो दूध दिया है",
      ],
    },
    milk: { avg: 1560, min: 1062, max: 2810 },
    source: `${DK}rathi`,
    photo: commons("Rathi 01.JPG", "Pavanaja", BY_SA_3),
  },
  "red-sindhi": {
    purpose: "milk",
    aka: { en: ["Malir", "Red Karachi", "Sindhi"], hi: ["मलीर", "रेड कराची", "सिंधी"] },
    home: { en: "Sindh province (Pakistan); in India it is kept on organised farms, not in villages", hi: "सिंध प्रांत (पाकिस्तान); भारत में गाँवों में नहीं, संगठित फ़ार्मों पर पाली जाती है" },
    look: {
      en: [
        "Deep red, darker than Sahiwal; shades from dark red to dull yellow",
        "Sometimes small white patches on the dewlap and forehead",
        "Horns thick at the base, growing sideways and curving up",
      ],
      hi: [
        "गहरा लाल, साहीवाल से गहरा; गहरे लाल से फीके पीले तक",
        "कभी-कभी गलकंबल और माथे पर छोटे सफ़ेद धब्बे",
        "सींग जड़ पर मोटे, बगल में निकलकर ऊपर मुड़ते हैं",
      ],
    },
    notes: {
      en: ["Well known for heat tolerance", "Milk potential comparable with Sahiwal", "Used to develop breeds in the USA, Australia, the Philippines, Brazil and Sri Lanka"],
      hi: ["गर्मी सहने के लिए प्रसिद्ध", "दूध की क्षमता साहीवाल के बराबर", "अमेरिका, ऑस्ट्रेलिया, फ़िलीपींस, ब्राज़ील और श्रीलंका में नस्ल सुधार में उपयोग"],
    },
    milk: { avg: 1840, min: 1100, max: 2600, fat: 4.5, fatMin: 4, fatMax: 5.2 },
    source: `${DK}red-sindhi`,
    photo: commons("Sindhi 01.JPG", "Pavanaja", BY_SA_3),
  },
  kankrej: {
    purpose: "dual",
    aka: { en: ["Wadad", "Vagadia", "Talabda", "Nagar", "Bonnai"], hi: ["वढ़ाद", "वागड़िया", "तलबदा", "नागर", "बोन्नई"] },
    home: { en: "North Gujarat and Kutch (Banaskantha, Mehsana, Kutch and nearby) and Barmer and Jodhpur (Rajasthan)", hi: "उत्तर गुजरात और कच्छ (बनासकांठा, मेहसाणा, कच्छ आदि) तथा बाड़मेर और जोधपुर (राजस्थान)" },
    look: {
      en: [
        "Silver grey to iron grey or steel black; bulls are darker",
        "Large, hanging ears",
        "Lyre-shaped horns; broad forehead, short face",
      ],
      hi: [
        "चाँदी जैसे धूसर से लोहे जैसे धूसर या काले रंग तक; सांड अधिक गहरे",
        "बड़े, लटकते कान",
        "वीणा (लायर) के आकार के सींग; चौड़ा माथा, छोटा चेहरा",
      ],
    },
    notes: {
      en: [
        "Cows are good milkers; bullocks work in fields and pull carts",
        "Resists tick fever and heat stress",
        "Known as 'Guzerat' in Brazil; selected cows have given about 4,900 kg in villages",
      ],
      hi: [
        "गायें अच्छा दूध देती हैं; बैल खेती और गाड़ी खींचने में काम आते हैं",
        "किलनी बुख़ार (टिक फ़ीवर) और गर्मी सहने वाली",
        "ब्राज़ील में 'गुज़ेरात' नाम से जानी जाती है; चुनी हुई गायों ने गाँवों में लगभग 4,900 किलो दूध दिया है",
      ],
    },
    milk: { avg: 1738 },
    source: `${DK}kankrej`,
    photo: commons("20160622094235 IMG 0108.jpg", "Karan Desai", BY_SA_4),
  },
  "malnad-gidda": {
    purpose: "dual",
    aka: { en: ["Gidda", "Uradana", "Varshagandhi"], hi: ["गिद्दा", "उरदाना", "वर्षगंधी"] },
    home: { en: "Western Ghats of Karnataka: Chikkamagaluru, Dakshina Kannada, Hassan, Kodagu, Shivamogga, Uttara Kannada and Udupi", hi: "कर्नाटक के पश्चिमी घाट: चिक्कमगलूरु, दक्षिण कन्नड़, हासन, कोडगु, शिवमोग्गा, उत्तर कन्नड़ और उडुपी" },
    look: {
      en: [
        "Dwarf: adults are about 90 cm tall",
        "Mostly black with light fawn on the thighs and shoulders",
        "Small horns, small hump, small bowl-shaped udder",
      ],
      hi: [
        "बौनी नस्ल: वयस्क लगभग 90 सेमी ऊँचे",
        "ज़्यादातर काली, जाँघ और कंधे पर हल्का भूरा",
        "छोटे सींग, छोटा कूबड़, छोटा कटोरी जैसा थन",
      ],
    },
    notes: {
      en: [
        "Gives milk, manure and draught power with very little input; some live on grazing alone",
        "Copes with heavy rainfall",
        "Elite cows give 3–5 kg of milk a day",
      ],
      hi: [
        "बहुत कम ख़र्च में दूध, गोबर और काम देती है; कुछ केवल चराई पर रहती हैं",
        "भारी बारिश सह लेती है",
        "अच्छी गायें रोज़ 3–5 किलो दूध देती हैं",
      ],
    },
    milk: { avg: 220, approx: true },
    source: `${DK}malnad-gidda`,
    photo: commons("Malenadu Gidda 01.JPG", "Pavanaja", BY_SA_3),
  },
  murrah: {
    purpose: "milk",
    aka: { en: ["Delhi", "Kundi", "Kali"], hi: ["दिल्ली", "कुंडी", "काली"] },
    home: { en: "Haryana (Hisar, Rohtak, Gurugram, Jind) and Delhi; also Punjab and western Uttar Pradesh", hi: "हरियाणा (हिसार, रोहतक, गुरुग्राम, जींद) और दिल्ली; पंजाब और पश्चिमी उत्तर प्रदेश में भी" },
    look: {
      en: [
        "Jet black, sometimes with a white tail switch",
        "Short, tightly coiled horns",
        "Massive body, long head and neck, broad hips, well-developed udder",
      ],
      hi: [
        "गहरी काली, कभी-कभी पूँछ का गुच्छा सफ़ेद",
        "छोटे, कसकर मुड़े (जलेबी जैसे) सींग",
        "भारी शरीर, लंबा सिर और गर्दन, चौड़े कूल्हे, अच्छा विकसित थन",
      ],
    },
    notes: {
      en: [
        "Used around the world to improve local buffaloes (Bulgaria, Philippines, Brazil, Sri Lanka and more)",
        "Mostly stall-fed with seasonal green fodder",
      ],
      hi: [
        "दुनिया भर में स्थानीय भैंसों के सुधार में उपयोग (बुल्गारिया, फ़िलीपींस, ब्राज़ील, श्रीलंका आदि)",
        "ज़्यादातर खूँटे पर मौसमी हरे चारे के साथ पाली जाती है",
      ],
    },
    milk: { avg: 1752, min: 1003, max: 2057, fat: 7.3, fatMin: 6.9, fatMax: 8.3 },
    source: `${DK}murrah`,
    photo: commons("Murrah buffalo - 01.jpg", "Oleg Yunakov", BY_SA_4),
  },
  "nili-ravi": {
    purpose: "milk",
    aka: { en: ["Panch Kalyani"], hi: ["पंच कल्याणी"] },
    home: { en: "Between the Sutlej and Ravi rivers; in India mainly Amritsar, Gurdaspur and Ferozepur (Punjab)", hi: "सतलुज और रावी नदियों के बीच; भारत में मुख्यतः अमृतसर, गुरदासपुर और फ़िरोज़पुर (पंजाब)" },
    look: {
      en: [
        "Wall eyes (pale/white eyes)",
        "White marks on the forehead, face, muzzle, legs and tail: the prized 'Panch Kalyani'",
      ],
      hi: [
        "बिल्ली जैसी (सफ़ेद/हल्की) आँखें",
        "माथे, चेहरे, थूथन, पैरों और पूँछ पर सफ़ेद निशान — जिसे 'पंच कल्याणी' कहते हैं",
      ],
    },
    notes: {
      en: ["A good milker, comparable to Murrah in everything except colour", "'Nili' is said to come from the blue water of the Sutlej"],
      hi: ["अच्छी दुधारू, रंग के अलावा हर बात में मुर्रा के बराबर", "'नीली' नाम सतलुज के नीले पानी से माना जाता है"],
    },
    milk: { avg: 1850, min: 1586, max: 1929, fat: 6.8 },
    source: `${DK}nili-ravi`,
  },
  surti: {
    purpose: "milk",
    aka: { en: ["Charotari", "Deccani", "Gujarati", "Nadiadi", "Talabda"], hi: ["चरोतरी", "दक्कनी", "गुजराती", "नडियादी", "तलबदा"] },
    home: { en: "Central and south Gujarat: Vadodara, Bharuch, Kheda and Surat", hi: "मध्य और दक्षिण गुजरात: वडोदरा, भरूच, खेड़ा और सूरत" },
    look: {
      en: [
        "Rusty brown, silver-grey or black; skin black or brown",
        "Flat, sickle-shaped horns that go down and back, then hook up at the tip",
        "Lighter body than the heavy breeds",
      ],
      hi: [
        "जंग जैसा भूरा, चाँदी जैसा धूसर या काला; चमड़ी काली या भूरी",
        "चपटे, हँसिये जैसे सींग जो नीचे-पीछे जाकर सिरे पर ऊपर हुक बनाते हैं",
        "भारी नस्लों से हल्का शरीर",
      ],
    },
    notes: {
      en: [
        "Eats less and does well on stover with little or no green fodder",
        "Milk is high in fat and SNF",
        "Popular with landless, small and marginal farmers",
      ],
      hi: [
        "कम खाती है और कम या बिना हरे चारे के, कड़बी/भूसे पर भी अच्छी रहती है",
        "दूध में फ़ैट और एसएनएफ़ अधिक",
        "भूमिहीन, छोटे और सीमांत किसानों में लोकप्रिय",
      ],
    },
    milk: { avg: 1667, fat: 7.02 },
    source: `${DK}surti`,
  },
  jafarabadi: {
    purpose: "milk",
    aka: { en: ["Bhavnagri", "Gir", "Jaffari"], hi: ["भावनगरी", "गिर", "जाफ़री"] },
    home: { en: "Saurashtra, Gujarat, around the Gir forest: Amreli, Bhavnagar, Jamnagar, Junagadh, Porbandar and Rajkot", hi: "सौराष्ट्र, गुजरात, गिर वन के आसपास: अमरेली, भावनगर, जामनगर, जूनागढ़, पोरबंदर और राजकोट" },
    look: {
      en: [
        "One of the heaviest buffaloes: males about 700 kg, females about 620 kg on average",
        "Big dome-shaped forehead that can half cover the eyes",
        "Flat, thick horns that drop down the sides and curl up into a ring",
        "Generally black; some have a white or grey tail switch",
      ],
      hi: [
        "सबसे भारी भैंसों में से: नर औसतन लगभग 700 किलो, मादा लगभग 620 किलो",
        "बड़ा गुंबद जैसा माथा जो आँखों को आधा ढक सकता है",
        "चपटे, मोटे सींग जो बगल में नीचे जाकर ऊपर घूमकर छल्ला बनाते हैं",
        "आमतौर पर काली; कुछ की पूँछ का गुच्छा सफ़ेद या धूसर",
      ],
    },
    notes: {
      en: ["A very good milker", "Known in the Gir forest for standing up to lions"],
      hi: ["बहुत अच्छी दुधारू", "गिर वन में शेरों का सामना करने के लिए जानी जाती है"],
    },
    milk: { avg: 2239, min: 2150, max: 2340, fat: 7.7 },
    source: `${DK}jaffarabadi`,
    photo: commons("Jafarabadi buffalo in village.jpg", "संतोष गोरे", BY_SA_4),
  },
  mehsana: {
    purpose: "milk",
    aka: { en: ["Mahesani", "Mehsani"], hi: ["महेसाणी", "मेहसानी"] },
    home: { en: "North Gujarat: Mehsana, Sabarkantha, Banaskantha, Ahmedabad and Gandhinagar", hi: "उत्तर गुजरात: मेहसाणा, साबरकांठा, बनासकांठा, अहमदाबाद और गांधीनगर" },
    look: {
      en: [
        "Mostly black; a few are black-brown or brown",
        "Sickle-shaped horns: less curled than Murrah, more upward than Surti",
        "Prominent, bright, bulging eyes",
      ],
      hi: [
        "ज़्यादातर काली; कुछ काली-भूरी या भूरी",
        "हँसिये जैसे सींग: मुर्रा से कम मुड़े, सुरती से अधिक ऊपर की ओर",
        "उभरी हुई, चमकदार आँखें",
      ],
    },
    notes: {
      en: ["Developed from Murrah × Surti crosses", "Milks steadily through the lactation and breeds regularly"],
      hi: ["मुर्रा और सुरती के मेल से बनी नस्ल", "पूरे ब्यांत में लगातार दूध और नियमित गर्भधारण"],
    },
    milk: { avg: 1988, min: 598, max: 3597, fat: 6.83, fatMin: 5.2, fatMax: 9.5 },
    source: `${DK}mehsana`,
  },
  bhadawari: {
    purpose: "dual",
    aka: { en: ["Etawah"], hi: ["इटावा"] },
    home: { en: "Ravines of the Yamuna and Chambal: Agra and Etawah (UP), Morena and Bhind (MP)", hi: "यमुना और चंबल के बीहड़: आगरा और इटावा (उ.प्र.), मुरैना और भिंड (म.प्र.)" },
    look: {
      en: [
        "Copper coloured (blackish to light copper), legs the colour of wheat straw",
        "Two white lines ('Kanthy') on the lower side of the neck",
        "Black horns curling out and down, then back along the neck and up",
      ],
      hi: [
        "ताँबे जैसा रंग (काला-ताँबा से हल्का ताँबा), पैर गेहूँ के भूसे जैसे रंग के",
        "गर्दन के नीचे दो सफ़ेद धारियाँ ('कंठी')",
        "काले सींग बाहर-नीचे मुड़कर गर्दन के साथ पीछे और फिर ऊपर जाते हैं",
      ],
    },
    notes: {
      en: [
        "Makes good use of poor, coarse fodder",
        "Lower total milk, but fat has been recorded as high as 12.8%",
      ],
      hi: [
        "घटिया, मोटे चारे का भी अच्छा उपयोग करती है",
        "कुल दूध कम, पर फ़ैट 12.8% तक दर्ज हुआ है",
      ],
    },
    milk: { avg: 1294, min: 540, max: 1400, fat: 7.88, fatMin: 6, fatMax: 12.8 },
    source: `${DK}bhadawari`,
  },
  toda: {
    purpose: "dual",
    aka: { en: [], hi: [] },
    home: { en: "Nilgiri hills, Tamil Nadu; named after the Toda people", hi: "नीलगिरि पहाड़ियाँ, तमिलनाडु; नाम टोडा समुदाय से" },
    look: {
      en: [
        "Fawn or ash-grey; calves are fawn and turn ash-grey at about 2 months",
        "Long horns set wide apart, curving into a crescent",
        "A band of thick hair along the back, and two chevron marks (jowl and brisket)",
      ],
      hi: [
        "हल्का भूरा या राख जैसा धूसर; बछड़े भूरे होते हैं और लगभग 2 महीने में धूसर हो जाते हैं",
        "लंबे, दूर-दूर लगे सींग, अर्धचंद्र आकार में मुड़े",
        "पीठ पर घने बालों की पट्टी और दो 'V' जैसे निशान (जबड़े और छाती के पास)",
      ],
    },
    notes: {
      en: ["Thrives in high rainfall and humidity", "Used for work and for social, cultural and religious ceremonies"],
      hi: ["भारी बारिश और नमी में अच्छी रहती है", "काम और सामाजिक, सांस्कृतिक व धार्मिक अनुष्ठानों में उपयोग"],
    },
    milk: { avg: 500, approx: true, fat: 8.22 },
    source: `${DK}toda`,
  },
  nagpuri: {
    purpose: "dual",
    aka: { en: ["Berari", "Gaorani", "Ellichpuri", "Varhadi", "Puranthadi"], hi: ["बेरारी", "गावरानी", "एलिचपुरी", "वऱ्हाडी", "पुरनथडी"] },
    home: { en: "Vidarbha, Maharashtra: Akola, Amravati, Yavatmal, Wardha and Nagpur", hi: "विदर्भ, महाराष्ट्र: अकोला, अमरावती, यवतमाल, वर्धा और नागपुर" },
    look: {
      en: [
        "Black with white patches on the face, legs and tail tip ('Puranthadi' strain is slightly brown)",
        "Long, flat, curved horns that bend back along the neck almost to the shoulders",
      ],
      hi: [
        "काली, चेहरे, पैरों और पूँछ के सिरे पर सफ़ेद धब्बे ('पुरनथडी' किस्म थोड़ी भूरी)",
        "लंबे, चपटे, मुड़े सींग जो गर्दन के साथ पीछे लगभग कंधों तक जाते हैं",
      ],
    },
    notes: {
      en: [
        "Kept for milk and heavy draught work",
        "Low upkeep and efficient use of feed; suited to the harsh Vidarbha climate",
      ],
      hi: [
        "दूध और भारी काम, दोनों के लिए",
        "कम ख़र्च, चारे का अच्छा उपयोग; विदर्भ की कठोर जलवायु के अनुकूल",
      ],
    },
    milk: { avg: 1039, min: 760, max: 1500, fat: 8.25, fatMin: 7, fatMax: 8.8 },
    source: `${DK}nagpuri`,
  },
};

export const BREED_GUIDE: BreedGuide[] = BREEDS.map((b) => ({ ...b, ...GUIDE[b.slug] }));

export const guideFor = (slug: string): BreedGuide | undefined => BREED_GUIDE.find((b) => b.slug === slug);

export const photoSrc = (slug: string) => `/breeds/${slug}.jpg`;
