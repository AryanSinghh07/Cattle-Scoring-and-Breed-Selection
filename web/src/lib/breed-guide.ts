/**
 * Breed guide content: the 16 breeds the model knows plus 12 other popular
 * Indian breeds (marked `recognised: false`).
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

/** `source` names the website when the photo is not from Wikimedia Commons or Flickr. */
export type Photo = { file: string; page: string; artist: string; source?: string; license: string; licenseUrl: string };

export type BreedGuide = BreedInfo & {
  purpose: Purpose;
  aka: List;
  home: Text;
  look: List;
  notes: List;
  milk: Milk;
  source: string;
  photo?: Photo;
  /** true for the 16 breeds the breed model can recognise from a photo */
  recognised: boolean;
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

// Photos the owner chose for the last 8 buffalo breeds (#92). They have no Creative Commons
// licence. NDDB and ICAR-CIRB allow reproduction free of charge when the source is
// prominently acknowledged; Surti and Bhadawari are "all rights reserved", and permission
// is being requested.
const ACK = "Reproduced with acknowledgement";
const nddb = (slug: string, file: string): Photo => ({
  file, page: `${DK}${slug}`, artist: "NDDB", source: "Dairy Knowledge Portal",
  license: ACK, licenseUrl: "https://www.dairyknowledge.in/article/website-policies",
});
const cirb = (page: string, file: string): Photo => ({
  file, page: `https://buffalopedianew.cirb.res.in/${page}/`, artist: "ICAR-CIRB, Hisar", source: "Buffalopedia",
  license: ACK, licenseUrl: "https://cirb.res.in/copyright/",
});

type Entry = Omit<BreedGuide, keyof BreedInfo | "recognised">;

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
    // Public domain (Flickr "Public Domain Mark"); white forehead, legs and tail switch ("Panch Kalyani") (#86)
    photo: {
      file: "Nili ravi (Flickr 49583242427)",
      page: "https://www.flickr.com/photos/150241918@N08/49583242427",
      artist: "Gowandi",
      license: "Public domain",
      licenseUrl: "https://creativecommons.org/publicdomain/mark/1.0/",
    },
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
    photo: {
      file: "353d8.jpeg", page: "https://cdn.creatures.com/fb8/6bd/1a6/353d8.jpeg", artist: "Creatures", source: "creatures.com",
      license: "All rights reserved", licenseUrl: "https://www.creatures.com/terms",
    },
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
    photo: nddb("mehsana", "mehsana_buffalo_bull.jpg"),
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
    photo: {
      file: "image-6.png", page: "https://pratapgarhpure.com/wp-content/uploads/2025/11/image-6.png", artist: "Pratapgarh Pure",
      source: "pratapgarhpure.com", license: "All rights reserved", licenseUrl: "https://pratapgarhpure.com/terms-and-conditions/",
    },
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
    photo: commons("Toda Buffalo Female Ooty Jun26 OM5 0234.jpg", "Timothy A. Gonsalves", BY_SA_4), // Ooty, Nilgiris (#86)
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
    photo: cirb("nagpuri", "Nagpuri-male.jpg"),
  },

  // ---- Popular breeds the photo check does not recognise (yet) ----
  tharparkar: {
    purpose: "dual",
    aka: { en: ["White Sindhi", "Grey Sindhi", "Thari"], hi: ["सफ़ेद सिंधी", "ग्रे सिंधी", "थारी"] },
    home: { en: "Kutch (Gujarat) and Barmer, Jaisalmer and Jodhpur (Rajasthan); originally from Sindh", hi: "कच्छ (गुजरात) और बाड़मेर, जैसलमेर व जोधपुर (राजस्थान); मूल रूप से सिंध से" },
    look: {
      en: ["Medium, compact body; white or light grey coat", "Face and legs darker than the body; bulls darker on the neck, hump and quarters", "Coat gets darker in winter"],
      hi: ["मध्यम, गठीला शरीर; सफ़ेद या हल्का धूसर रंग", "चेहरा और पैर शरीर से गहरे; सांडों की गर्दन, कूबड़ और पुट्ठे गहरे", "सर्दियों में रंग गहरा हो जाता है"],
    },
    notes: {
      en: ["Disease resistant; survives drought on desert grass (sewan)", "Good animals on farms have given over 3,000 litres in a lactation", "Used at NDRI, Karnal to develop the Karan Fries crossbreed"],
      hi: ["रोग-प्रतिरोधी; सूखे में सेवण घास पर भी जी लेती है", "फ़ार्म पर अच्छे पशुओं ने एक ब्यांत में 3,000 लीटर से अधिक दूध दिया है", "एनडीआरआई, करनाल में 'करन फ़्राइज़' संकर नस्ल बनाने में उपयोग"],
    },
    milk: { avg: 1749, min: 913, max: 2147 },
    source: `${DK}tharparkar`,
    photo: commons("Tharparkar 02.JPG", "Pavanaja", BY_SA_3),
  },
  hariana: {
    purpose: "dual",
    aka: { en: ["Hisar", "Hansi"], hi: ["हिसार", "हांसी"] },
    home: { en: "Haryana: Hisar, Rohtak, Sonipat, Gurugram, Jind and Jhajjar", hi: "हरियाणा: हिसार, रोहतक, सोनीपत, गुरुग्राम, जींद और झज्जर" },
    look: {
      en: ["White or light grey; bulls darker between the fore and hind quarters", "Long, narrow face with a bony bump at the top of the head", "Small horns"],
      hi: ["सफ़ेद या हल्का धूसर; सांडों में आगे और पीछे के बीच का हिस्सा गहरा", "लंबा, पतला चेहरा, सिर के ऊपर हड्डी का उभार", "छोटे सींग"],
    },
    notes: {
      en: ["Kept mainly for strong bullocks; cows also give a fair amount of milk", "Good cows give up to 1,700 kg in a lactation"],
      hi: ["मुख्यतः ताक़तवर बैलों के लिए पाली जाती है; गायें भी ठीक-ठाक दूध देती हैं", "अच्छी गायें एक ब्यांत में 1,700 किलो तक दूध देती हैं"],
    },
    milk: { avg: 997, approx: true, min: 693, max: 1745 },
    source: `${DK}hariana`,
    photo: commons("Hariana 02.JPG", "Pavanaja", BY_SA_3),
  },
  deoni: {
    purpose: "draught",
    aka: { en: ["Dongarpati", "Dongri", "Wannera", "Waghyd", "Balankya", "Shevera"], hi: ["डोंगरपट्टी", "डोंगरी", "वानेरा", "वाघ्या", "बालंक्या", "शेवेरा"] },
    home: { en: "Marathwada, Maharashtra: Deoni, Udgir and Ahmadpur in Latur district", hi: "मराठवाड़ा, महाराष्ट्र: लातूर ज़िले के देवनी, उदगीर और अहमदपुर" },
    look: {
      en: ["Usually spotted black and white", "Three types: all white (Balankya), white with a partly black face (Wannera), black-and-white spotted (Waghyd)", "Drooping ears, slightly bulging forehead, small blunt horns"],
      hi: ["आमतौर पर काले-सफ़ेद धब्बेदार", "तीन प्रकार: पूरी सफ़ेद (बालंक्या), सफ़ेद पर आंशिक काला चेहरा (वानेरा), काले-सफ़ेद धब्बेदार (वाघ्या)", "लटकते कान, थोड़ा उभरा माथा, छोटे भोंथरे सींग"],
    },
    notes: {
      en: ["Developed from Gir, Dangi and local cattle", "Bullocks do heavy work and can be used up to 12 years of age"],
      hi: ["गिर, डांगी और स्थानीय पशुओं के मेल से बनी", "बैल भारी काम करते हैं और 12 साल की उम्र तक काम आते हैं"],
    },
    milk: { avg: 868, min: 638, max: 1229, fat: 4.3, fatMin: 2.5, fatMax: 5.3 },
    source: `${DK}deoni`,
    photo: commons("Deoni 02.JPG", "Pavanaja", BY_SA_3),
  },
  kangayam: {
    purpose: "draught",
    aka: { en: ["Kanganad", "Kongu"], hi: ["कंगनाड", "कोंगु"] },
    home: { en: "Western Tamil Nadu: Coimbatore, Erode, Dindigul, Karur and Namakkal", hi: "पश्चिमी तमिलनाडु: कोयंबटूर, इरोड, डिंडीगुल, करूर और नामक्कल" },
    look: {
      en: ["Red at birth, turning grey by about 6 months", "Grey or white; bulls have dark markings on the head, neck, hump and quarters", "Dark eyes with black rings around them", "Long, strong horns curving into a crescent"],
      hi: ["जन्म के समय लाल, लगभग 6 महीने में धूसर हो जाते हैं", "धूसर या सफ़ेद; सांडों के सिर, गर्दन, कूबड़ और पुट्ठों पर गहरे निशान", "आँखों के चारों ओर काले घेरे", "लंबे, मज़बूत सींग, अर्धचंद्र आकार में मुड़े"],
    },
    notes: {
      en: ["Bullocks do farm work and haul sugarcane loads", "Traditionally raised by grazing on dry pasture land"],
      hi: ["बैल खेती और गन्ने की ढुलाई में काम आते हैं", "परंपरागत रूप से सूखे चरागाहों पर चराकर पाले जाते हैं"],
    },
    milk: { avg: 540, fat: 3.9, fatMin: 1.6, fatMax: 7.7 },
    source: `${DK}kangayam`,
    photo: commons("Kangayam 01.JPG", "Pavanaja", BY_SA_3),
  },
  khillar: {
    purpose: "draught",
    aka: { en: ["Mandeshi", "Shikari", "Thillar"], hi: ["माणदेशी", "शिकारी", "थिल्लार"] },
    home: { en: "South Maharashtra (Pune, Satara, Sangli, Solapur, Kolhapur, Osmanabad) and North Karnataka (Belagavi, Vijayapura, Dharwad, Kalaburagi, Bagalkot)", hi: "दक्षिण महाराष्ट्र (पुणे, सातारा, सांगली, सोलापुर, कोल्हापुर, उस्मानाबाद) और उत्तर कर्नाटक (बेलगावी, विजयपुरा, धारवाड़, कलबुर्गी, बागलकोट)" },
    look: {
      en: ["Compact, tight-skinned body like a cylinder, with strong legs", "Long pointed horns that go back, then bow upwards", "Greyish-white; males darker on the quarters (the Tapti type is white with a carrot-coloured nose and hooves)"],
      hi: ["गठीला, कसी चमड़ी वाला बेलन जैसा शरीर, मज़बूत पैर", "लंबे नुकीले सींग जो पीछे जाकर धनुष की तरह ऊपर मुड़ते हैं", "धूसर-सफ़ेद; नर के पुट्ठे गहरे (तापी प्रकार सफ़ेद, गाजर रंग की नाक और खुर)"],
    },
    notes: {
      en: ["Bullocks are fast and powerful and can travel miles without tiring", "Believed to come from Hallikar or Amritmahal cattle"],
      hi: ["बैल तेज़ और ताक़तवर, बिना थके मीलों चल सकते हैं", "हल्लीकर या अमृतमहल नस्ल से बनी मानी जाती है"],
    },
    milk: { avg: 451, min: 240, max: 515, fat: 4.2 },
    source: `${DK}khillar`,
    photo: commons("Khilari 01.JPG", "Pavanaja", BY_SA_3),
  },
  nagori: {
    purpose: "draught",
    aka: { en: [], hi: [] },
    home: { en: "Rajasthan: Nagaur, Jodhpur and Bikaner (Nokha)", hi: "राजस्थान: नागौर, जोधपुर और बीकानेर (नोखा)" },
    look: {
      en: ["White or grey; tall, alert and agile", "Long, narrow, horse-like face", "Large hanging ears; medium horns curving up and in"],
      hi: ["सफ़ेद या धूसर; ऊँची, चौकस और फुर्तीली", "लंबा, पतला, घोड़े जैसा चेहरा", "बड़े लटकते कान; मध्यम सींग ऊपर और अंदर मुड़े"],
    },
    notes: {
      en: ["One of India's most famous fast-trotting draught breeds", "Used to pull light carts quickly across Rajasthan"],
      hi: ["भारत की सबसे प्रसिद्ध तेज़ दौड़ने वाली भार-वाहक नस्लों में से एक", "राजस्थान में हल्की गाड़ियाँ तेज़ी से खींचने में उपयोग"],
    },
    milk: { avg: 603, min: 479, max: 905, fat: 5.8 },
    source: `${DK}nagori`,
    photo: commons("Nagori 01.JPG", "Pavanaja", BY_SA_3),
  },
  vechur: {
    purpose: "milk",
    aka: { en: [], hi: [] },
    home: { en: "Kerala: Kottayam, Alappuzha, Pathanamthitta and Kasaragod", hi: "केरल: कोट्टयम, अलप्पुझा, पत्तनमतिट्टा और कासरगोड" },
    look: {
      en: ["Dwarf: about 87 cm tall and 124 cm long, considered the smallest cattle breed in the world", "Light red, black, or fawn and white", "Small, thin horns curving forward and down"],
      hi: ["बौनी: लगभग 87 सेमी ऊँची और 124 सेमी लंबी, दुनिया की सबसे छोटी गाय नस्ल मानी जाती है", "हल्की लाल, काली, या भूरी-सफ़ेद", "छोटे, पतले सींग आगे और नीचे मुड़े"],
    },
    notes: {
      en: ["Suited to hot, humid weather", "Gives more milk than any other dwarf cattle; kept for milk and manure"],
      hi: ["गर्म, नम मौसम के अनुकूल", "किसी भी दूसरी बौनी नस्ल से अधिक दूध; दूध और गोबर के लिए पाली जाती है"],
    },
    milk: { avg: 561, fatMin: 4.7, fatMax: 5.8 },
    source: `${DK}vechur`,
    photo: commons("Vechur 01.JPG", "Pavanaja", BY_SA_3),
  },
  punganur: {
    purpose: "dual",
    aka: { en: [], hi: [] },
    home: { en: "Chittoor district, Andhra Pradesh (Punganur, Vayalpad, Madanapalle, Palamaner)", hi: "चित्तूर ज़िला, आंध्र प्रदेश (पुंगनूर, वायलपाड़, मदनपल्ले, पलमनेर)" },
    look: {
      en: ["Dwarf, short animal with a broad forehead", "White, grey, brown or red; sometimes white with coloured patches", "Short, crescent-shaped horns"],
      hi: ["बौनी, छोटे क़द की, चौड़ा माथा", "सफ़ेद, धूसर, भूरी या लाल; कभी-कभी सफ़ेद पर रंगीन धब्बे", "छोटे, अर्धचंद्र जैसे सींग"],
    },
    notes: {
      en: ["Drought hardy; does well on dry fodder", "Bullocks work light soils, pull carts and run in races", "Mainly kept at the Livestock Research Station, Palamaner"],
      hi: ["सूखा सहने वाली; सूखे चारे पर भी अच्छी रहती है", "बैल हल्की मिट्टी में खेती, गाड़ी खींचने और दौड़ में काम आते हैं", "मुख्यतः पशुधन अनुसंधान केंद्र, पलमनेर में पाली जाती है"],
    },
    milk: { avg: 546, min: 194, max: 1100, fat: 5 },
    source: `${DK}punganur`,
    photo: commons("Punganur cattle-3-praba pet-salem-India.jpg", "Yercaud-elango", BY_SA_4),
  },
  pandharpuri: {
    purpose: "milk",
    aka: { en: [], hi: [] },
    home: { en: "South Maharashtra: Solapur, Sangli and Kolhapur", hi: "दक्षिण महाराष्ट्र: सोलापुर, सांगली और कोल्हापुर" },
    look: {
      en: ["Black, from light to deep black; a few have white marks on the forehead, legs and tail", "Very long horns reaching past the shoulder blade, sometimes to the pin bones", "Long, straight, prominent nose bone"],
      hi: ["काली, हल्की से गहरी काली; कुछ के माथे, पैरों और पूँछ पर सफ़ेद निशान", "बहुत लंबे सींग जो कंधे से आगे, कभी-कभी कूल्हे की हड्डी तक जाते हैं", "लंबी, सीधी, उभरी हुई नाक की हड्डी"],
    },
    notes: {
      en: ["Can let down milk several times, so farmers milk her at each customer's door", "Named after Pandharpur in Solapur district"],
      hi: ["कई बार दूध उतार सकती है, इसलिए किसान ग्राहक के दरवाज़े पर ही दुहते हैं", "नाम सोलापुर ज़िले के पंढरपुर से"],
    },
    milk: { avg: 1790, fat: 8 },
    source: `${DK}pandharpuri`,
    photo: nddb("pandharpuri", "pandharpuri_buffalo.jpg"),
  },
  banni: {
    purpose: "milk",
    aka: { en: ["Kutchi", "Kundi"], hi: ["कच्छी", "कुंडी"] },
    home: { en: "Banni grassland, Kutch, Gujarat", hi: "बन्नी घास का मैदान, कच्छ, गुजरात" },
    look: {
      en: ["Mostly black; some are copper coloured", "Horns tightly coiled upwards, in one or two rings", "No dewlap; large, well-shaped udder with four even quarters"],
      hi: ["ज़्यादातर काली; कुछ ताँबे रंग की", "सींग ऊपर की ओर कसकर एक या दो छल्लों में मुड़े", "गलकंबल नहीं; बड़ा, सुडौल थन, चारों हिस्से बराबर"],
    },
    notes: {
      en: ["Grazes on the Banni grassland at night to avoid the day's heat", "Survives water shortage and walks long distances in drought", "Kept by Maldhari herders"],
      hi: ["दिन की गर्मी से बचने के लिए रात में बन्नी घास के मैदान में चरती है", "पानी की कमी सह लेती है और सूखे में लंबी दूरी चल लेती है", "मालधारी पशुपालक पालते हैं"],
    },
    milk: { avg: 2857, min: 1095, max: 6054, fat: 6.65 },
    source: `${DK}banni`,
    photo: cirb("banni", "Banni-female.jpg"),
  },
  marathwadi: {
    purpose: "dual",
    aka: { en: ["Ellichpuri", "Dudhana Thadi"], hi: ["एलिचपुरी", "दुधना थडी"] },
    home: { en: "Marathwada, Maharashtra: Parbhani, Nanded, Beed, Jalna and Latur", hi: "मराठवाड़ा, महाराष्ट्र: परभणी, नांदेड़, बीड, जालना और लातूर" },
    look: {
      en: ["Greyish black to jet black; sometimes white marks on the forehead and lower legs", "Medium horns (about 43 cm) lying along the neck up to the shoulder, never beyond: this tells it apart from Pandharpuri"],
      hi: ["धूसर-काली से गहरी काली; कभी-कभी माथे और निचले पैरों पर सफ़ेद निशान", "मध्यम सींग (लगभग 43 सेमी) गर्दन के साथ कंधे तक, उससे आगे नहीं — इससे पंढरपुरी से अलग पहचान होती है"],
    },
    notes: {
      en: ["Kept for milk as well as draught and transport", "Usually fed sorghum, paddy straw, sugarcane tops and grass"],
      hi: ["दूध के साथ-साथ काम और ढुलाई के लिए भी", "आमतौर पर ज्वार, धान का पुआल, गन्ने के अगौले और घास खिलाई जाती है"],
    },
    milk: { avg: 1118, fat: 8.8, fatMin: 6.25, fatMax: 10.5 },
    source: `${DK}marathwadi`,
    photo: cirb("marathawadi", "Marathwadi-female-1.jpg"),
  },
  chilika: {
    purpose: "dual",
    aka: { en: ["Deshi"], hi: ["देसी"] },
    home: { en: "Around Chilika lake, Odisha: Cuttack, Ganjam, Puri and Khurda", hi: "चिल्का झील के आसपास, ओडिशा: कटक, गंजाम, पुरी और खुर्दा" },
    look: {
      en: ["Brownish black or black", "Medium, compact body with strong legs and a small udder", "Black horns, curving up and inward"],
      hi: ["भूरी-काली या काली", "मध्यम, गठीला शरीर, मज़बूत पैर और छोटा थन", "काले सींग, ऊपर और अंदर मुड़े"],
    },
    notes: {
      en: ["Feeds on underwater weeds and plants in the salty lake water", "Used for milk, manure and draught"],
      hi: ["झील के खारे पानी में डूबे खरपतवार और पौधे खाती है", "दूध, गोबर और काम, तीनों के लिए"],
    },
    milk: { avg: 500, min: 440, max: 514, fat: 8.7, fatMin: 8.5, fatMax: 8.8 },
    source: `${DK}chilika`,
    photo: nddb("chilika", "chilka.jpg"),
  },
};

