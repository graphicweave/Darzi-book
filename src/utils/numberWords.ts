const HINDI_WORDS: Record<string, number> = {
  शून्य:0,एक:1,दो:2,तीन:3,चार:4,पाँच:5,पांच:5,छह:6,छ:6,सात:7,आठ:8,नौ:9,दस:10,
  ग्यारह:11,बारह:12,तेरह:13,चौदह:14,पंद्रह:15,सोलह:16,सत्रह:17,अठारह:18,उन्नीस:19,बीस:20,
  इक्कीस:21,बाईस:22,तेईस:23,चौबीस:24,पच्चीस:25,छब्बीस:26,सत्ताईस:27,अट्ठाईस:28,उनतीस:29,तीस:30,
  इकतीस:31,बत्तीस:32,तैंतीस:33,चौंतीस:34,पैंतीस:35,छत्तीस:36,सैंतीस:37,अड़तीस:38,उनतालीस:39,चालीस:40,
  इकतालीस:41,बयालीस:42,तैंतालीस:43,चवालीस:44,पैंतालीस:45,छियालीस:46,सैंतालीस:47,अड़तालीस:48,उनचास:49,पचास:50,
  इक्यावन:51,बावन:52,तिरपन:53,चौवन:54,पचपन:55,छप्पन:56,सत्तावन:57,अट्ठावन:58,उनसठ:59,साठ:60,
  इकसठ:61,बासठ:62,तिरसठ:63,चौंसठ:64,पैंसठ:65,छियासठ:66,सड़सठ:67,अड़सठ:68,उनहत्तर:69,सत्तर:70,
  इकहत्तर:71,बहत्तर:72,तिहत्तर:73,चौहत्तर:74,पचहत्तर:75,छिहत्तर:76,सतहत्तर:77,अठहत्तर:78,उनासी:79,अस्सी:80,
  इक्यासी:81,बयासी:82,तिरासी:83,चौरासी:84,पचासी:85,छियासी:86,सत्तासी:87,अट्ठासी:88,नवासी:89,नब्बे:90,
  इक्यानवे:91,बानवे:92,तिरानवे:93,चौरानवे:94,पचानवे:95,छियानवे:96,सत्तानवे:97,अट्ठानवे:98,निन्यानवे:99,सौ:100,
};

const ROMAN_HINDI: Record<string, number> = {
  shunya:0,ek:1,do:2,teen:3,tin:3,char:4,chaar:4,paanch:5,panch:5,cheh:6,chhe:6,saat:7,sat:7,aath:8,ath:8,nau:9,das:10,
  gyarah:11,gyaarah:11,barah:12,baarah:12,terah:13,chaudah:14,pandrah:15,solah:16,satrah:17,atharah:18,unees:19,unnees:19,bees:20,bis:20,
  ikkees:21,bais:22,baees:22,teis:23,teeis:23,chaubees:24,chaubis:24,pachchees:25,pachees:25,chhabbees:26,chabbis:26,sattais:27,sattaees:27,atthaees:28,atthais:28,untees:29,unatis:29,tees:30,tis:30,
  ikatees:31,iktis:31,battees:32,battis:32,taintees:33,taintis:33,chauntees:34,chauntis:34,paintees:35,paintis:35,chhattees:36,chhattis:36,saintees:37,saintis:37,adtees:38,adhtis:38,untaalees:39,untalis:39,chaalees:40,chalis:40,
  iktaalees:41,iktalis:41,bayaalees:42,bayalis:42,taintaalees:43,taintalis:43,chavaalees:44,chavalis:44,paintaalees:45,paintalis:45,chhiyaalees:46,chhiyalis:46,saintaalees:47,saintalis:47,adtaalees:48,adtalis:48,unchaas:49,unachas:49,pachaas:50,pachas:50,
  ikyaavan:51,ikyavan:51,baavan:52,bavan:52,tirpan:53,tirapan:53,chauvan:54,pachpan:55,chhappan:56,chappan:56,sattaavan:57,sattavan:57,atthaavan:58,atthavan:58,unsath:59,saath:60,sath:60,
  iksath:61,eksath:61,baasath:62,basath:62,tirsath:63,chaunsath:64,chainsath:64,painsath:65,pensath:65,chhiyaasath:66,chhiyasath:66,sadsath:67,adsath:68,unhattar:69,sattar:70,
  ikhattar:71,bahattar:72,tihattar:73,chauhattar:74,pachattar:75,chhattar:76,chihattar:76,sathattar:77,athhattar:78,unaasi:79,unasi:79,assi:80,
  ikyaasi:81,ikyasi:81,bayaasi:82,bayasi:82,tiraasi:83,tirasi:83,chauraasi:84,chaurasi:84,pachaasi:85,pachasi:85,chhiyaasi:86,chhiyasi:86,sattaasi:87,sattasi:87,atthaasi:88,atthasi:88,navaasi:89,navasi:89,nabbe:90,
  ikyaanve:91,ikyaanave:91,baanve:92,banve:92,tiraanve:93,tiranve:93,chauraanve:94,chauranve:94,pachaanve:95,pachanve:95,chhiyaanve:96,chhiyanve:96,sattaanve:97,sattanve:97,atthaanve:98,atthanve:98,ninyaanve:99,ninyanve:99,sau:100,
};