/** Popular breeds in the guide that the photo check cannot recognise (yet). */
const MORE_BREEDS: BreedInfo[] = [
  { slug: "tharparkar", type: "cow", en: "Tharparkar", hi: "थारपारकर" },
  { slug: "hariana", type: "cow", en: "Hariana", hi: "हरियाणा" },
  { slug: "deoni", type: "cow", en: "Deoni", hi: "देवनी" },
  { slug: "kangayam", type: "cow", en: "Kangayam", hi: "कांगेयम" },
  { slug: "khillar", type: "cow", en: "Khillar", hi: "खिल्लार" },
  { slug: "nagori", type: "cow", en: "Nagori", hi: "नागौरी" },
  { slug: "vechur", type: "cow", en: "Vechur", hi: "वेचुर" },
  { slug: "punganur", type: "cow", en: "Punganur", hi: "पुंगनूर" },
  { slug: "pandharpuri", type: "buffalo", en: "Pandharpuri", hi: "पंढरपुरी" },
  { slug: "banni", type: "buffalo", en: "Banni", hi: "बन्नी" },
  { slug: "marathwadi", type: "buffalo", en: "Marathwadi", hi: "मराठवाड़ी" },
  { slug: "chilika", type: "buffalo", en: "Chilika", hi: "चिल्का" },
];

export const BREED_GUIDE: BreedGuide[] = [
  ...BREEDS.map((b) => ({ ...b, ...GUIDE[b.slug], recognised: true })),
  ...MORE_BREEDS.map((b) => ({ ...b, ...GUIDE[b.slug], recognised: false })),
];

export const guideFor = (slug: string): BreedGuide | undefined => BREED_GUIDE.find((b) => b.slug === slug);

export const photoSrc = (slug: string) => `/breeds/${slug}.jpg`;