const URDU_WORDS: Record<string, number> = {
  صفر:0,ایک:1,دو:2,تین:3,چار:4,پانچ:5,چھ:6,سات:7,آٹھ:8,نو:9,دس:10,
  گیارہ:11,بارہ:12,تیرہ:13,چودہ:14,پندرہ:15,سولہ:16,سترہ:17,اٹھارہ:18,انیس:19,بیس:20,
  اکیس:21,بائیس:22,تئیس:23,چوبیس:24,پچیس:25,چھبیس:26,ستائیس:27,اٹھائیس:28,انتیس:29,تیس:30,
  اکتیس:31,بتیس:32,تینتیس:33,چونتیس:34,پینتیس:35,چھتیس:36,سینتیس:37,اڑتیس:38,انتالیس:39,چالیس:40,
  اکتالیس:41,بیالیس:42,تینتالیس:43,چوالیس:44,پینتالیس:45,چھیالیس:46,سینتالیس:47,اڑتالیس:48,انچاس:49,پچاس:50,
  اکیاون:51,باون:52,ترپن:53,چون:54,پچپن:55,چھپن:56,ستاون:57,اٹھاون:58,انسٹھ:59,ساٹھ:60,
  اکسٹھ:61,باسٹھ:62,ترسٹھ:63,چونسٹھ:64,پینسٹھ:65,چھیاسٹھ:66,سڑسٹھ:67,اڑسٹھ:68,انہتر:69,ستر:70,
  اکہتر:71,بہتر:72,تہتر:73,چوہتر:74,پچھتر:75,چھہتر:76,ستہتر:77,اٹھہتر:78,اناسی:79,اسی:80,
  اکیاسی:81,بیاسی:82,تراسی:83,چوراسی:84,پچاسی:85,چھیاسی:86,ستاسی:87,اٹھاسی:88,نواسی:89,نوے:90,
  اکیانوے:91,بانوے:92,ترانوے:93,چورانوے:94,پچانوے:95,چھیانوے:96,ستانوے:97,اٹھانوے:98,ننانوے:99,سو:100,
};

const DEVANAGARI_DIGITS = '०१२३४५६७८९';
const URDU_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

function convertScriptDigits(text: string): string {
  let result = text;
  for (let i = 0; i <= 9; i++) {
    result = result.replace(new RegExp(DEVANAGARI_DIGITS[i], 'g'), String(i));
    result = result.replace(new RegExp(URDU_DIGITS[i], 'g'), String(i));
  }
  return result;
}

export function wordToNumber(raw: string): number | null {
  const text = raw.trim().toLowerCase();
  if (!text) return null;

  // 1. Already a digit
  const digitConverted = convertScriptDigits(text);
  const digitMatch = digitConverted.match(/^\d+(?:[.,]\d+)?$/);
  if (digitMatch) return parseFloat(digitMatch[0].replace(',', '.'));

  // 2. "saadhe/saare" prefix → adds 0.5 (e.g. saadhe chalis = 40.5)
  const halfPrefixes = /^(साढ़े|साढे|saadhe|sadhe|saare|ساڑھے)\s+/;
  const halfMatch = text.match(halfPrefixes);
  const isHalf = !!halfMatch;
  const core = isHalf ? text.replace(halfPrefixes, '').trim() : text;

  // 3. Look up in all dictionaries
  const val = HINDI_WORDS[core] ?? ROMAN_HINDI[core] ?? URDU_WORDS[core] ?? null;
  if (val !== null) return isHalf ? val + 0.5 : val;

  return null;
}
