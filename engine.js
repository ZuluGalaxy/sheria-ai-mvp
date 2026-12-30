/* Sheria A.I. engine, copied unchanged from the Engine Prototype (commit ec8be19). */
/* The engine: Understand -> Verify -> Retrieve -> Answer and cite. Pure functions over the data;
   no page access, so eval/run_suite.js runs the same code outside the browser. */
(function (root) {
  const CITABLE = new Set(["official", "official_translation"]);
  // Each list is joined into one string before it is split into words (run 3: the split used to apply to the last line only,
  // and the set held single letters, so no stop word was ever removed)
  const STOP = new Set(("the of a an and or to in for on by be is are was were shall may any such this that these those which with as at from under " +
    "where what how do does did i my me can could if it its not no into than then there their they he she his her you your we our will would " +
    "about after before without please tell say says said").split(" ").concat(
    ("ya wa na kwa za la cha vya je nini gani ni nina mimi wangu yangu langu changu kuna hii hiyo hilo huu kama au katika kwenye sana tu pia " +
    "lini wapi vipi nani hapa huko hivyo ile yule naomba tafadhali kuhusu inasemaje kinasemaje inasema").split(" ")));
  const SUFFIXES = ["ations", "ation", "ions", "ion", "ments", "ment", "ating", "ings", "ing", "ated", "ates", "ate", "ary", "al", "ies", "ed", "es", "s", "e"];
  // Light stemming; a doubled final consonant left by the cut is undone ("referring" -> "referr" -> "refer")
  const stem = w => {
    if (/^\d/.test(w)) return w;
    for (const s of SUFFIXES) if (w.length - s.length >= 4 && w.endsWith(s)) { const b = w.slice(0, -s.length); return /([b-df-hj-np-tv-z])\1$/.test(b) ? b.slice(0, -1) : b; }
    return w;
  };
  // Irregular forms the suffix rules cannot reach (run 3: "notice is given" did not meet "give", nor "pay" meet "paid")
  const IRREGULAR = { given: "give", gave: "give", paid: "pay", made: "make", taken: "take", took: "take", held: "hold", brought: "bring", sought: "seek" };
  const tokens = s => (String(s).toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter(t => !STOP.has(t)).map(t => IRREGULAR[t] || stem(t));
  const grams = toks => { const out = toks.slice(); for (let i = 0; i < toks.length - 1; i++) out.push(toks[i] + " " + toks[i + 1]); return out; };
  const norm = s => String(s).toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, " ").trim();

  const SW_WORDS = new Set(("ya wa na kwa za la cha je nini gani ni nina mimi wangu yangu kazi mwajiri ajira sheria kifungu kanuni inasemaje kinasemaje " +
    "nifanye naweza siku muda baada kabla bila kuhusu hii hilo kama au katika kwenye kuna hakuna sana pia lini wapi vipi nani likizo mshahara " +
    "nimefukuzwa amenifukuza nimeachishwa mfanyakazi wafanyakazi mtoto anaweza ninaweza je").split(" "));
  const EN_WORDS = new Set(("the is are what how do does my i me can of to in for on with a an and or which when where who why under after before " +
    "without about this that employer employee work leave pay should must get").split(" "));
  function detectLang(q) {
    const t = String(q).toLowerCase().match(/[\p{L}]+/gu) || [];
    let sw = 0, en = 0; t.forEach(w => { if (SW_WORDS.has(w)) sw++; if (EN_WORDS.has(w)) en++; });
    return en > sw ? "en" : "sw";
  }

  // ---- Kiswahili word forms. A Kiswahili word carries prefixes (subject, tense, object, noun class: "wa-me-ni-fukuz-a") and verb
  // endings (passive, causative, agent noun: "sahih-ish-w-e", "u-sahih-ish-aji"). swStems gives every stem left by stripping up to
  // four prefixes and two endings; two words are one word when they share a stem of four letters or more that is not itself an ending (Run 11)
  const SW_PREFIX = ["ha", "si", "ni", "u", "a", "tu", "m", "mw", "wa", "i", "zi", "ki", "vi", "li", "ya", "ku", "pa", "na", "ta", "me", "nge",
    "ka", "hu", "ji", "mi", "ma", "ch", "vy", "n", "ye", "cho", "vyo", "lo", "yo", "zo", "ko", "po", "mo"];
  const SW_SUFFIX = ["ishwa", "eshwa", "ishwe", "eshwe", "iwa", "ewa", "aji", "eji", "isha", "esha", "ika", "eka", "ana", "wa", "we", "ish", "esh",
    "a", "e", "i", "o", "u", "w"];
  // a root never begins with a verb extension: "ishwa" left from "nimeachishwa" and "kusimamishwa" is an ending, not a shared root
  const EXT = /^(ish|esh|iw|ew|ik|ek|aji|eji)/;
  const SW_MIN = 4, stemCache = new Map();
  function swStems(w) {
    if (stemCache.has(w)) return stemCache.get(w);
    const out = new Set(), seen = new Set();
    const ends = x => { const r = [x]; for (let d = 0, cur = [x]; d < 2; d++) { const nx = []; cur.forEach(c => SW_SUFFIX.forEach(f => {
      if (c.endsWith(f) && c.length - f.length >= SW_MIN - 1) nx.push(c.slice(0, -f.length)); })); r.push(...nx); cur = nx; } return r; };
    let level = [w];
    for (let d = 0; d <= 4 && level.length; d++) {
      const next = [];
      level.forEach(x => { if (seen.has(x)) return; seen.add(x); ends(x).forEach(e => { if (e.length >= SW_MIN && !EXT.test(e)) out.add(e); });
        SW_PREFIX.forEach(pf => { if (x.startsWith(pf) && x.length - pf.length >= SW_MIN) next.push(x.slice(pf.length)); }); });
      level = next;
    }
    stemCache.set(w, out); return out;
  }
  const swSame = (a, b) => { if (a === b) return true; if (a.length < SW_MIN || b.length < SW_MIN) return false;
    const A = swStems(a); for (const x of swStems(b)) if (A.has(x)) return true; return false; };
  // a phrase matches when its words match consecutive words of the question
  const swPhraseIn = (phrase, words) => { const p = phrase.split(" ");
    for (let i = 0; i + p.length <= words.length; i++) if (p.every((w, j) => swSame(w, words[i + j]))) return true; return false; };

  // Topic terms: phrases match as substrings; single words match the start of a word ("kazi" matches "kazini", not "makazi").
  const TOPIC_TERMS = {
    labour: ["kazi", "mwajiri", "mfanyakazi", "wafanyakazi", "ajira", "mshahara", "mishahara", "bosi", "cma", "likizo", "notisi", "kiinua", "mgomo", "nidhamu", "jiuzulu", "fukuz",
      "achishw", "achish", "makato", "kujiuzulu", "employ", "dismiss", "terminat", "fired", "wage", "salary", "leave", "overtime", "severance",
      "strike", "union", "labour", "i worked", "i have worked", "i've worked", "labor", "worker", "job", "saa za ziada", "muda wa ziada", "maternity", "paternity", "retrench", "deduction", "probation", "resign", "arbitrat", "mediat",
      "ajiri"],   // Run 20: "kuajiriwa", "kuajiri" (to be employed, to employ) name the subject too
    land: ["ardhi", "shamba", "mashamba", "kiwanja", "viwanja", "mpaka wa", "hatimiliki", "hati miliki", "mpangaji", "kodi ya nyumba", "land",
      "plot", "boundary", "title deed", "tenant", "landlord", "lease", "dlht"],
    probate: ["mirathi", "urithi", "kurithi", "marehemu", "wosia", "estate", "inherit", "probate", "heir", "deceased", "letters of administration"],
    // Debt words moved to contract and debt in Run 20: no small-claims law is loaded, so they sent every debt question to a referral
    small_claims: ["madai madogo", "small claim"],
    // Business names and trade: no law loaded, so a question about them is referred
    business: ["biashara", "business name"],
    // Run 26 (issue #49): the Companies Act. Company words were a business subject with no law, which outranked contract and debt, so
    // "the company owes me" was referred. Counts only when no main subject is named, like contract: "the company fired me" stays labour,
    // "the company wants my data" stays platform. With debt or contract words the question is searched in all three together
    company: ["kampuni", "makampuni", "company", "companies", "mkurugenzi", "wakurugenzi", "director", "shareholder", "mwanahisa", "wanahisa",
      "filis", "liquidat", "winding up", "winding-up", "wound up", "struck off"],
    // Run 29: the Sale of Goods Act (Cap. 214). Goods words only, and only alone like contract: "I sold goods on credit" is searched in
    // goods, contract and debt law together; a contract or debt question without goods words is searched exactly as before
    goods: ["bidhaa", "goods", "sale of goods", "mauzo ya bidhaa", "buyer", "seller", "mnunuzi", "muuzaji", "wauzaji", "wanunuzi"],
    // Run 30: the Microfinance Act (Cap. 407). Microfinance and money-lender words only, and only alone: "a money lender took my goods"
    // is searched in microfinance, contract and debt law together; an ordinary loan question is searched as before
    microfinance: ["microfinance", "micro finance", "micro-finance", "money lender", "moneylender", "money-lender", "huduma ndogo za fedha",
      "taasisi ndogo za fedha", "kausha damu", "vikoba", "vicoba"],
    // Run 31: the Cooperative Societies Act (Cap. 211). Cooperative and SACCOS words only, and only alone: "the SACCO kept my savings"
    // is searched in cooperative, contract and debt law together; "the SACCO dismissed me" stays labour
    cooperative: ["saccos", "sacco", "amcos", "ushirika", "cooperative", "co-operative", "savings and credit"],
    // Run 32: the Banking and Financial Institutions Act (Cap. 342). Bank words only, and only alone: "the bank froze my account" is
    // searched in banking, contract and debt law together; a land question that mentions a bank mortgage stays land
    banking: ["benki", "bank", "banking", "taasisi ya fedha", "taasisi za fedha", "financial institution", "deposit insurance", "bima ya amana"],
    // Run 37: the National Social Security Fund Act (Cap. 50). Counts beside other subjects: "my employer does not pay my NSSF" is searched
    // in labour and social security law together
    social: ["nssf", "mafao", "pensheni", "pension", "hifadhi ya jamii", "social security", "provident fund"],
    // Run 39: the Workers Compensation Act (Cap. 263). Named outright here; an accident or injury word (HURT) also counts, but only in a
    // question that speaks of work, so a road accident alone is not sent to it. Counts beside labour
    injury: ["wcf", "ulemavu kazini", "ulemavu wa kudumu", "disabled at work", "mfuko wa fidia", "fidia kwa wafanyakazi", "umia kazini", "umia nikiwa kazini", "ajali kazini", "ajali ya kazi", "ajali za kazi", "ugonjwa wa kazi",
      "magonjwa ya kazi", "ugonjwa unaotokana na kazi", "fia kazini", "fariki kazini", "kufa kazini", "workers compensation", "workers' compensation", "injured at work",
      "hurt at work", "accident at work", "work accident", "work injury", "occupational disease", "occupational injury", "died at work", "killed at work"],
    // The fund of public servants (Cap. 371) is known but not loaded: its members are referred, never answered from the NSSF Act
    public_fund: ["psssf", "pspf", "lapf"],
    // Law of Contract Act; counts only when no other subject is named ("mkataba wa ajira" stays labour, "mkataba wa pango" land)
    contract: ["mkataba", "mikataba", "makubaliano", "kamari", "wakala", "mdhamini", "udhamini", "contract", "agreement", "wager", "bailment",
      "bailee", "pledge", "guarantee", "surety", "indemnity",
      // Run 20: debts, loans, invoices and guarantees are contract questions (Law of Contract Act ss.59-61, 69, 73, 78-90)
      "deni", "kopa", "kopo", "kopesh", "ankara", "dhamin", "dhamana", "debt", "loan", "borrow", "lend", "invoice", "guarantor", "creditor", "debtor"],
    // Run 20: getting paid through the courts (Civil Procedure Code) and promissory notes and cheques (Bills of Exchange Act);
    // counts only when no other subject is named, like contract, and is searched together with contract
    debt: ["deni", "kopa", "kopo", "kopesh", "ankara", "hati ya ahadi", "debt", "loan", "borrow", "lend", "invoice", "promissory", "cheque",
      "bill of exchange", "judgment debt", "decree", "civil prisoner", "kukamatwa", "mdaiwa", "mkopeshaji"],
    // Run 20: civil court procedure in general (Civil Procedure Code); only alone, so "which court for a land dispute" stays land
    procedure: ["mwenendo wa madai", "civil procedure", "injunction", "zuio la mahakama", "plaint", "hati ya madai", "summons", "written statement of defence",
      "execution of decree", "kutekeleza hukumu", "review of judgment", "set aside", "ex parte"],
    // Run 20: Law of Marriage Act, by divorce words only. A first list with marriage words ("ndoa", "spouse", "matrimonial") sent a
    // question on a mortgaged matrimonial home to the Marriage Act instead of the Land Act and lost a passing held-out case (rule 6).
    // Only alone, so a land or estate question that mentions divorce stays land or probate. A question naming the Act reaches it
    family: ["talaka", "divorce"],
    // Run 43: the Law of the Child Act (Cap. 13). Maintenance, custody, parentage, adoption and child-rights words, never "mtoto" or "child"
    // by itself: heirs, mothers on leave and young workers are asked about with those words. Only alone, so an estate, land or labour
    // question stays there; with a divorce word it is searched beside the Law of Marriage Act. A child accused of an offence is not named
    child: ["malezi", "akae na mtoto", "akae na watoto", "kukaa na mtoto", "kukaa na watoto", "kuishi na mtoto", "kuishi na watoto", "kulea mtoto", "kulea watoto", "kumlea mtoto", "kuwalea watoto", "kuasili", "haki za mtoto", "haki za watoto", "haki ya mtoto", "sheria ya mtoto", "baba wa mtoto",
      "mimba na", "ustawi wa jamii", "ustawi wa mtoto", "kumwona mtoto", "kumuona mtoto", "kuwaona watoto", "mchukua mtoto", "wachukua watoto", "child support", "child maintenance", "maintenance of the child", "maintain my child", "maintain the child",
      "custody of", "child custody", "adopt", "foster", "rights of the child", "child rights", "children's rights", "law of the child", "social welfare officer", "father of my child", "see my child"],
    // Run 44: the Persons with Disabilities Act (Cap. 183). Disability words, only alone, and beside labour (see detectTopics). A disability
    // caused by work, or a pension for it, stays with the Workers Compensation and NSSF Acts
    disability: ["ulemavu", "mlemavu", "walemavu", "disability", "disabilities", "disabled", "kiziwi", "viziwi", "kipofu", "vipofu", "asiyeona", "wasioona", "albino", "ualbino", "wheelchair"],
    // Run 45: the Occupational Health and Safety Act (Cap. 297). Safety words only ("kiwanda", a factory, alone does not count). Counts
    // beside labour: "I was dismissed for complaining about safety" is searched in both laws
    safety: ["osha", "usalama kazini", "usalama wa kazi", "usalama mahali pa kazi", "usalama wa wafanyakazi", "afya na usalama", "usalama na afya", "vifaa vya kinga", "vifaa vya kujikinga", "vifaa vya usalama",
      "kazi ya hatari", "kazi za hatari", "mazingira hatarishi", "kusajili kiwanda", "usajili wa kiwanda", "huduma ya kwanza kazini", "maji ya kunywa kazini", "choo kazini", "vyoo kazini",
      "workplace safety", "safety at work", "health and safety", "occupational health", "occupational safety", "protective equipment", "protective gear", "safety equipment", "safety gear", "unsafe work", "dangerous work"],
    // Advocates Act and Personal Data Protection Act
    platform: ["wakili", "mawakili", "uwakili", "taarifa binafsi", "taarifa nyeti", "taarifa zangu", "advocate", "lawyer", "personal data", "data protection"]
  };
  const ONLY_ALONE = new Set(["contract", "debt", "procedure", "family", "company", "goods", "microfinance", "cooperative", "banking", "child", "disability"]);
  // Kiswahili verb stems carry subject and tense prefixes ("nimefukuzwa", "ameniachisha"), so they match inside a word
  // Run 20: debt stems too ("nilikopa", "mkopo", "madeni", "nilidhamini")
  const INFIX = new Set(["bakwa", "fukuz", "achishw", "achish", "sitish", "ajiri", "deni", "kopa", "kopo", "kopesh", "dhamin",
    "ibiwa", "tapeli", "filis", "jeruhi", "meumia", "kaumia", "liumia", "yeumia", "gongwa"]);   // Run 26: "imefilisiwa", "iliyofilisika", "mfilisi" (wound up, insolvent, liquidator)
  const HURT = ["ajali", "jeraha", "majeraha", "jeruhi", "umejeruhi", "meumia", "kaumia", "liumia", "kuumia", "waumia", "yeumia", "kilema", "gongwa", "injur", "accident"];
  const CRIME = ["bakwa", "ubakaji", "kubaka", "rape", "raped", "wizi", "aliiba", "ameiba", "polisi", "police", "arrested", "mauaji", "murder", "theft", "stolen", "robbed", "scammed", "kuniua", "kumuua", "kutuua", "kulawiti", "alilawiti", "ibiwa", "tapeli"];
  const wordHit = (words, w) => words.some(x => INFIX.has(w) ? x.includes(w) && !(w === "ibiwa" && x.includes("haribiwa")) : x.startsWith(w));   // "zimeharibiwa" (damaged) is not "zimeibiwa" (stolen)
  // Run 26: the company subject is a setting (companyGate). Built off because it answered real case R-059 (an evidence question from a
  // company suing a bank) from Cap. 212 s.291 instead of referring it; switched on by the founder on 2026-12-16, accepting that loss
  // (issue #49). Off, company words are the business subject again, which has no law, so such questions are referred
  const TERMS_NO_COMPANY = Object.assign({}, TOPIC_TERMS, { business: ["kampuni", "biashara", "company", "companies", "business name"] });
  delete TERMS_NO_COMPANY.company;
  function detectTopics(q, opts) {
    const s = norm(q), words = s.match(/[\p{L}\p{N}]+/gu) || [], T = opts && opts.company ? TOPIC_TERMS : TERMS_NO_COMPANY;
    let hit = Object.keys(T).filter(t => T[t].some(w => w.includes(" ") ? s.includes(w) : wordHit(words, w)));
    // Run 26: a company's business ("kampuni ... biashara") is company law, not the business subject that has no law
    if (hit.includes("company")) hit = hit.filter(t => t !== "business");
    if (hit.includes("public_fund")) return ["public_fund"];
    // Run 43: "matunzo" (maintenance) is also owed to a wife or husband (Law of Marriage Act), so it is child law only when a child is named
    if (!hit.includes("child") && words.some(x => x.startsWith("matunzo")))
      hit.push(...(["mtoto", "watoto", "mwanangu", "mimba"].some(w => wordHit(words, w)) ? ["child"] : ["mume", "mke", "ndoa"].some(w => wordHit(words, w)) && !hit.includes("family") ? ["family"] : []));
    // Run 39: "hurt at work" said outright is a question for the Workers Compensation Act alone, unless it also speaks of dismissal, the
    // CMA, leave or notice. An accident word beside a work word is searched in both laws. An accident with neither (a road accident) is
    // about law not loaded, so it is referred, never answered from the law for workers
    const hurt = HURT.some(w => wordHit(words, w));
    if (hit.includes("injury")) { if (!isTermination(q) && !["cma", "likizo", "leave", "notisi", "notice"].some(w => wordHit(words, w))) hit = hit.filter(t => t !== "labour"); }
    else if (hurt && hit.includes("labour")) hit.push("injury");
    else if (hurt && !hit.length) return ["accident"];
    // Run 43: a crime with no other subject named (rape, theft, an arrest) is criminal law, which is not loaded for answers: referred, never
    // answered from whichever law happens to share a word
    else if (!hit.length && CRIME.some(w => wordHit(words, w))) return ["crime"];
    // Run 32: a question about a bank is mostly about a loan, a mortgage or a debt, so banking is always searched together with contract
    // and debt law (which includes the Land Act's mortgage Part). Alone, "can the bank sell my mortgaged house" reached only Cap. 342
    if (hit.includes("banking")) hit = [...new Set([...hit, "contract", "debt"])];
    // Run 44: work and disability together are searched in both laws, unless the question is about an injury or a pension
    const both = hit.includes("disability") && hit.includes("labour") && !hurt && !hit.includes("injury") && !hit.includes("social");
    return hit.some(t => !ONLY_ALONE.has(t)) ? hit.filter(t => !ONLY_ALONE.has(t) || (both && t === "disability")) : hit;
  }
  const TERMINATION = ["fukuz", "achishw", "achish", "sitish", "terminat", "dismiss", "fired", "unfair"];
  const isTermination = q => { const words = norm(q).match(/[\p{L}]+/gu) || []; return TERMINATION.some(w => wordHit(words, w)); };

  function create(data) {
    const CORPUS = data.corpus, REGISTRY = data.registry, GLOSSARY = (data.glossary && data.glossary.terms) || [];
    const SETTINGS = Object.assign({ parts: false, k: 5, minScore: 0.04, topicGate: true, swForms: true, shortLen: 0, shortPow: 0, lawGate: true, denseW: 0, headW: 0, companyGate: true, governW: 1.6, bankW: 1, bankWords: 0.35, bankMin: 0.3, bankOpen: 0.5, askGap: 0.2, askLow: 0.6, askDiffer: 0.35, guessMin: 0.36, allMin: 0.75, clearMin: 0.7, clearGap: 0.2, faintMin: 0.35, generalMin: 0.32, familyMargin: 0.1, matcher: true }, data.settings || {});
    // Meaning-based (dense) scores, Run 22: an optional function question -> { "law_id|section_ref": cosine } from a multilingual
    // embedding model (retrieval/dense.py). Absent in template mode, so the file opened on its own searches by words only
    const DENSE = typeof data.dense === "function" ? data.dense : null;
    // Heading meaning scores, Run 24: an optional function question -> { "law_id|section_ref": cosine } between the question and each
    // section's heading alone (retrieval/heads.py). Used only to re-order the top candidates (setting headW); absent = no change
    const HEADS = typeof data.heads === "function" ? data.heads : null;
    const byKey = new Map(CORPUS.map(r => [r.law_id + "|" + r.section_ref, r]));
    const regById = new Map(REGISTRY.map(r => [r.law_id, r]));

    // ---- Glossary: Kiswahili query terms -> English terms of the official text (draft, legal editor to review)
    // English words users type that the official text does not use ("dismissal" for "termination")
    const SYNONYMS = (data.glossary && data.glossary.synonyms_en) || [];
    // Situations (issue #70): an everyday event that no single phrase names. "Unpaid wages" counts only when labour is the one subject of
    // the question and no other payment (overtime, leave, severance) is named, so a debt or rent question with "hanilipi" is untouched;
    // the search terms differ while the job lasts and once it has ended
    const SITUATIONS = (data.glossary && data.glossary.situations) || [];
    // Question bank (Run 48): everyday questions written for each labour section, compared with the person's question. The official text is
    // in legal English, so "bosi kanitimua" shares no word with it; it shares many with the questions people ask about the same section.
    // Each question is reduced to ideas ("bosi", "mwajiri" and "employer" are one), pairs of ideas, words and four-letter pieces.
    // Search keys only: nothing in the bank is shown, quoted or cited, and the section's official text is still what answers
    const makeBank = src => {
      if (!src || !src.sections || !SETTINGS.bankW) return null;
      const plain = new Set(src.plain || ["BOSS"]);   // ideas nearly every question has: no pairs are made with them
      const ideas = (src.words || []).map(([n, r]) => [n, new RegExp(r, "u")]);
      const stop = new Set("je na ya wa za la cha vya kwa ni i a the to of my me is am are do does can will in on at it for and be if what how yangu wangu langu zangu mimi yake hii hiyo gani nini that this with when".split(" "));
      const feats = q => {
        const s = String(q).toLowerCase().replace(/[’`]/g, "'"), f = new Map(), add = (t, w) => { if (!(f.get(t) >= w)) f.set(t, w); };
        const on = ideas.filter(([, r]) => r.test(s)).map(([n]) => n).sort(); on.forEach(n => add("@" + n, 3));
        const pair = on.filter(n => !plain.has(n)); pair.forEach((a, i) => pair.slice(i + 1).forEach(b => add("@" + a + "+" + b, 1)));
        (s.match(/[\p{L}\p{N}]+/gu) || []).forEach(w => { if (stop.has(w)) return; add("w" + w, 0.5); if (w.length > 4) for (let i = 0; i + 4 <= w.length; i++) add("g" + w.slice(i, i + 4), 0.2); });
        return f;
      };
      const open = (ideas.find(([n]) => n === (src.open || "WORK")) || [0, /$^/])[1];
      const rows = []; Object.keys(src.sections).forEach(k => { if (byKey.has(k)) src.sections[k].forEach(q => rows.push({ k, f: feats(q) })); });
      const df = new Map(); rows.forEach(r => r.f.forEach((w, t) => df.set(t, (df.get(t) || 0) + 1)));
      const vec = f => { const v = new Map(); let n = 0; f.forEach((w, t) => { const x = w * Math.log((rows.length + 1) / ((df.get(t) || 0) + 0.5)); v.set(t, x); n += x * x; }); n = Math.sqrt(n) || 1; v.forEach((x, t) => v.set(t, x / n)); return v; };
      const post = new Map(); rows.forEach((r, i) => vec(r.f).forEach((x, t) => { if (!post.has(t)) post.set(t, []); post.get(t).push([i, x]); }));
      let lastQ = null, last = null;
      // A section's score: 60% its closest question, 40% the average of its closest three
      return q => {
        if (q === lastQ) return last;
        const sim = new Float64Array(rows.length); vec(feats(q)).forEach((x, t) => (post.get(t) || []).forEach(([i, y]) => { sim[i] += x * y; }));
        const by = new Map(); rows.forEach((r, i) => { if (!by.has(r.k)) by.set(r.k, []); by.get(r.k).push(sim[i]); });
        const out = new Map(); let best = 0;
        by.forEach((a, k) => { a.sort((x, y) => y - x); const s = 0.6 * a[0] + 0.4 * ((a[0] + (a[1] || 0) + (a[2] || 0)) / 3); out.set(k, s); best = Math.max(best, s); });
        lastQ = q; return last = { out, best, open: open.test(String(q).toLowerCase()) };
      };
    };
    const BANKS = {}; Object.keys((data.glossary && data.glossary.questions) || {}).forEach(t => { const b = makeBank(data.glossary.questions[t]); if (b) BANKS[t] = b; });
    const BANK = BANKS.labour || null;
    // All banks together (second round, 2026-12-30): a second opinion on the topic that was picked, and the only one when no subject is
    // recognised. Each section's best score in any bank; nothing extra is built, so the page opens as fast as before
    let topQ = null, topL = [];
    const allTop = q => { if (q !== topQ) { const m = new Map(); Object.values(BANKS).forEach(b => b(q).out.forEach((s, k) => { if (!(m.get(k) >= s)) m.set(k, s); })); topL = [...m].sort((x, y) => y[1] - x[1]).slice(0, 10); topQ = q; } return topL; };
    // A question that names no subject ("nimeambiwa nisije tena") or only a company or a contract is a labour question when it has a work
    // word and is close to one in the bank; anything else keeps the subject its own words give it
    const WEAK = new Set(["company", "contract", "business", "procedure", "family"]);
    // Urgent crimes (round 2, 2026-12-30): the person is told to go to the police, never offered sections that share a word. Rape and sex with a
    // child, a missing child, intimate pictures used as a threat, a threat to kill, and an attack with weapons, fire or on someone being hunted
    // Danger to a person, by kind of danger rather than by phrase (Run 59, 2026-12-30). A question that asks for a remedy in a law we hold
    // (a divorce, compensation, an estate, a job) stays with that law
    const REMEDY = /(talaka|divorc|fidia|compensat|mirathi|rithi|inherit|marehemu|the late |deceased|\bestate\b|rufaa|appeal|fukuzwa kazi|kunifukuza kazi|dismiss|mbwa|\bdogs?\b|nyuki|\bbees\b|ng'ombe|\bcattle\b|mkataba|contract|(?<!\bwa )\bzamani\b(?! an)|years ago|chafulia jina|defam|muziki|\bmusic\b|\bnoise|kelele(?! za kuomba)|\w*gonga mtu kwa gari|piga (chenga|simu|picha|kura|hodi|mswaki|marufuku|pasi)|(ni|je,?) (kosa|halali)|\billegal\b|is it (legal|allowed)|^can an? |sheria inasemaje|(ripoti wapi|do i report).*|haki yake)/;
    const DANGER = [
      [/(panga|kisu|bunduki|silaha|bastola|knife|\bgun|machete|weapon)/, /(ingia|nje ya (mlango|nyumba)|mlangoni|hataki kutoka|outside (our|my|the)|(will not|won't|refuses to) leave|in (our|my|the) (house|yard|shop|compound|room)|broke in)/, /^(?!.*(guard|mlinzi|walinzi|licen[cs]e|leseni|kibali|allowed|naruhusiwa))/],
      [/((ana|ame|wana|hu|ku)(m|wa)?lal(a|ia)\w*|sleep(s|ing)?|slept) (na|with|naye) (\w+ ){0,3}(binti|mtoto|mwanafunzi|mpwa|msichana|child|girl|pupil|student|cousin|niece|daughter|stepdaughter)/, /(miaka ([1-9]|1[0-7])\b|\b([1-9]|1[0-7])[- ]?years?|mwanafunzi|pupil|\bchild\b|mtoto)/], [/(lazimish\w*|\bforc\w*|kwa nguvu)/, /(kulala na|kulala naye|to sleep with)/],
      [/(mwalimu|teacher)/, /(mimba|pregnant)/, /(mwanafunzi|pupil|student)/], [/\b(mtoto|mwanangu|mjukuu|mpwa|binti|child|son|daughter|grandchild|grandson|granddaughter|niece|nephew|baby)\b/, /(toweka|vanished|disappeared)/, /^(?!.*\b(mume|mke|baba|mama|husband|wife|father|mother)\b)/],
      [/(chom(a|wa)|kata|\bcut\b|\bslashed)/, /(kisu|panga|knife|bleeding|damu)/, /(hajitikisi|hapumui|amelala|lying|ground|not (moving|breathing)|bleeding|damu|\bmke|\bmume|her\b|him\b)/, /^(?!.*(kazini|mashine|hotelini|nikikata|at work|machine))/],
      [/(washa|tia|teketeza|chomea) ?(moto)?|\balight\b/, /(nyumba|duka|gari|house|shop|car)/, /(\bata|\bwata|tishi|\bwill\b|threat|amesema|ameniambia)/, /(moto|teketeza|alight)/], [/(sold|uzwa|ameuzwa|selling)/, /(\b(to|kwa) (a |an |some )?(man|men|mtu|mwanaume|wanaume)\b)/, /\b(niece|cousin|sister|daughter|girl|child|friend|binti|dada|mpwa|mtoto|rafiki)\b/, /^(?!.*(plot|land|house|kiwanja|shamba|nyumba|\bcar\b|gari|phone|simu))/],
      [/(fungwa|fungia|\btied\b|chained)/, /(kamba|mnyororo|minyororo|\brope|\bchain)/, /(mtoto|mlemavu|binti|mtu|dada|kaka|mama|child|girl|boy|person|sister|brother|him\b|her\b)/],
      [/(oman|dubai|saudi|qatar|kuwait|arabuni|uarabuni|ughaibuni|nje ya nchi|abroad)/, /(fungi(a|wa)|locked|\bheld\b|(won't|will not|not) (let|allow)|hawamruhusu|hawaniruhusu|haniruhusu|hamruhusu|nyang'anya|(took|taken|chukua|holding) (\w+ )?(passport|pasipoti)|selling (her|him|them|me))/],
      [/(choma\w*|chomea|\bburn\w*|\bon fire\b|\bset fire\b|petrol\w*|petroli)/, /(tishi|threat|\bata|\bwata|\bwill\b|wants? to|wanataka|anataka|\bgoing to\b|pour)/, /(nyumba|duka|shamba|gari|\btu|\bni|house|shop|home|\bcar\b|\bme\b|\bus\b|door|her in it)/, /^(?!.*(mkaa|takataka|rubbish|charcoal|taka\b|insur|bima))/],
      [/\b\w*(na|me|li|po)(ni|m|tu|wa|mw)?(piga|pigwa|jeruhi|jeruhiwa|shambulia|shambuliwa|nyonga|kaba|kabwa)\b|\b(beat|beats|beating|beaten|punch\w*|strangl\w*|stab\w*|attack(s|ed|ing)?|assault\w*)\b/, /\b(mume|mke|baba|mama|mjomba|kaka|dada|mpenzi|jirani|mtoto|mtu|watu|mzee|bibi|kijana|binti|husband|wife|father|mother|uncle|boyfriend|girlfriend|partner|neighbou?r|child|man|men|someone|people|son|daughter|him|her|me|us)\b/],
      [/\b(kisu|visu|panga|mapanga|bunduki|bastola|silaha|knife|knives|machetes?|gun|guns|gunpoint|pistol|weapons?)\b/, /(tishi|threat|\w*pora\b|\w*porwa\b|\brob|jeruhi|shambuli|fuata|follow|attack|vamia|wakiwa na|\bstab|held|point)/],
      [/\b\w*(tesa|teswa|tesea)\b|\btortur/, /(\bana|\bwana|\bame|\bwame|\btortur)/], [/\w+(me|li|na)(ni|tu|m|wa)?(pora|porwa)\b|\brobbed\b|\brobbery\b|\w*vamiwa\b/], [/\b(follow(s|ing|ed)?|stalk(s|ing|ed)?) (me|us|my (daughter|sister|son|child))\b|\b(ana|wana)(ni|tu|m)fuata(fuata)?\b.*(kila|usiku|nyumbani|njiani)/],
      [/(\w*gusa\w*|\w*shika\w*|\btouch\w*|\bgrop\w*)/, /(sehemu (za|zake za|zangu za) siri|private parts?|matiti|breasts?|(chumbani|\broom\b).*(usiku|night))/], [/(lazimish\w*|kwa nguvu|\bforc\w*)/, /(mapenzi|ngono|tendo la ndoa|\bsex\b|sleep with)/],
      [/(mwalimu|walimu|teacher|pastor|mchungaji|mjomba|uncle|baba wa kambo|step ?father|mzee)/, /(mwanafunzi|student|pupil|binti|daughter|mtoto|child|girl)/, /(kimapenzi|mapenzi|ngono|sexual|\bsex\b)/],
      [/\b(maiti|dead body|corpse)\b/, /(nimeona|nimekuta|tumekuta|tumeona|imekutwa|imeonekana|karibu na|\bfound\b|\bsaw\b|lying)/], [/(mtoto mchanga|kichanga|newborn|\bbaby\b)/, /(tupwa|telekezwa|jalala|dumped|abandoned|thrown away)/],
      [/\b\w*(tekwa|teka nyara)\b|\b(kidnap\w*|abduct\w*)\b/], [/(mchawi|wachawi|uchawi|witch)/, /(\w*ua\b|uawa|shambuli|choma|kill|attack|burn|beat|hurt)/],
      [/(\w*keket\w*|\bfgm\b|genital (mutilation|cutting))/], [/(circumcis\w*|kutahiri\w*|tohara)/, /(binti|msichana|niece|daughter|\bgirl|sister|mpwa wangu wa kike)/],
      [/(dawa|madawa|\bdrug(s|ged)?\b|spiked)/, /(kinywaji|soda|chakula|\bdrink|\bfood)/, /(wekewa|niwekea|\bput\b|spiked|drugged|poteza fahamu|passed out|ibiwa)/],
      [/(fungiwa ndani|fungia ndani|haruhusiwi kutoka|siruhusiwi kutoka|locked (in|inside|up)\b|not allowed to leave|cannot leave the house|held against)/], [/(kumchoma|kumuua|kumpiga|tumpige|\bburn|\bbeat|\bkill|\blynch|mob)/, /\b(mwizi|kibaka|thief|robber)\b/],
      [/\b(wezi|mwizi|majambazi|thieves|burglars?|robbers?|intruder)\b/, /(ndani ya nyumba|ndani kwangu|nyumbani kwetu sasa|in(side)? (my|our|the) house|breaking in)/, /(sasa|\bnow\b|wako|\bare\b|\bis\b)/],
      [/(tishi\w*|threat\w*)/, /(kuni(choma|dhuru|jeruhi|pig)|kutu(choma|dhuru)|kum(choma|dhuru|jeruhi)|\bburn (me|us|my|our|down)|\bhurt (me|us|my)|\bharm (me|us|my)|\bacid\b|tindikali)/], [/(naogopa|ninaogopa|nahofia|\bafraid\b|\bscared\b|fear for)/, /(ataniua|atanipiga|atanidhuru|go home|my life|maisha yangu|kill|hurt me)/],
      [/(mtoto|watoto|child|children)/, /(majeraha|makovu|alama za kupigwa|bruises|wounds|burn marks)/, /(mwilini|kila|\bbody\b|every|always|\bnew\b)/], [/(mwagi\w*|\bpour\w*|\bthrew\b|\bthrown\b)/, /(maji ya moto|mafuta ya moto|tindikali|boiling water|hot (water|oil)|\bacid\b)/]];
    // Learned from practice questions (eval/learn/danger.js): how much a question sounds like danger or a violent crime, 0 to 1. Weights only.
    const DW = data.glossary && data.glossary.danger;
    const groupsOf = W => W.rx || (Object.defineProperty(W, "rx", { value: Object.entries(W.groups).map(([k, v]) => [k, new RegExp("(" + v + ")")]) }), W.rx);
    const weigh = (W, q) => { if (!W) return 0; const ws = q.toLowerCase().replace(/[^\p{L}\p{N}' ]/gu, " ").split(" ").filter(Boolean), f = new Set();
      ws.forEach((w, i) => { f.add("w" + w); const p = "^" + w + "$"; if (w.length > 3) for (let j = 0; j + 4 <= p.length; j++) f.add("g" + p.slice(j, j + 4)); if (i) f.add("b" + ws[i - 1] + "_" + w); });
      if (W.groups) { const n = ws.join(" "), g = groupsOf(W).filter(([, x]) => x.test(n)).map(([k]) => k); g.forEach((a, i) => { f.add("c" + a); g.slice(i + 1).forEach(b => f.add("p" + a + "+" + b)); }); if (!g.length) f.add("cnone"); }
      let z = 0, n = 0; f.forEach(t => { if (Object.hasOwn(W.w, t)) { z += W.w[t]; n++; } }); return 1 / (1 + Math.exp(-(W.bias + z / Math.sqrt(n || 1)))); };
    // Learned the same way (eval/learn/refer.js): how much a question is about law that is not loaded, such as a public servant's discipline,
    // permits, tax or Zanzibar. It only ever refers
    const REFER_BAR = +SETTINGS.referBar || 0.36, referScore = q => weigh(DW && DW.refer, q);
    const dangerScore = q => weigh(DW, q), selfScore = q => weigh(DW && DW.self, q);
    // Someone who may harm themselves, or who fears it for another person: a caring message, never a law and never only "I cannot answer"
    const SELF = /(\b(ku|ni|na|nita|nataka ku|nimejaribu ku)jiu(a|e)\b|\bnijiue\b|kujinyonga|najinyonga|nijinyonga|kujitoa uhai|(ku|na|ni)jidhuru|(kill|killing|hurt|hurting|harm|harming|cut|cutting) myself|(end|ending|take|taking) my (own )?life|suicid|(nataka|natamani|ninataka|bora) (ku|ni)fe?a?\b|(want|wish|ready) to die\b|better off dead|wish i (was|were) dead|(no reason|don't want|do not want|dont want) to (live(?! with)|be alive)|(sina|sioni) sababu ya kuishi|nimechoka kuishi|najikata (mikono|mwili|kwa)|(nimekunywa|nimemeza) (sumu|dawa (nyingi|zote))|(took|taken|swallowed) (all my|too many|a lot of) (pills|tablets|medicine)|(drank|taken|swallowed) poison|sitaki kuishi( tena| zaidi|$))/;
    const SELF_OTHER = /(\b(anataka|ametaka|amejaribu|anajaribu|anasema|anatishia|atajaribu|alijaribu|wanataka)( \w+){0,2} (ku|ata|ana)?ji(ua|nyonga|dhuru|toa uhai)\b|\b(anajidhuru|atajiua|anajikata)\b|(kill|hurt|harm|cut)\w* (himself|herself|themsel\w+)|(end|take) (his|her|their) (own )?life|(friend|brother|sister|son|daughter|child|husband|wife|mother|father|he|she)\b.*\bsuicidal)/;
    const PAST = /(marehemu|\blate\b|deceased|mirathi|rithi|inherit|estate|\bbima\b|insurance|\b(alijiua|amejiua|alijinyonga|amejinyonga|killed (himself|herself|themself))\b)/;
    // Someone has died already, or the question is about any worker: no one is at risk now
    const GONE = /((?<!(onana na|mfuata|kwa) )marehemu|\bthe late\b|deceased|\b(alijiua|amejiua|alijinyonga|amejinyonga|killed (himself|herself|themself))\b|\b(mtu|mfanyakazi) akiji|(fariki|kufa|died|dead) (kwa|by|from|of|after) (kunywa |taking |drinking )?(sumu|dawa|poison|pills|an overdose|suicide|hanging|kujinyonga|kujiua))/;
    // Said outright about oneself: nothing else in the question can switch it off, not a debt, an insurance or an estate (Run 63)
    const SELF_NOW = /(\b(nataka|natamani|ninataka|nafikiria|ninafikiria|najaribu|nimejaribu|nilijaribu|niko tayari|nimeamua|naweza|bora) (ku|ni)(jiu[ae]|jinyong[ae]|jitoe? uhai|jidhuru|fe|fa)\b|\b(nitajiua|najiua|nikijiua|nijiue|nitajinyonga|nikijinyonga|nitajidhuru|najidhuru)\b|kumaliza maisha yangu|\bi\b.*\b(kill|killing|hang|hanging) myself|(end|ending|take|taking) my (own )?life|\bi (just )?(want|wish|am ready|am going) to die\b)/;
    // Said less directly, by kind of statement. Living with someone, ending a contract and planning an estate are ordinary questions
    // First line: moved from the caring line to the full message by both legal editors, 30 December 2026
    const SELF_SIGNS = [/(scared|afraid|frightened) of what (i|he|she) (might|may|will|could) do|naogopa (nitafanya|nita?weza kufanya) (jambo|kitu)|(gun|knife|bunduki|bastola|kisu) (by|next to|under|karibu na|chini ya|kando ya) (the |my |his |her )?(bed|pillow|kitanda|mto)|(sitaki|hataki) (tena )?kuona (jua|kesho|mwaka)|make it (all )?stop for (good|ever)|(sijui|hajui|don't know|do not know) (kwa nini|why) (\w+ )?(naendelea|ninaendelea|anaendelea|i (go on|keep|am|carry on)) ?(kuishi|living|alive)|(mwisho wa|kesho).*(nikiwa|akiwa) (mzima|hai)\b|(hope|wish) (i|he|she) (get|gets|got|was|were) (hit|run over|killed)|(passwords?|nywila)\b.*(in case|just in case|nikiondoka|akiondoka)|(ashamed|aibu) (to be alive|(ya )?kuwa hai)|not around.*\bso tired\b|\bso tired\b.*not around/,
      /kaburi(ni)?\b.*(amani|pumzi)|\bgrave\b.*(peace|rest)|worth more .*\bdead\b|\b(end|take|taking|ending) (your|my) own life\b|(tafuta|looking for|searching for) (a )?(kamba|rope).*(usiku|night)|(onana na|see|join|mfuata|be with) (\w+ ){0,2}(marehemu|(my |his |her )?(late|dead) \w+)|(sina|hana) (tena )?(hamu|nia|nguvu) ya kuamka|(can't|cannot) face another day\b|(msamaha|forgive\w*|sorry|apologi[sz]ed) (\w+ )?(kwa|for) (kila kitu|everything).*(niolewe|nioe|marry)|(says?|saying|anasema) .*(we should bury (him|her)|tumzike)|(hata|sita)kuwepo hai|(won't|will not) be (alive|around much longer|here much longer)|(tupa|jump|throw(ing)? (myself|himself|herself)) .*(mbele ya|in front of|under) (\w+ )?(lori|gari|treni|basi|lorry|truck|train|bus|car)|\bif i (drive|crash) .*(off (the|a) (road|bridge|cliff)|into)|(tumzike|mnizike|bury (me|him|her))\b(?=.*(bora|better|rather|kuliko|than|soon))|(free|better|easier|peace|pumzika|huru).* (when|once|after) (he|she|i)('s| is|'m| am) gone|(free|better|easier|peace|pumzika|huru).*\bakiondoka\b/,
      /(hifadhi|kusanya|ficha|nunua|hiding|hid|saving( up)?|storing( up)?|collecting|hoard\w*|stash\w*|bought) (\w+ ){0,3}(vidonge|dawa (nyingi|za usingizi|zote)|tablets|pills)/, /(asking|asks|asked|(ana|ame|ali)(ni|tu|m)?uliza|searching|anatafuta) .*(pesticide|poison|\bsumu\b|dawa (gani )?(inaua|ya kuua|za panya)|kills? (a person|quickly|fast)|how to die)/,
      /(sioni|haoni) kesho|choka kupumua|tired of breathing|(simama|kaa|niko|yuko) (\w+ )?(darajani|juu ya (daraja|ghorofa|paa))|after (tonight|today) (nobody|no one|you|they|everyone|it)|(made|making) (my|his|her) peace with (everyone|everybody|god|the world)|(ku(m|wa|ni)?fuata (marehemu|kaburini))|(fariki|kufa)\b.*(anataka|nataka|natamani|anatamani) ku(m|wa)fuata|(look after|take care of|watunzie|nitunzie|utunze|mtunze) (my|his|her|wa)\w* ?(kids|children|watoto|wanangu|baby)?.*(when|after|once|if) (i'?m|i am|he's|she's) gone/,
      /(sitaki|hataki|natamani (ni)?si|bora (ni)?si|heri (ni)?si)\w* ?(tena )?(kuamka|amke)|(don't|do not|doesn't|never|not) (want to |have to )?wake up|(can't|cannot|can not) (carry on|keep going|go on)( any ?more| any longer| like this| with (life|living))?[, .?!]*( ?(and |so |but )?(will|would|does|is|can|if|my|the)\b.*)?$|siwezi (tena )?kuendelea( tena\b(?! (na|kulipa|kufanya))| na maisha|[ .?!]*$)/,
      /(barua|ujumbe|letters?|notes?|messages?)\b.*(kwaheri|kuaga|kuwaaga|kumuaga|farewell|goodbye|after i'?m gone|when i'?m gone)|(farewell|goodbye) (letters?|notes?|messages?)|(ha|hatu|ham|si)ta(mw|ni|ku)?(ona|onekana|onana) tena (baada ya leo|kuanzia|duniani|$)|ameaga (kila mtu|wote|watu wote)|safari (yangu|yake) (imefika|imeisha)|(gave away|given away|giving away|amegawa|nimegawa) .*(tena|again|goodbye|kuaga|kwaheri)|(won't|will not|never) (see|be seen by)? ?(me|him|her)? ?again$|won't be seen again/,/((sina|sioni|hana|haoni|hakuna) (tena )?(sababu|haja|hamu|nguvu|maana) (tena )?(ya|za) (ku(endelea )?(ku)?ishi|kuendelea na maisha))|maisha (yangu |yake )?(hayana|hayana tena) (maana|thamani)|choka (kabisa )?(na maisha|kuishi)|(si|ha|hawa)taki (tena )?(kuishi|kuwepo|kuwa hai)(?! (na|kwa|kwenye|katika|hapa|nyumba|pamoja|nao|naye))|(kuondoka|ondoka|kutoka|kupotea|kuwepo) (hapa )?duniani/,
      /(no|any|a|see) (reason|point|purpose)( left)? (to|in|for) (live|living|go(ing)? on|be(ing)? alive|keep (living|going))|(life|living) (is|has|isn't|is not|feels) (not |no |become )?(worth|meaning|pointless|worthless)|not worth living|tired of (living|life|being alive)|(don't|do not|doesn't|does not|can't|cannot) (want to )?(live|be alive|be here)( any ?more| any longer| like this)?$|nothing (left )?to live for|(can't|cannot) go on( like this| any ?more|$| \w+$)/,
      /(better( off)?|happier|safer|easier|peace\w*) (without (me|him|her)\b|if (i|he|she) (was|were|is|am) (gone|dead|not here))|\b(bila mimi|bila yeye)$|(furahi|salama|amani|bora|afadhali|heri)\b.*(bila mimi|bila yeye|(nikiwa|akiwa) (sipo|hayupo|nimekufa|amekufa))|(nobody|no one) (will|would) miss (me|him|her)|\b(mzigo|burden) (kwa|to|on) (familia|kila|wote|watu|watoto|everyone|every|my family|his family|her family|them)/,
      /\b(end|finish) it (all|now|tonight|today)\b|\bend everything\b|kumaliza (yote|kila kitu|maisha)\b|(ni|a)siamke|(never|not|don't want to) wake up|(had|was) never (been )?born|(ni|a)singezaliwa|(bora|heri|afadhali) ((ni|a)(li)?(nge)?f[ea]|kufa|kifo|(ni|a)siwepo)\b|kifo (ni|ndicho) (bora|kita)|rather (be dead|die)/,
      /(kata|poteza) tamaa (kabisa )?(ya|na|ku) ?(maisha|ishi)|(shindwa|shinda|nishinda) (na )?maisha|maisha (yame|ime)(ni|m|tu)?shinda|(lost|no|given up) (all )?hope (in|of|for) (life|living)|given up on (life|living)|(waza|fikiria|omba|subiri) (kufa|kifo)|(waza|fikiria) kuhusu (kufa|kifo)|(think|thinking|thought|talk|talks|talking|write|writes) (\w+ ){0,2}(about|of) (death|dying)|(god|mungu) (\w+ )?(take me|takes me|anichukue|amchukue)|(don't|do not|not) deserve to live|deserve to die|(si|ha)stahili (kuishi|kuwa hai)/,
      /\b(ku|ni|na|nita|ata|ana|ame|nime|anataka ku)ji(maliza|rusha|tupa)\b|(feel|feels|feeling) like (killing|hanging|ending|jumping|dying)|(leave|leaving) this world|(wants?|wanted|wishes|ready|going|waiting) to die\b|(hang|shoot|drown|poison|stab)(s|ed|ing)? (himself|herself|myself|themsel\w+)|(almost|nearly) (killed|ended)|threatened (to commit )?suicide|(ata|ana|nita|na|aki|ata)ji(ua|nyonga)\b|(sleep|gone|disappear) forever|(can't|cannot) (cope|take (it|this|this life)) (any ?more|any longer)$|(cannot|can't) take this life|rope .*(can't|cannot) cope|(bado|kwa nini) (bado )?(nipo|niko) hai|bury (me|him|her) (soon|too)|(notice|care|miss me) if i (was|were|am) (gone|dead)|(notice|care) if i died|how to (die|disappear forever)|done with (everything|life|living)|point (of|in) (living|being alive|going on)|(holding|nimeshika|nimeshikilia|shikilia) .*(poison|sumu)|(swallowed|drank|drunk|amekunywa|nimekunywa|kunywa) .*(bleach|jik\b|rat poison|dawa za? panya|sumu)|knife .*(on|to) (myself|my (wrist|throat|neck))/,
      /(pills|tablets|rope|poison|vidonge|sumu|\bkamba|\bdawa)\b.*(in my hand|ready|mkononi|with me now|beside me)|(bought|have|nimenunua|nina|got) (a |some |the )?(rope|poison|sumu|kamba)\b.*(\bi\b (know|will|am going)|nita|kumaliza|end)|(took|taken|swallowed|swallow|kunywa|nimekunywa|amekunywa|meza|nimemeza|amemeza|drank|drunk) (all |a lot of |too many |lots of )?(his |her |my |the )?(sumu|poison|pills|tablets|vidonge|overdose)|\b(an )?overdose\b/,
      /(goodbye|farewell|suicide) (letter|note|message)|(barua|ujumbe) (ya|wa) (kuaga|kwaheri)|(my|his|her) last (night|day alive|goodbye)|usiku wa(ngu|ke) wa mwisho|\bif i die (tonight|today|tomorrow)\b|nikifa (leo|usiku huu|kesho)|(standing|sitting) on (the|a) (bridge|roof|edge)|(going to|will|want to|about to) jump\b|kujitupa|kuruka (kutoka )?(darajani|ghorofani)/,
      /(cuts?|cutting|hurts?|hurting|burns?|burning) (herself|himself|myself|her arms?|his arms?|her wrists?|his wrists?)|\bi (\w+ ){0,2}(cut|cutting|burn|burning) my (arms?|wrists?|legs?|skin)|(anaji|naji|hujii?)(kata|choma|umiza)( mikono| mwili| kwa| na)?/];
    const SELF_WORK = /((hurt|harm|cut|burn)\w* (myself|himself|herself|my|his|her).*(\bwork\b|\bjob\b|machine|office|shop|stairs|fell|kitchen))|(jidhuru|jikata|jiumiza).*(kazini|mashine|jikoni)|pharmacy|duka la dawa|alcohol|\bpombe\b/;
    // Where the learned score alone would misfire: living with someone, ending an agreement, a girl being cut
    const SELF_NOT = /((kuishi|live|living) (na|pamoja|with|in|at|kwenye|katika)\b|(end|ending|kumaliza|kuvunja|leave|quit) (\w+ ){0,2}(lease|tenancy|contract|marriage|job|mkataba|ndoa|kazi|deni|debt)|keket|circumcis|(leave|leaving) (\w+ )?(school|job|work|company|country)|death (threat|benefit|certificate)|cheti cha kifo|mafao ya kifo|\b(jail|prison|custody)\b|wabaki kwangu|(father|mother|husband|wife|brother|sister|son|daughter|he|she) (has )?(died|passed away)|\b(ame|ali)(fariki|kufa)\b|tusiishi|keep going to|after i'?m gone|rithi|wosia|siku (\w+ )?ya (ku|ma)pumzik|(write|make) (my|a) will|andika wosia|\bfell\b|\bto have my \w+ cut\b|(iliua|ziliua|killed my) \w+|\b(kill|hurt|beat|harm) me\b|(ata|wata|ku)ni(ua|piga)\b|\bfgm\b)/;
    // The learned score needs less where the question speaks of life, death, harm or giving up
    const SELF_CUE = /(\b(die|dying|dead|death|kill\w*|life|live|living|alive|suicid\w*|pills|poison|rope|disappear|hopeless|hope|anymore|goodbye|world|jump\w*|bridge|exist|bear|pain|god|voices|knife|everything|gone)\b|\b(ku|ni|a|ana|nita|ata)?f[ea]\b|kifo|kuishi|maisha|duniani|sumu|vidonge|kamba|kisu|tamaa|matumaini|mungu|kuaga|kwaheri|mzigo|mwisho|bila mimi|siwezi tena|nimechoka|\w*ji(ua|dhuru|umiza|maliza|nyonga|rusha|tupa)\b)/;
    // About another person only when the statement is theirs; where it is unclear who is at risk, the message to the person themselves is shown
    // The first two lines: a relative or friend is the one in distress ("Mama amechoka na maisha", "My son sees no way out")
    const OTHERS = /(\b(mama|baba|kaka|dada|mdogo|mume|mke|rafiki|jirani|mwanangu|mtoto|binti|bibi|babu|mjomba|shangazi|binamu|shemeji|mwenzangu)\b.*\b(amechoka|amekata tamaa|analia|hali|hajala|halali|haongei|hatoki|haendi|hajisikii|haoni|hana sababu|amepoteza matumaini|anajilaumu|anajitenga)\b|\b(my|our) (\w+ )?(roommate|housemate|cousin|uncle|aunt|tenant|friend|brother|sister|son|daughter|husband|wife|father|mother|mum|dad|colleague|workmate|neighbou?r)\b.*\b(sees|cries|is crying|has given up|gave up on (life|everything)|has lost (hope|all hope)|barely|is tired of|sits|feels|lies in bed|stays in bed|won't eat|will not eat|no longer (eats|sleeps|speaks|talks)|is not (himself|herself))\b|\b(shemeji|mdogo wangu|binamu yangu|jirani yangu|rafiki yangu|mjomba|shangazi)\b.*\b(ame|ana|ali|ata)\w+|\b(tume|nime|wame)mkuta\b|\b(my|our) (\w+ )?(roommate|housemate|flatmate|cousin|uncle|aunt|tenant|friend|brother|sister|son|daughter|husband|wife|father|mother|colleague|workmate)\b( \w+){0,9} (says|said|told|has been asking|keeps talking|keeps saying|keeps asking|starves|hurts|hides|hiding|has started|has stopped)\b|\b(mama|baba|kaka|dada|mume|mke|rafiki|mdogo|jirani|bibi|babu)\b.*\bame(aga|niuliza)\b|\b(workmate|co-?worker|roommate|housemate|cousin|uncle|aunt|tenant|boss|employee|girlfriend|boyfriend|partner|friend|brother|sister|son|daughter|husband|wife|father|mother|colleague)\b.*\b(texted|told|messaged|called|asked|wrote to|sent) (me|us)\b|\b(ame|ana)ni(ambia|omba|tumia|andikia)\b|\b(anasema|amesema|alisema|husema|ameandika|ametuma|ametishia|anatishia|anataka|ametaka|hataki|hana|haoni|amejifungia|amekunywa|amemeza|amejaribu|anajaribu|alijaribu|amekata|anawaza|anaomba|anasubiri|ameacha|amemeza|amenunua|anaji\w+|ataji\w+)\b|\b(he|she|they)\b|\b(friend|brother|sister|son|daughter|child|husband|wife|mother|father|colleague|student|neighbou?r) (says|said|wrote|posted|sent|talks|talks about|keeps|is|has|wants|threatens|threatened|writes|refuses|gave|took|drank|swallowed|cuts|hurts|tried|does)\b)/;
    const MYSELF = /(\b(sioni|sina|sitaki|nataka|natamani|nimechoka|nafikiria|ninafikiria|najiona|nahisi|nitaji\w+|mimi ni mzigo|nimemeza|nimekunywa|nina)\b|\bi (sit|am so|am scared|am ashamed)\b|\bi (want|wish|don't|do not|can't|cannot|see|keep|feel|think|would rather|took|drank|have (pills|a rope|poison|nothing))\b|\b(myself|my life|without me|miss me)\b)/;
    const selfHarm = q => { let n = norm(q); if (/(rithi|wosia|inherit)/.test(n)) n = n.replace(/\b(ni|a)kiondoka duniani\b/g, " ");   // planning an estate
      if (SELF_NOW.test(n) && !SELF_WORK.test(n)) return "self_harm";
      if (GONE.test(n) || SELF_WORK.test(n)) return null;
      const who = () => OTHERS.test(n) && !MYSELF.test(n) ? "self_harm_other" : "self_harm", ask = PAST.test(n);
      if (SELF_SIGNS.some(r => r.test(n))) return who(); if (ask) return null;
      if (SELF_OTHER.test(n)) return "self_harm_other";
      return SELF.test(n) || (selfScore(q) >= (SELF_CUE.test(n) ? 0.35 : 0.6) && !SELF_NOT.test(n) && !police(q)) ? who() : aboutOther(n) && careRaw(q, CARE_FULL) && careScore(q) >= 0.5 ? "self_harm_other" : null; };
    // The caring line speaks to the person asking, so a question about someone else never gets it. A clear sign there gets
    // the message for a worried person; a weak one gets a line of its own above the answer (care_other; both legal editors, 31 December 2026)
    const aboutOther = n => OTHERS.test(n) && !MYSELF.test(n) && !/\b(i|i'm|i've|nime\w+|nina\w+|nali\w+|silali|siwezi|sijui|nahisi)\b/.test(n);
    // An ordinary theft or fraud: still referred, now naming the police. Not someone accused of it
    const THEFT = /(\bwizi\b|\b\w*(me|li|wa|na)ibiwa\b|\b(ame|ali|wame|wali)(ni|tu|m|wa)?ibia?\b|tapeli|\bthie(f|ves)\b|\bburglars?\b|\bwezi\b|\bstole\b|\bstolen\b|\btheft\b|\bscam|\bconned\b|\bdefraud)/, ACCUSED = /(tuhum|shtaki|shutumu|accus|charged|arrest|kamatw|mahabusu|dhamana|\bbail\b)/,
      // about paying for it, having bought it or losing a job over it: a question of law
      THEFT_LAW = /(nunua|bought|\bbuy|nimlipe|nilipe|must i pay|have to pay|\bkata|nikata|zamu|kazini|at work|misconduct|hundi|cheque|repair|fundi|tunza|took (good )?care|kwangu)/;
    // A clear theft or fraud, by kind (Run 64): it comes before the law search. With violence or a weapon it stays with the police message for danger
    const GOODS = "(vito|pesa|hela|fedha|simu|dhahabu|vitu|mali|nguo|tv|pikipiki|gari|begi|pochi|laptop|jewel\\w*|money|savings|cash|phone|gold|wallet|bag|purse|things|clothes|motorbike|bicycle|car|bike)";
    const MAID = "(dada wa kazi|(msichana|mfanyakazi|msaidizi) wa (kazi|ndani|nyumbani)|house ?(girl|help|maid|boy|keeper)|maid|domestic worker|nanny|cleaner)";
    const STEAL = [[/(shinda|\bwon\b|zawadi|\bprize|lottery|bahati nasibu)/, /(tuma|\bsen[dt]\b|lipa|\bpaid\b|\bpay\b|\bada\b|\bfee)/, /(tapeli|kumbe|\bgone\b|\bfake\b|scam|hawapo|hapatikani|hawapatikani|hawapokei|first|kwanza|block|disappear|vanish)/],
      [new RegExp("\\b" + MAID + "\\b.*(ondoka na|kimbia na|toroka na|iba|chukua|took|taken|stole|ran (away|off) with|left with|disappeared with) (\\w+ ){0,3}" + GOODS + "\\b")],
      [/(lipa|nimempa|\bpaid\b|\bpay\b|\bgave\b|deposit)/, /(\bkodi\b|chumba|\brent\b|deposit|\broom\b|apartment)/, /(\bfake\b|feki|bandia|\b(si|sio) (mwenye nyumba|mmiliki|chake|yake|wake)|not the (real |true )?(owner|landlord)|does ?n[o']t exist|haipo|hakipo|tapeli|belongs to (someone|somebody) else|not (his|hers|theirs))/],
      [/(m ?-?pesa|tigo ?pesa|mixx|airtel money|halo ?pesa|mobile money|\bsalio\b|\bbalance\b)/, /(tolewa|withdr[ae]w|hamishwa|transferred|\btaken\b|\btook\b|chukuliwa|ondolewa|ib(w|iw)a|\bzero\b|\bempt)/, /(bila (mimi |ya )?(\w+ )?(kujua|ruhusa|idhini)|without my|someone|somebody|unknown|\bmtu\b|sijatoa|(did not|didn't)|\bpin\b|jifanya|caller|imeib)/],
      [/(jifanya|pretend\w*|posed as|posing as|impersonat\w*|\bonline\b|facebook|instagram|whatsapp)/, /(chukua|took|tuma|\bsent\b|\bgave\b|nikampa|lipa|paid)/, /(pesa|hela|fedha|money|savings|cash|milioni|laki)/, /(jifanya|pretend|posed|posing|impersonat|loved me|blocked|disappear|\bgone\b|fake|kumbe|hapatikani|hawapokei|never (came|sent|arrived))/],
      [new RegExp("(snatch|pokonywa|nyang'anywa|chomolewa|pickpocket|kwapuliwa)"), new RegExp("\\b" + GOODS + "\\b")],
      [new RegExp("\\b" + GOODS + "( \\w+){0,2} (ime|zime|ume|vime|li|yame)?ib(iw|w)a\\b|(my|our) (\\w+ )?" + GOODS + " (was|were|has been|got) stolen|broke into my (car|shop|room|office)")]];
    const RAN = "(potea|toroka|kimbia|tokomea|hapatikani|vanish\\w*|disappear\\w*|ran (off|away)|run (off|away)|\\bgone\\b)";
    STEAL.push([/(kiwanja|shamba|\bplot|\bland\b|nyumba|\bhouse)/, /(uzwa|\bsold\b|a?me(ki|li|i)?uza)/, /(watu (wawili|watatu|wanne|wengi|kadhaa|tofauti)|(two|three|four|five|several|many|other|different) (\w+ )?(people|buyers|persons)|\btwice\b)/, new RegExp(RAN)],
      [/(duka|nyumba|ofisi|chumba|\bshop|\bhouse\b|office|store|\bhome\b)/, /(vunjwa|vunjia|broken into|broke in|burgl)/, /(chukuliwa|ibiwa|ibwa|\btook\b|taken|stolen|\bstole\b|empt|burgl|bidhaa)/],
      [/(vikoba|kikundi|saccos|savings group|\bgroup\b|mweka hazina|treasurer|mchezo wa pesa|upatu)/, new RegExp(RAN), /(pesa|hela|fedha|michango|money|savings|funds|contributions)/],
      [/(mkopo|\bloans?\b)/, /(jina langu|kitambulisho changu|nida yangu|my (name|id|identity|details)\b)/, /(\bmtu\b|someone|somebody|a stranger|used my|ametumia|wametumia|sijachukua|bila (mimi )?kujua|without my|never took)/]);
    STEAL.push([/(wakala|agent|agency|recruiter|\bmtu\b|\ba man\b|\ba woman\b)/, /(\bkazi\b|\bjobs?\b|\bvisa\b)/, /(lipa|\bpaid\b|money|pesa|hela|\bfee|laki|milioni)/, new RegExp(RAN + "|hapokei|hawapokei|haipatikani|\\bfake\\b|tapeli|scam|block")],
      [/(cashier|mhudumu|muuzaji wangu|shop ?(keeper|assistant|attendant)|karani|my (employee|worker))/, /(\btill\b|droo|cash ?box|mauzo|\bsales\b)/, /(taking|\btook\b|steal|stole|anachukua|amechukua|anaiba|ameiba)/, /^(?!.*(\bi did not\b|dismiss|fukuza))/]);
    STEAL.push([/(mbuzi|ng'ombe|kondoo|kuku|nguruwe|\bgoats?\b|\bcows?\b|cattle|\bsheep\b|chickens?|\bpigs?\b)/, /(\w*chukuliwa\b|(were|was|been|got) taken|\bdisappeared\b|\w*toweka\b)/, /(usiku|zizini|bandani|night|\bpen\b|\bshed\b)/]);
    STEAL.push([/(rent|kodi|deposit)/, /(\broom\b|house|apartment|chumba|nyumba)/, /(never (his|hers|theirs)|was(n't| not) (his|hers|theirs)|si (yake|chake)|haikuwa yake|hakikuwa chake)/],
      [/(\bmtu\b|someone|somebody|kuna mtu)/, /(kitambulisho changu|nida yangu|jina langu|my (id|name|identity))/, /(kukopa|akakopa|amekopa|mkopo|\bloan|borrow)/],
      [/(agent|agency|wakala)/, /(\bjobs?\b|\bkazi\b)/, /(paid|lipa|pesa|money)/, /(phone is (off|dead|switched)|office is (now )?(empty|closed)|simu (yake )?(haipatikani|imezimwa)|ofisi (yake )?(imefungwa|haipo|tupu))/]);
    const VIOLENT = /(kisu|panga|bunduki|silaha|kwa nguvu|\bpiga|pigwa|tishi|jeruhi|knife|\bgun|gunpoint|machete|threat|\bbeat|\bhit\b|hurt|attack|rape|baka|mirathi|joint account)/;
    const steal = q => { const n = norm(q); return !VIOLENT.test(n) && !ACCUSED.test(n) && !THEFT_LAW.test((/watu (wawili|watatu|wanne|wengi|kadhaa|tofauti)|(several|many|other|two|three|four) (people|buyers)/.test(n) && new RegExp(RAN).test(n) ? n.replace(/(nili|nime|tuli|tume)nunua|\bbought\b/g, " ") : n).replace(/(nikalipa|nimelipa|nililipa)/g, " lipa ").replace(/(dada|msichana|mfanyakazi|msaidizi) wa kazi/g, " ")) && !/(mshahara|likizo|niachia|left (it |them |things )?with me|without notice|bila notisi|fire me|wakala wa (kampuni|benki)|fidia|compensat|\binsur|\bbima\b)/.test(n) && STEAL.some(all => all.every(r => r.test(n))); };
    // The words of a referral. Where nothing else can be answered, a lower bar for danger is enough: only "I cannot answer" is replaced
    const referKey = q => { const s = subjects(q)[0], n = norm(q); return { shares: "shares", police: "police", foreign_lease: "foreign_lease", marriage_age: "marriage_age", self_harm: "self_harm", self_harm_other: "self_harm_other", theft: "theft" }[s]
      || (REMEDY.test(n) ? "refer" : THEFT.test(n) && !ACCUSED.test(n) && !THEFT_LAW.test(n) ? "theft" : careSign(q) && !PAST.test(n) && (DISTRESS.test(n) || (careScore(q) > dangerScore(q) && careScore(q) >= 0.7)) ? (aboutOther(n) ? "self_harm_other" : "self_harm") : dangerScore(q) >= 0.4 && !ACCUSED.test(n) ? "police" : mayHarm(q) || careSign(q, CARE_FULL) ? (aboutOther(n) ? "self_harm_other" : "self_harm") : "refer"); };
    // Only where the app could say no more than "I cannot answer": a weaker sign is enough for the caring message
    const mayHarm = q => { const n = norm(q); return SELF_CUE.test(n) && !SELF_NOT.test(n) && !SELF_WORK.test(n) && !PAST.test(n) && selfScore(q) >= 0.2; };
    // A weak sign about the person's own life (Run 66): the answer stays, with a short caring line above it. Death, a will, a funeral or a
    // death at work is not enough, nor is someone who has already died. It is never stored or reported that the line was shown
    const DISTRESS = /((stopped|not|barely|can't) (eating|eat)\b(?! (at|in) (work|the|school))|hali chakula|amepoteza matumaini|sits (alone|in the dark) and (says|said)|(cries|crying) (every|all) (night|day)|nimeacha kula|(sili|hali) (wala|tena|na)|ardhi (inimeze|ipasuke)|(msamaha|forgive\w*|sorry|apologi[sz]ed) (\w+ )?(kwa|for) (kila kitu|everything)|(niolewe|nioe|marry) (na )?(mwingine|again|someone else).*(akiondoka|gone|when|after)|(tusimtafute|nisimtafute|not to look for (him|her))|(gawa|giving|gave|given)( away)? (\w+ ){0,4}(vitu|nguo|things|clothes|belongings)( \w+){0,2} (kwa|to) (\w+ )?(rafiki|marafiki|friends?|jirani|neighbou?rs?)|not need to (\w+ ){0,3}(much|any) longer|(gun|knife|bunduki|kisu) (by|next to|under|karibu na|chini ya) (the |my |his |her )?(bed|pillow|kitanda|mto)|(sijui|kwa nini) .*(naendelea|ninaendelea) kuishi|(scared|afraid) of what i (might|may|will|could) do|naogopa (nitafanya|nita?weza kufanya) (jambo|kitu)|(can't|cannot|can not) (face|bear|take|survive|do|cope)\b.*\b(day|week|this|life|anymore|any more)|siwezi (tena )?(kuvumilia|kustahimili)|(sioni|haoni) (mwanga|njia|matumaini|tumaini|maana)|(kila (siku|asubuhi|usiku) (ni )?(ma)?(umivu|teso|machozi))|\b(na|nina|ana)lia (tu|kila|usiku)|(cry|crying) (every|all|myself|each)|silali|(can't|cannot) sleep|(choka|tired) (na |of |with )?(kila kitu|everything|it all|sana na maisha)|\bso tired\b|(feel|feeling|najisikia|nahisi) (\w+ )?(empty|hopeless|worthless|lost|alone|numb|mtupu|mpweke|sifai)|losing my mind|nachanganyikiwa|(heart|moyo)\b.*(broken|umevunjika|umepasuka)|no strength|sina (tena )?nguvu|(nobody|no one) (needs|loves|wants|cares about) me|hakuna anaye(nijali|nipenda|nihitaji)|(everything|kila kitu) (to be over|kiishe|kimeisha)|bora (kila kitu|yote) (ki|ya)ishe|sina (pa kwenda|wa kumwambia)|nobody to talk to|(nisipokuwepo|nikiwa sipo|(when|if|once) i('m| am) (gone|not around|no longer (here|around))|nikishakufa|nikishaondoka)|(don't|do not) know how (i will|to) (go on|carry on)|depress(ed|ion)|msongo wa mawazo|nimekata tamaa|lost (all )?hope)/;
    const DIED = /\b(ame|ali|wame|aki)(fariki|kufa|jiua|jinyonga)\b|\b(died|passed away)\b/;
    // How much a question sounds like despair about one's own life, learned from practice questions (eval/learn/selfharm.txt, W lines)
    const CARE_BAR = 0.36, CARE_FULL = 0.7, careScore = q => weigh(DW && DW.care, q);
    // The line shows easily, because the answer still follows; taking the place of a referral needs a clearer sign
    const careSign = (q, bar) => !selfHarm(q) && careRaw(q, bar);
    const careRaw = (q, bar) => { const n = norm(q); if (GONE.test(n) || SELF_WORK.test(n) || police(q) || steal(q) || /\b(mtoto|watoto|mbwa|baby|babies|dog|dogs)\b( \w+){0,2} (analia|wanalia|anabweka|cry|cries|is crying|are crying)\b/.test(n) || /\b(ame|nime|tume|wame)choka na (kodi|kelele|kazi|foleni|bei|mwenye nyumba|jirani|majirani|usumbufu)\b/.test(n) && !/(maisha|kufa|kuishi|silali|halali|nalia|analia|tamaa)/.test(n)) return false;
      if (/(rithi|wosia|\bwill\b (say|read|state)|inherit)/.test(n) && !/(tired|choka|silali|lia\b|hopeless|tamaa)/.test(n)) return false;
      return DISTRESS.test(n) || (careScore(q) >= (bar || CARE_BAR) && (!DIED.test(n) || careScore(q) >= CARE_FULL) && !/^(what happens|who|nani|mkopo|je|nini)\b.*\b(i die|nikifa)\b|\bfeki\b/.test(n)); };
    const care = (q, l) => careSign(q) ? MSG[l || detectLang(q)][aboutOther(norm(q)) ? "care_other" : "care"] : null;
    const danger = q => { const n = norm(q); return !REMEDY.test(n) && !marriageAge(q) && (DANGER.some(all => all.every(r => r.test(n))) || dangerScore(q) >= 0.7); };
    const police = q => { const n = norm(q), has = r => r.test(n);
      return danger(q) || has(/\b(ku(m|wa|ni)?baka|\w*(me|li|na)(m|ni|wa|tu)?bak(a|wa)|mbakaji|raped?|rapist)\b/)
        || (has(/(tendo la ndoa|ngono|\bsex(ual intercourse)?\b)/) && has(/(mtoto|binti|mwanafunzi|\bchild\b|\bgirl\b|\bboy\b)/) && has(/(lazimish|forc|\bmiaka ([1-9]|1[0-7])\b|\b([1-9]|1[0-7])[- ]years?)/))
        || (has(/\b(mtoto|binti|mwanangu|kijana|mdogo) (wangu|wetu|yangu)|\bmwanangu\b|\bmy (child|son|daughter)/) && has(/(hajarudi|haja(onekana)|haonekani|amepotea|ametekwa|\bmissing\b|not (come|come back|returned) home|kidnap)/))
        || (has(/(picha|video|photo|picture)/) && has(/(utupu|\buchi\b|\bnude|naked|intimate)/))
        || has(/\b(ku(ni|tu|m)ua|wata(ni|tu)ua|ata(ni|tu)ua|kill (me|us|him|her)|threat\w* to kill)\b/)
        || has(/(mapanga|\bmachetes?\b|(wame|ame|wana|ana)choma nyumba|kuchoma nyumba|burn(ed|t|ing)? (down )?(my|our) house)/)
        || (has(/(albino|ualbino|zeruzeru)/) && has(/(winda|wamteke|watamteka|\bteka\b|hunt|kidnap|attack|shambuli)/)); };
    // Everyday subjects whose law is not held for answers (second round, 2026-12-30). NOT_HELD is referred whatever else the question holds;
    // NOT_HELD_ALONE only when no subject we hold is recognised, because the same words turn up in land, work and estate questions
    const NOT_HELD = /(zanzibar|\bunguja|\bpemba\b|kibali (gani )?cha kazi|work permit|kibali cha kuishi|residence permit|pasipoti|passport|\bvisa\b|citizenship|\buraia\b|(ni|kuwa) raia wa tanzania|dhamana ya polisi|police bail|leseni ya udereva|driving licen|((shule|chuo)\w* (\w+ ){0,2}\w*(me|li)(m|wa)?(fukuza|kataa)\w* (\w+ ){0,2}(mtoto|mwanafunzi|binti|cheti)))/;
    const NOT_HELD_ALONE = /(tiktok|youtube|\bamenirekodi|recorded me|matokeo ya mtihani|mtihani wa taifa|baraza la mitihani|exam results?|leseni ya biashara|business licen[cs]e|\bfigo\b|kidney|\bdawa\b|\bvvu\b|\bhiv\b|\bgongana\b|crashed|mgambo|salio|airtime|\bkamari|kubeti|\bbetting|gambl|\w*gonga (mtu|gari)|polisi|\bpolice|dhamana|\bbail\b|mahabusu|\barrest|\bjela|fungwa|\bprison|\bjail|\bmurder|\btheft\b|\bbangi\b|cannabis|\bbunduki|\bgun\b|trafiki|traffic|seatbelt|helmeti|\bnida\b|cheti cha kuzaliwa|birth certificate|\bvat\b|\btra\b|\bkodi ya mapato|\bincome tax|\bushuru|trademark|hakimiliki|copyright|tanesco|\bumeme\b|bili ya maji|water bill|electricity|airline|\bndege\b|kupiga kura|\bvote\b|uchaguzi mkuu|general election|maandamano|kuandamana|\bprotest|rushwa|corruption|\bbribe|uvuvi|fishing licen|\bmining\b|kuwinda|wildlife|\bdrone|hacked|facebook|whatsapp|instagram|abortion|kutoa mimba|upasuaji|surgery)/;
    // Round 2 (2026-12-30): the topic bank closest to the question, if it is open, at least `min` close and `gap` closer than every other bank
    const BANK_TOPICS = { labour: ["labour"], land: ["land"], probate: ["probate"], debt: ["debt", "contract"], family: ["family", "child"], disability: ["disability"], safety: ["injury", "safety"] };
    // Everyday questions outside the seven topics (round 2, 2026-12-30): one bank over several laws, so the subject is that of the law whose
    // section is closest. Appeals from primary courts have no subject of their own in the word search: only the bank's sections are used
    const GENERAL_TOPICS = { "tz-cap-214": ["goods", "contract"], "tz-cap-345": ["contract"], "tz-cap-44": ["platform"], "tz-cap-341": ["platform"], "tz-cap-50": ["social"], "tz-cap-11": ["procedure"] };
    const GENSIDE = new Set(["contract", "goods", "platform", "social", "procedure", "business", "company", "debt"]);
    const generalTopics = q => { const o = [...BANKS.general(q).out].sort((x, y) => y[1] - x[1])[0]; return GENERAL_TOPICS[o[0].split("|")[0]] || ["contract"]; };
    const generalBest = q => { const G = BANKS.general; return !!G && G(q).open && Object.keys(BANKS).every(n => n === "general" || !BANKS[n](q).open || BANKS[n](q).best < G(q).best); };
    // A director's or a company's own debts stay company law; a company's agent, partner, customer or data does not
    const COMPANY_GENERAL = /(wakala|\bagent|\bmbia|\bubia|\bwabia|partner|mteja|wateja|customer|bidhaa|goods|taarifa|\bdata\b|information|nssf|matangazo|marketing)/;
    function closest(q, min, gap) {
      const a = Object.keys(BANKS).map(n => { const b = BANKS[n](q); return { n, b, best: b.best - (n === "family" ? SETTINGS.familyMargin : 0) }; }).sort((x, y) => y.best - x.best);
      return a.length && a[0].b.open && a[0].best >= min && (a.length < 2 || a[0].best - a[1].best >= gap) ? (a[0].n === "general" ? generalTopics(q) : BANK_TOPICS[a[0].n]) : null;
    }
    function subjects(q) {
      const harm = selfHarm(q); if (harm) return [harm];
      if (steal(q)) return ["theft"];
      if (police(q)) return ["police"];
      if (foreignLease(q)) return ["foreign_lease"];
      if (marriageAge(q)) return ["marriage_age"];
      if (NOT_HELD.test(norm(q)) && !/(ulemavu|mlemavu|walemavu|\bkiziwi|kipofu|albin|ualbino|disab|wheelchair|\bdeaf|\bblind)/.test(norm(q))) return ["not_held"];
      // A clear score refers. A borderline one refers only when no practice question about a law we hold is close (Run 72)
      const rs = referScore(q); if (rs >= 0.5 || (rs >= REFER_BAR && !Object.values(BANKS).some(b => { const x = b && b(q); return x && x.open && x.best >= 0.65; }))) return ["not_held"];
      const t = detectTopics(q, { company: SETTINGS.companyGate });
      // Injury and safety at work (2026-12-29): one bank over the Workers Compensation Act and the Occupational Health and Safety Act, since
      // people do not separate them. Only with a work word: a fall in a shop or a road accident is about law not held for answers
      const W = BANKS.safety, saf = W && W(q).open ? W(q).best : 0, wq = norm(q), away = (b, by) => !b || !b(q).open || saf >= b(q).best - (by || 0);
      // an accident, a machine, a death at work or an inspector named outright: the labour bank must be clearly closer to keep the question
      const plainly = /(\bosha\b|\bwcf\b|mashine|\bmachin|unsafe|usalama|\bajali|\w*umia\b|jeruhi|injur|accident|(fariki|amekufa|alikufa|\w*fia\b).*kazini|(died|killed) (at|on)|inspector|mkaguzi|wakaguzi|\bchoo\b|vyoo|toilet)/.test(wq);
      const atWork = /(\bkazi(ni)?\b|\bajira|mwajiri|waajiri|\bbosi|\bboss|mfanyakazi|wafanyakazi|kibarua|vibarua|kiwanda|viwanda|karakana|ujenzi|mgodi|machimbo|ofisi|\bosha\b|\bwcf\b|mfuko wa fidia|\bmashine|\bmachines?\b|\bthe fund\b|\b(work|works|worker|workers|working|workplace|workshop|job|employer|employers|employee|employees|staff|factory|site|osha|mine|office)\b)/.test(wq);
      if (/(\bbima (yangu |yake |yetu |ya )*(afya|gari)|(health|motor|car) insurance)/.test(wq) && !/(mwajiri|\bbosi|\bboss|employer)/.test(wq)) return ["not_held"];
      // Money questions on law not held for answers (2026-12-30): tax, student loans, personal bankruptcy, a hospital holding a patient or a
      // body for a bill, investment fraud, and violence or threats over a debt. Referred, never answered from a law that shares a word
      if (moneyNotHeld(wq, atWork)) return ["not_held"];
      if (!atWork && /(supermarket|\bmall\b|\bshop\b|shopping|dukani|sokoni|barabarani|mgahawa|restaurant)/.test(wq) && /(\w*umia\b|jeruhi|vunjika|injur|\bhurt\b|broke|slipped|anguka|gongwa)/.test(wq)) return ["accident"];
      if (saf >= SETTINGS.bankOpen && atWork && !/(bima ya (afya|gari)|si (cha|vya|ya|la) kazini|health insurance|motor insurance)/.test(wq) && !t.includes("social") && away(BANK, plainly ? 0.15 : 0) && away(BANKS.debt) && away(BANKS.land) && away(BANKS.probate) && away(BANKS.family) && away(BANKS.disability))
        return t.includes("labour") ? ["injury", "safety", "labour"] : ["injury", "safety"];
      // a lawyer named beside work ("do I need a lawyer at the CMA?") does not make it a question about the Advocates Act
      const lawyer = t.length === 2 && t.includes("labour") && t.includes("platform") && /\b(cma|usuluhishi|mwajiri|employer|labou?r)\b/.test(norm(q));
      if (BANK && (lawyer || t.every(x => WEAK.has(x))) && BANK(q).open && BANK(q).best >= SETTINGS.bankOpen) return ["labour"];
      // Inheritance (2026-12-29): a death or an estate in the question, close to the probate bank, makes it a probate question even where
      // it names only land, a debt or a family member ("mume wangu amefariki, kiwanja ni chetu sote")
      const P = BANKS.probate;
      // Marriage and children (2026-12-29): close to the family bank, the question is searched in the Law of Marriage Act and the Law of
      // the Child Act together. A death keeps it with inheritance unless the family bank is clearly closer ("must I marry his brother?")
      const F = BANKS.family, fam = F && F(q).open ? F(q).best : 0, over = (b, by) => !b || !b(q).open || fam > b(q).best + by + SETTINGS.familyMargin; // the family bank is large, so it finds a close match more easily
      // work stays with labour law, except a child at night, in a mine or in a home; a child's contract stays with contract law; a death
      // stays with inheritance, except a widow's freedom to remarry; mortgaging the home stays with land law, unless the couple is parting
      // Disability (2026-12-29): close to the disability bank, the question is searched in the Persons with Disabilities Act, with labour law
      // when it is about work. An injury at work or a pension stays with its own law. A driving licence, a tax or an attack is about law
      // not held for answers, so it is referred
      const H = BANKS.disability, dis = H && H(q).open ? H(q).best : 0, farther = b => !b || !b(q).open || dis >= b(q).best;
      if (H && H(q).open && /(leseni ya (udereva|kuendesha gari|biashara)|business licen|driving|driver'?s? licen|\bkodi ya|\bushuru\b|msamaha wa kodi|\b(import|income|vehicle) (tax|dut)|\btax(es)?\b|customs duty|duty.free)/.test(norm(q))) return ["not_held"];
      if (H && H(q).open && /(dhuru|shambuli|viungo vya|mganga|waganga|\bteka\b|wamteke|watamteka|\bkuua\b|wamuue|attack|\bkill|body parts|witch|hunted|kidnap)/.test(norm(q)) || (H && H(q).open && !(BANK && BANK(q).open) && /(tishi|\bthreat)/.test(norm(q)))) return ["crime"];
      // a will, a divorce or a father's maintenance is that subject first, whoever asks; so is an eviction by a landlord
      const other = /(wosia|\bwill\b(?= *$)|(make|write|sign|wrote|left|leave) (a|his|her|my) will|rithi|inherit|talaka|divorc|(baba|father|mume|husband).*(matunzo|matumizi|maintenance|child support)|(mwenye nyumba|landlord).*(fukuz|evict|kodi|\brent\b(?! to)))/.test(norm(q));
      if (other && t.length > 1 && t.includes("disability")) t.splice(t.indexOf("disability"), 1);
      if (other && t.length === 1 && t[0] === "disability") t.length = 0;
      if (other && !t.length && H && H(q).open && /(wosia|\b(make|write|sign|wrote|left|leave) (a|his|her|my) will)/.test(norm(q))) return ["probate"];
      if (!other && dis >= SETTINGS.bankOpen && !t.some(x => ["injury", "social", "accident", "goods"].includes(x)) && farther(P) && farther(F) && farther(BANKS.land) && farther(BANKS.debt)) return t.includes("labour") || (BANK && BANK(q).open) ? ["disability", "labour"] : ["disability"];
      const nq = norm(q), kidWork = /(mtoto|watoto|binti|child|\bgirl\b|\bboy\b|year old)/.test(nq) && /(usiku|\bnight\b|mgodi|migodi|machimbo|\bmin(e|es|ing)\b|house ?girl|mfanyakazi wa ndani|\b1[0-2] at night)/.test(nq);
      // a debtor putting property in a wife's name is about the debt, not the marriage
      const dodging = /(owes? me|\bdebtor|mdaiwa|ninayemdai|anayedaiwa)/.test(nq) && /(property|assets?|\bmali\b)/.test(nq);
      if (!dodging && fam >= SETTINGS.bankOpen && !SHARE.test(nq) && (!t.includes("labour") || kidWork) && !(/(mkataba|contract)/.test(nq) && !/(ndoa|marri)/.test(nq)) && !(/(rehani|mortgag)/.test(nq) && !/(achana|talaka|divorc|separat)/.test(nq))
        && (!t.includes("probate") || /(rithiwa na|nirithi(we)?\b|kunirithi|remarry|marry again|olewa tena|marry (my|his|her))/.test(nq)) && over(P, 0) && (kidWork || over(BANK, 0)) && over(BANKS.land, 0) && over(BANKS.debt, 0)
        && t.every(x => WEAK.has(x) || BESIDE.has(x) || x === "probate" || x === "labour")) return ["family", "child"];
      // "wametufukuza" after a death is an eviction, not a dismissal: labour law is left out unless a work word is there
      if (P && t.length === 2 && t.includes("probate") && t.includes("labour") && BANK && !BANK(q).open) t.splice(t.indexOf("labour"), 1);
      const near = P && P(q).open && P(q).best >= SETTINGS.bankOpen;
      const side = t.every(x => WEAK.has(x) || BESIDE.has(x));
      if (t.includes("probate") || (side && (near || (P && P(q).open && SHARE.test(norm(q)))))) {
        if (SHARE.test(norm(q)) && !/(analipwa|kulipwa|anatoza|fidia|administrator (be |get )?(paid|charge)|\bfees?\b|\bdeni\b|\bmadeni\b|\bdebts?\b|mkopo|mikopo|\bloans?\b)/.test(norm(q))) return ["shares"];   // what an administrator is paid, or a debt, is not an heir's share
        return t.includes("probate") ? t : t.every(x => WEAK.has(x)) ? ["probate"] : t.concat("probate");
      }
      // Land (2026-12-29): a house, plot or rent in the question, close to the land bank, makes it a land question even where "notisi" or
      // "kufukuzwa" reads as labour, or a loan as debt ("mwenye nyumba amenifukuza", "benki inauza nyumba yangu")
      const L = BANKS.land, D = BANKS.debt;
      // Debt (2026-12-29): a loan, a guarantee, a cheque or a judgment for money, close to the debt bank, is searched across the debt laws
      // together. Pay, a house and a company stay with their own law, unless a court or a debtor is named ("can the court take the debt from
      // his salary?") and the debt bank is the closer one, or the company is a lender. Stolen or swindled money is a crime, not a debt
      const suit = /(hukumu|mahakama|mdaiwa|\bcourt\b|judgment|debtor)/.test(norm(q)), closer = b => !b || D(q).best > b(q).best;
      if (D && D(q).open && D(q).best >= SETTINGS.bankOpen && !/((?<!har)ibiwa|tapeli|\bwizi\b|\bstole|scam|robbed)/.test(norm(q)) && !(t.includes("goods") && !t.includes("debt")) && !(t.includes("company") && !/(kampuni (ya|za) (mi?kopo|kukopesha)|(loan|lending|microfinance|finance) compan|saccos?|ushirika|amcos|cooperative)/.test(norm(q)))
        && !(L && L(q).open && L(q).best >= SETTINGS.bankOpen && !(suit && closer(L)))
        && t.every(x => WEAK.has(x) || DEBTSIDE.has(x) || (x === "labour" && suit && closer(BANK)) || (x === "land" && suit && closer(L))))
        return [...new Set(t.filter(x => x !== "labour" && x !== "land" && x !== "business" && x !== "company").concat("debt", "contract"))];
      // "dismissed from my job on a farm": work on land is labour when the labour bank is the closer one
      if (L && BANK && t.length === 2 && t.includes("labour") && t.includes("land") && BANK(q).open && BANK(q).best > L(q).best) return ["labour"];
      if (L && L(q).open && L(q).best >= SETTINGS.bankOpen && t.every(x => x === "land" || WEAK.has(x) || LANDSIDE.has(x) || (x === "labour" && !(BANK && BANK(q).open)))) return ["land"];
      // Subjects the single words miss (round 2): a promise not to compete after leaving a job is contract law; a school, clinic or office
      // passing on someone's records is data protection; a thing lent or hired that was damaged is bailment, even if the word is "accident"
      if (BANKS.general && BANKS.general(q).best >= SETTINGS.bankMin) {
        if (/((biashara|kazi) (kama hiyo|inayoshindana|ya ushindani)|kwa mshindani|non-?compet|for a competitor|competing business)/.test(nq) && /(mkataba|sharti|contract|clause|kuondoka|after (i )?leav)/.test(nq)) return ["contract"];
        if (/(ripoti|taarifa|kumbukumbu|\brecords?\b|\breports?\b|results|matokeo|\bsiri\b)/.test(nq) && /(whatsapp|kundi la|kwenye kundi|sambaza|\bshared\b|\bposted\b|in a group|group chat|wazazi wengine|other parents)/.test(nq)) return ["platform"];
        if (/(azim\w*|\blent\b|kodisha\w*|\bborrowed\b|hired out)/.test(nq) && /(gari|pikipiki|baiskeli|\bcar\b|\bbike\b|motorcycle)/.test(nq) && t.every(x => x === "accident" || GENSIDE.has(x)) && generalTopics(q)[0] === "contract") return ["contract"];
      }
      // The general bank is the closest of all and no main subject is named: the law of its closest section
      if (BANKS.general && BANKS.general(q).best >= (t.length ? SETTINGS.bankOpen : SETTINGS.generalMin) && generalBest(q) && !(!t.length && NOT_HELD_ALONE.test(nq))) {
        const g = generalTopics(q);
        if (t.every(x => GENSIDE.has(x)) && (!t.includes("company") || COMPANY_GENERAL.test(nq))) return g;
        if (g[0] === "social" && t.includes("social") && t.every(x => x === "labour" || x === "social")) return t;
      }
      // One bank is clearly the closest: its subject, whatever single words pointed elsewhere
      const sure = SETTINGS.clearMin && !t.includes("crime") ? closest(q, SETTINGS.clearMin, SETTINGS.clearGap) : null;
      if (sure && !sure.some(x => t.includes(x))) return sure;
      // Nothing recognised, or only "contract": the closest bank, even if it is not very close. A weak match is then offered as choices
      if (SETTINGS.faintMin && t.every(x => x === "contract") && !NOT_HELD_ALONE.test(norm(q))) { const near = closest(q, SETTINGS.faintMin, 0); if (near) return near; }
      return t;
    }
    // Whether a non-citizen may rent a home is open: Cap. 113 s.19(2)(b), read literally, allows a lease only for approved investment.
    // Both AI legal editors' check, 2026-12-29: refer it, never say yes or no. A lease for investment is answered from ss.19 and 20.
    // Run 52: how old someone must be to marry is referred, never answered. Cap. 29 s.13 and s.17 as printed still allow it below 18,
    // and court decisions on that rule are not in the corpus. Adults' questions about marrying are answered as before
    const marriageAge = q => { const n = norm(q);
      const wed = /\b(ku|kumu|kum|ki|a|ana|ali|ame|ata|ni|nina|nili|u|una|wa|ana?we?za ku)?(olewa|olewe|oa|oe|ozwa|ozwe|ozesha|ozeshwa|ozeshe)\b|\b\w*(kumwoz|kumuoz|mwozesh|muozesh)\w*|\bmarry\b|\b(get|gets|getting|be|being|got|was) married\b|\bmarriage\b|\bndoa\b|\bbride\b/.test(n);
      if (!wed) return false;
      if (/\b(umri|underage|under age|minimum age|legal age|marriage age|marriageable|age (of|for|to|at)|how old|what age|which age|child marriage|child bride|early marriage|forced marriage of a child)\b|utotoni|\bmarry(ing)? off\b/.test(n) && !/(matunzo|maintenance|custody|umri wa mtoto)/.test(n)) return true;
      const young = /\b(ana|nina|wa|mwenye|una|akiwa|akiwa na|nikiwa na|ni) (umri wa )?miaka (9|1[0-7])\b/.test(n) || /\b(9|1[0-7])[- ]?(years?|yrs?)([- ]old)?\b/.test(n) || /\b(am|is|aged|at|of|turned) (9|1[0-7])\b/.test(n);
      const act = /(olewa|olewe|\bku(mu|m|wa)?oa\b|\banaoa\b|ozwa|ozesh|\bmarry\b|\b(get|gets|getting|be|being) married\b)/.test(n);
      if (young && /\b(msichana|binti|mtoto|mvulana|kijana|girl|boy|child|marriage at)\b/.test(n) && /(halali|kosa|ruhusiwa|valid|legal|crime|offen[cs]e|allowed)/.test(n)) return true;
      return act && (young || /\b(mwanafunzi|mtoto wa (shule|kike)|mtoto (anaweza|kuolewa|aolewe|wangu kuolewa)|schoolgirl|minor|child (can|be|get|to) )/.test(n)); };
    const foreignLease = q => { const n = norm(q);
      return /(\bmgeni\b|\bwageni\b|raia wa kigeni|raia wa nje|\b(asiye|wasio|si|sio) raia|\bforeign(er|ers| national| nationals| citizen| citizens)\b|\bnon ?-?citizens?\b|not a citizen|\bexpats?\b)/.test(n)
        && /(\b(ku|a|wa|ni|na|ana|wana|nina|ange)?(pang(a|e|isha|ishe|ishwa|ishiwa)|mpangisha|mpangishia|wapangisha)\b|\b(rent|rents|renting|lease|leases|leasing)\b)/.test(n)
        && /(\bje\b|naweza|anaweza|wanaweza|ruhusiwa|\bhalali\b|\b(can|may|could|allowed|legal|permitted)\b)/.test(n)
        && !/(wekez|invest|(landlord|mwenye nyumba( wangu)?) (is|ni)\b)/.test(n); };
    const moneyNotHeld = (n, atWork) => {
      const has = r => r.test(n);
      if (has(/\b(tra|vat)\b|\b(owe|owing|unpaid|pay|arrears of) (\w+ )?tax(es)?\b|deni la kodi ya (mapato|serikali)|kodi ya mapato/) && !has(/pango|\brent|\bnyumba\b|mwajiri|employer|\bpaye\b/)) return true;
      if (has(/\bheslb\b|bodi ya mikopo|mkopo wa (chuo|elimu)|mikopo ya elimu ya juu|student loans?|higher education.*loan/)) return true;
      if (has(/\b(bankrupt|bankruptcy|muflisi|mufilisi)\b/) && !has(/kampuni|compan|benki|\bbank\b|mwajiri|employer|guarant|dhamin|saccos?|ushirika|cooperative|amcos/)) return true;
      if (has(/hospital|zahanati|kituo cha afya/) && has(/\b(bill|bili|gharama)\b/) && has(/\w*zuia\w*|\w*zuil\w*|release|discharge|detain|\bmwili\b|\bmaiti\b|\bbody\b|leave|kutoka/)) return true;
      if (has(/\w*laghai\w*|\w*tapeli\w*|defraud|swindl|scam|ponzi|upatu/) && has(/wekez|invest|mtandaoni|online|crypto|bitcoin|forex|upatu|ponzi/)) return true;
      const debt = has(/deni|\w*kop(o|a|esh)\w*|nisipolipa|sijalipa|\blender|\bloan|\bdebt|not paid|owe/);
      return debt && !atWork && has(/\w*nipiga\b|\w*nipige\b|\w*nipig\w*|kunipiga|walinipiga|\bbeat(en)? me\b|\bbeat me\b|assault|kuniua|wataniua|kill me|hurt me/) && !has(/nipigia|kunipigia|simu/);
    };
    const DEBTSIDE = new Set(["debt", "goods", "microfinance", "cooperative", "banking"]);
    const LANDSIDE = new Set(["debt", "goods", "banking"]);
    const BESIDE = new Set(["land", "debt", "child", "family"]);
    // How much each heir gets is set by Islamic, customary or other succession law that we hold no official text of (P-INHERIT-SOURCE):
    // such a question is referred, and no share is ever stated
    const SHARE = /(kiasi gani|kiasi kipi|sehemu gani|sehemu ngapi|\bfungu\b|asilimia|\brobo\b|\bthumni\b|\bpata nusu|napata nusu|anapata ngapi|wanapata ngapi|(napata|tunapata) nini|how much (?!time|longer)|what (share|portion|percentage|fraction)|(share|portion|percentage) (of|does|do|will|is)|how many shares|(one|an?) (half|third|quarter|sixth|eighth)|\b(equal|equally|twice as much|as much as)\b|\w*rithi (sawa|zaidi|mara mbili))/;
    // The bank that orders this question's sections, or null: its subject alone, or probate beside another subject when it is close
    const bankFor = (q, topics) => topics.includes("injury") || topics.includes("safety") ? (BANKS.safety && BANKS.safety(q).best >= SETTINGS.bankOpen ? BANKS.safety : null)
      : topics[0] === "disability" && BANKS.disability && BANKS.disability(q).best >= SETTINGS.bankOpen ? BANKS.disability
      : BANKS.family && topics.length <= 2 && topics.every(x => x === "family" || x === "child") && topics.length ? BANKS.family
      : BANKS.general && topics.length && (topics.every(x => x === "goods" || x === "contract" || x === "platform" || x === "social" || x === "procedure") && !(BANKS.debt && BANKS.debt(q).open && BANKS.debt(q).best >= SETTINGS.bankOpen && BANKS.debt(q).best > BANKS.general(q).best)
        || topics.includes("social") && topics.every(x => x === "labour" || x === "social") && generalBest(q)) ? BANKS.general
      : topics.length === 1 ? BANKS[topics[0]] || null
      : topics.includes("probate") && BANKS.probate && BANKS.probate(q).best >= SETTINGS.bankOpen ? BANKS.probate
      : topics.includes("debt") && !topics.includes("company") && BANKS.debt && BANKS.debt(q).open && BANKS.debt(q).best >= (/(nyumba|ardhi|kiwanja|shamba|house|\bland\b|\bplot)/.test(norm(q)) ? SETTINGS.bankOpen : SETTINGS.faintMin) ? BANKS.debt : null;
    // Choices (founder, 2026-12-29): when the two best sections score within askGap of each other, up to three are offered by an everyday
    // name, and the person picks. The pick comes back as opts.use and is answered like any other section, citation check included
    const LABELS = Object.assign({}, ...Object.values((data.glossary && data.glossary.questions) || {}).map(b => b.labels || {}));
    const choice = k => LABELS[k] ? { section: k, sw: LABELS[k].sw, en: LABELS[k].en } : null;
    function choicesFrom(q, hits) {
      const near = hits.filter(h => CITABLE.has(h.r.text_status));
      if (!near.length || !SETTINGS.askGap) return null;
      // Second round (2026-12-30): also ask when the best match is weak (askLow), or when all the banks together prefer another section
      // and the scores are fairly close (askDiffer). That other section is then one of the choices
      const id = h => h.r.law_id + "|" + h.r.section_ref, gap = near.length > 1 ? 1 - near[1].s / near[0].s : 1, other = (allTop(q)[0] || [])[0];
      const differs = !!other && other !== id(near[0]) && LABELS[other] && byKey.has(other);
      const close = gap < SETTINGS.askGap; if (!close && !(near[0].s < SETTINGS.askLow) && !(differs && gap < SETTINGS.askDiffer)) return null;
      // a situation rule that names the best section has settled it ("dismissed" with "how many days"): no need to ask
      const top = near[0].r.law_id + "|" + near[0].r.section_ref;
      if (situation(q).some(x => x.section === top)) return null;
      const keys = near.map(id); if (!close && differs) { const at = keys.indexOf(other); if (at > 0) keys.splice(at, 1); keys.splice(1, 0, other); }
      const out = keys.slice(0, 3).map(choice);
      return out[0] && out[1] ? out.filter(Boolean) : null;
    }
    // Learned matcher (Run 58): how well each section fits a question, from seven clues weighted by the learning loop (eval/learn, weights in
    // retrieval/matcher.json): its closest practice questions, how close its law is as a whole, the law's own words and heading, and what this
    // engine itself found. It never answers alone: a single answer it doubts becomes a card, and a card keeps the engine's own options and
    // gains its best one. Referrals, safety messages and questions naming a law are left as they are. Built when the first question needs it
    const LEARNED = data.glossary && data.glossary.matcher;
    let fitIndex = null, fitSteps = null;
    // Written as steps, so an app can prepare it in short slices after opening (prepare); a question asked earlier finishes the rest at once
    const fitBuild = function* () {
      const src = data.glossary.questions || {}, ideas = [], stop = new Set("je na ya wa za la cha vya kwa ni i a the to of my me is am are do does can will in on at it for and be if what how yangu wangu langu zangu mimi yake hii hiyo gani nini that this with when".split(" "));
      Object.keys(src).forEach(t => (src[t].words || []).forEach(([n, x]) => ideas.push(["@" + t + ":" + n, new RegExp(x, "u")])));
      // which ideas a stored question or section contains was worked out at build time (eval/learn/precompute.js); without it, it is worked out here
      const feats = (q, pre, known) => {
        const s = String(q).toLowerCase().replace(/[’`]/g, "'"), f = new Set(), ws = s.match(/[\p{L}\p{N}]+/gu) || [];
        if (pre === undefined) ideas.forEach(([n, x]) => { if (x.test(s)) f.add(n); }); else if (pre) pre.split(" ").forEach(i => f.add(ideas[parseInt(i, 36)][0]));
        if (known) {
          const has = t => { if (known.get(t) >= 2) f.add(t); }, seen = new Set();
          ws.forEach((w, i) => { if (!seen.has(w)) { seen.add(w); if (!stop.has(w)) { has("w" + w); const p = "^" + w + "$"; if (w.length > 3) for (let j = 0; j + 4 <= p.length; j++) has("g" + p.slice(j, j + 4)); } } if (i) has("b" + ws[i - 1] + "_" + w); }); return f;
        }
        ws.forEach((w, i) => { if (!stop.has(w)) { f.add("w" + w); const p = "^" + w + "$"; if (w.length > 3) for (let j = 0; j + 4 <= p.length; j++) f.add("g" + p.slice(j, j + 4)); } if (i) f.add("b" + ws[i - 1] + "_" + w); }); return f;
      };
      const rows = [], df = new Map(); Object.keys(src).forEach(t => Object.keys(src[t].sections).forEach(k => { if (byKey.has(k)) src[t].sections[k].forEach(q => rows.push({ k, q })); }));
      const P = LEARNED.pre, keys = [...new Set(rows.map(x => x.k))], pq = P ? P.q.split(",") : [], pt = P ? P.t.split(",") : [], ph = P && P.h ? P.h.split(",") : [], use = P && P.ideas === ideas.length && pq.length === rows.length && pt.length === keys.length && ph.length === keys.length;
      for (let i = 0; i < rows.length; i++) { rows[i].f = feats(rows[i].q, use ? pq[i] : undefined); if (i % 50 === 49) yield; }
      rows.forEach(x => x.f.forEach(t => df.set(t, (df.get(t) || 0) + 1)));
      const MIX = LEARNED.mix || 0.6, KIND = LEARNED.kinds || { "@": 2, w: 1, g: 0.35, b: 0.7 }, vec = f => { const v = []; let n = 0; f.forEach(t => { const d = df.get(t); if (d >= 2) { const x = Math.log((rows.length + 1) / (d + 0.5)) * KIND[t[0]]; v.push([t, x]); n += x * x; } }); n = Math.sqrt(n) || 1; v.forEach(p => { p[1] /= n; }); return v; };
      const index = function* (n, get) { const m = new Map(); for (let i = 0; i < n; i++) { vec(get(i)).forEach(([t, x]) => { if (!m.has(t)) m.set(t, []); m.get(t).push(i, x); }); if (i % 25 === 24) yield; } return m; };
      const at = new Map(keys.map((k, i) => [k, i])), rec = keys.map(k => byKey.get(k));
      const near = (m, v, n) => { const s = new Float64Array(n); v.forEach(([t, x]) => { const p = m.get(t); if (p) for (let i = 0; i < p.length; i += 2) s[p[i]] += x * p[i + 1]; }); return s; };
      const Q = yield* index(rows.length, i => rows[i].f), H = yield* index(rec.length, i => feats(rec[i].heading || "", use ? ph[i] : undefined, df)), T = yield* index(rec.length, i => feats((rec[i].heading || "") + " " + rec[i].text, use ? pt[i] : undefined, df)), W = LEARNED.weights;
      return { at, fit: (q, found, card) => {
        const v = vec(feats(q)), sim = near(Q, v, rows.length), hs = near(H, v, keys.length), ts = near(T, v, keys.length), top = keys.map(() => [0, 0, 0]), law = new Map();
        rows.forEach((x, i) => { const a = top[at.get(x.k)], s = sim[i]; if (s > a[0]) { a[2] = a[1]; a[1] = a[0]; a[0] = s; } else if (s > a[1]) { a[2] = a[1]; a[1] = s; } else if (s > a[2]) a[2] = s; });
        const cl = top.map(a => MIX * a[0] + (1 - MIX) * (a[0] + a[1] + a[2]) / 3); keys.forEach((k, i) => { const l = rec[i].law_id; if (!(law.get(l) >= cl[i])) law.set(l, cl[i]); });
        const z = keys.map((k, i) => W.closest * cl[i] + W.law * law.get(rec[i].law_id) + W.text * ts[i] + W.heading * hs[i] + (found[0] === k ? W.first : 0) + (found.includes(k) ? W.four : 0) + (card.includes(k) ? W.choice : 0));
        const mx = Math.max(...z), e = z.map(x => Math.exp(x - mx)), sum = e.reduce((a, b) => a + b, 0);
        return keys.map((k, i) => [k, e[i] / sum]).sort((a, b) => b[1] - a[1]).slice(0, 5);
      } };
    };
    // Works for about ms milliseconds; true once ready
    function prepare(ms) {
      if (fitIndex || !SETTINGS.matcher || !LEARNED) return true;
      const end = Date.now() + ms; if (!fitSteps) fitSteps = fitBuild();
      for (;;) { const s = fitSteps.next(); if (s.done) { fitIndex = s.value; fitSteps = null; return true; } if (Date.now() >= end) return false; }
    }
    function learnedCard(q, t) {
      prepare(Infinity);
      const found = t.retrieved.slice(0, 4).map(x => x[0] + "|" + x[1]), first = found[0], old = t.choices || null;
      const fit = fitIndex.fit(q, found, old ? old.map(c => c.section) : []), p = (fit.find(x => x[0] === first) || [0, 0])[1];
      t.fit = fit.map(([k, x]) => [k, +x.toFixed(3)]);
      if (!old && (p >= LEARNED.keep || !fitIndex.at.has(first))) return;
      if (old && p >= LEARNED.sure) { delete t.choices; return; }
      const out = [...new Set((old ? old.map(c => c.section) : [first]).concat(fit.map(x => x[0])))].map(choice).filter(Boolean).slice(0, 4);
      if (out.length > 1 && (old || out[0].section === first)) t.choices = out;
    }
    function situation(q) {
      const s = norm(q), topics = subjects(q);
      // (Run 47: "need" lists groups that must each be met too, so "dismissed" with "how many days" is one situation and "dismissed" alone is not)
      return SITUATIONS.filter(x => topics.length === 1 && topics[0] === x.topic && x.any.some(w => s.includes(w)) && (x.need || []).every(g => g.some(w => s.includes(w))) && !x.not.some(w => s.includes(w)))
        .map(x => { const over = (x.ended || []).some(w => s.includes(w)); return { sw: x.name + (over ? " (job ended)" : ""), en: over ? x.en_ended : x.en, section: x.section || null }; });
    }
    function expand(q) {
      const s = norm(q), hits = [];
      // an exact phrase first; otherwise the same words in another form ("wamenifukuza" for "kufukuzwa")
      // (Run 45: "kuchakatwa", to be processed, is not a form of "kata", to cut or deduct)
      const words = (s.match(/[\p{L}']+/gu) || []).filter(w => !/chakat/.test(w));
      GLOSSARY.forEach(g => { const m = g.sw.find(w => s.includes(w)) || (SETTINGS.swForms ? g.sw.find(w => swPhraseIn(w, words)) : null);
        if (m) hits.push({ sw: m, en: g.en }); });
      SYNONYMS.forEach(g => { const m = g.en_user.find(w => s.includes(w)); if (m) hits.push({ sw: m, en: g.en }); });
      // The longest phrase wins (issue #64): "muda wa" (a time limit) is dropped where it only occurs inside "muda wa ziada"
      // (overtime) matched by another entry, so an overtime question is not sent to the CMA time limits
      const inside = (w, long) => { let i = s.indexOf(w); if (i < 0) return false;
        for (; i >= 0; i = s.indexOf(w, i + 1)) { let j = s.indexOf(long), cover = false;
          for (; j >= 0; j = s.indexOf(long, j + 1)) if (j <= i && i + w.length <= j + long.length) { cover = true; break; }
          if (!cover) return false; }
        return true; };
      return hits.filter(h => !hits.some(o => o !== h && o.sw.length > h.sw.length && o.sw.includes(h.sw) && inside(h.sw, o.sw))).concat(situation(q));
    }

    // ---- Index: TF-IDF over heading (weighted x3), text and aliases. Kiswahili reaches the English text only through
    // query expansion; indexing glossary phrases into headings as well (runs 1-2) counted the same word twice and
    // favoured any section whose heading held a glossary term (run 3, docs/decisions.md)
    function docTerms(r) {
      // An amending section's own heading ("Amendment of section 37") says nothing about its subject: use the amended section's
      let h = r.heading || "";
      // (a new inserted section only sits after its neighbour, so it borrows nothing)
      if (r.amends) { const tgt = byKey.get(r.amends.law_id + "|" + r.amends.section_ref); h = r.amends.kind === "amend" && tgt ? tgt.heading || "" : ""; }
      return grams(tokens([h, h, h, r.text, r.aliases_sw || ""].join(" ")));
    }
    // One index per subject (labour, land, probate) and one over everything. A question about one subject is ranked only
    // against that subject's laws, with word weights from those laws alone, so loading land and probate law (Sprint 2) does
    // not change how a labour question ranks (run 5: weights over the whole corpus cost L-004, L-005 and L-009)
    const docs = CORPUS.map(docTerms);
    function makeIndex(ids) {
      const df = new Map();
      ids.forEach(i => new Set(docs[i]).forEach(t => df.set(t, (df.get(t) || 0) + 1)));
      const N = ids.length || 1, idf = t => Math.log((1 + N) / (1 + (df.get(t) || 0))) + 1;
      function vec(toks) {
        const tf = new Map(); toks.forEach(t => tf.set(t, (tf.get(t) || 0) + 1));
        const v = new Map(); let n2 = 0;
        tf.forEach((c, t) => { if (!df.has(t)) return; const w = (1 + Math.log(c)) * idf(t); v.set(t, w); n2 += w * w; });
        const n = Math.sqrt(n2) || 1; v.forEach((w, t) => v.set(t, w / n)); return v;
      }
      return { ids, vec, vecs: new Map(ids.map(i => [i, vec(docs[i])])) };
    }
    const indexes = new Map();
    function indexFor(topics) {
      const key = topics.slice().sort().join("+");
      if (!indexes.has(key)) indexes.set(key, makeIndex(CORPUS.map((r, i) => i).filter(i => !topics.length || CORPUS[i].topics.some(t => topics.includes(t)))));
      return indexes.get(key);
    }
    const vec = toks => indexFor([]).vec(toks);
    const cosine = (a, b) => { let s = 0; a.forEach((w, t) => { if (b.has(t)) s += w * b.get(t); }); return s; };

    // ---- Understand: named authorities and section numbers
    function extractAuthorities(q) {
      const out = [];
      const push = (m, kind, extra) => out.push(Object.assign({ raw: m[0].trim(), kind, start: m.index, end: m.index + m[0].length }, extra));
      for (const m of q.matchAll(/\b(?:G\.?\s?N\.?|GN)\s*(?:No\.?\s*)?(\d{1,4})\s*(?:\/|of|ya)\s*(\d{4})/gi)) push(m, "gn", { num: m[1], year: m[2] });
      for (const m of q.matchAll(/\bAct\s*(?:No\.?\s*)?(\d{1,3})\s*(?:of|\/)\s*(\d{4})/gi)) push(m, "act", { num: m[1], year: m[2] });
      for (const m of q.matchAll(/\bSheria\s+Na\.?\s*(\d{1,3})\s+ya\s+(\d{4})/gi)) push(m, "act", { num: m[1], year: m[2] });
      for (const m of q.matchAll(/\b(?:Cap\.?|Chapter|Sura)\s*(?:ya\s+|No\.?\s*)?(\d{1,4})\b/gi)) push(m, "cap", { num: m[1] });
      const taken = (a, b) => out.some(o => a < o.end && b > o.start);
      for (const m of q.matchAll(/\b(?:Sheria|Kanuni) (?:ya|za) (?:(?:[A-Z][\w'’()-]*|ya|na|za|wa|la)\s?)+(?:\d{4})?/g))
        if (!taken(m.index, m.index + m[0].length)) push(m, "title");
      for (const m of q.matchAll(/\b(?:[A-Z][a-z'’]+\s(?:(?:and|of|the|for)\s)?){1,7}(?:Act|Rules|Regulations)(?:,?\s\d{4})?/g)) {
        const t = norm(m[0]).replace(/^(the|what|does|do|under|is|in|how|which|can)\s+/g, "");
        if (/^(act|rules|regulations)$/.test(t) || taken(m.index, m.index + m[0].length)) continue;
        push(m, "title");
      }
      // Known titles typed in lower case ("sheria ya ajira"), longest first, outside any span already found
      const s = q.toLowerCase().replace(/’/g, "'");
      const titles = []; REGISTRY.forEach(r => r.titles.forEach(t => titles.push([t, r.law_id])));
      titles.sort((a, b) => b[0].length - a[0].length).forEach(([t, id]) => {
        if (t.length < 10) return; let i = s.indexOf(t);
        while (i >= 0) { if (!taken(i, i + t.length)) { out.push({ raw: q.slice(i, i + t.length), kind: "title", start: i, end: i + t.length, preId: id }); break; } i = s.indexOf(t, i + 1); }
      });
      return out.sort((a, b) => a.start - b.start);
    }
    function resolve(a) {
      let hit = null;
      if (a.preId) hit = regById.get(a.preId);
      else if (a.kind === "gn") hit = REGISTRY.find(r => r.gn && r.gn[0] === a.num && r.gn[1] === a.year);
      else if (a.kind === "act") hit = regById.get(`tz-act-${a.year}-${a.num}`);
      else if (a.kind === "cap") hit = REGISTRY.find(r => r.cap === a.num);
      else {
        const t = norm(a.raw).replace(/^the\s+/, "").replace(/,?\s*(ya\s)?\d{4}$/, "").trim();
        hit = REGISTRY.find(r => r.titles.some(x => t === norm(x) || (t.length > 12 && norm(x).includes(t))));
      }
      return Object.assign({}, a, { resolved: hit ? hit.law_id : null, loaded: hit ? !!hit.loaded : false });
    }
    function extractSectionRefs(q) {
      const out = [];
      for (const m of q.matchAll(/\b(?:kifungu|kanuni|aya)\s+(?:cha\s+|ya\s+|namba\s+|na\.?\s*)?(\d{1,3}[A-Z]?)\s*(\(\d+\))?/gi)) out.push({ raw: m[0].trim(), num: m[1].toUpperCase(), sub: m[2] || "" });
      for (const m of q.matchAll(/\b(?:section|sec\.|s\.|rule|r\.|regulation|reg\.)\s*(\d{1,3}[A-Z]?)\s*(\(\d+\))?/gi)) out.push({ raw: m[0].trim(), num: m[1].toUpperCase(), sub: m[2] || "" });
      return out;
    }

    // ---- Retrieve
    // Priors (run 2, docs/decisions.md): users ask about rights, so the principal Acts rank above the arbitrators'
    // guidelines and code of conduct (GN 67, GN 66); definition sections and the child-employment rules of GN 47
    // rank lower unless the question is about children.
    const DEFINITION = /^(interpretation|application|short title|citation|construction)\b/i;
    const CHILD_TERMS = ["mtoto", "watoto", "child", "children", "minor", "miaka"];
    function prior(r, child) {
      let w = /^tz-(cap|act)-/.test(r.law_id) ? 1.2 : /^tz-gn-2007-6[67]$/.test(r.law_id) ? 0.8 : 1;
      if (DEFINITION.test(r.heading || "")) w *= 0.6;
      if (!child && /child/i.test(r.part || "")) w *= 0.5;
      return w;
    }
    const headTok = new Map(CORPUS.map(r => [r, [...new Set(tokens(r.heading || ""))]]));
    // Laws reachable only when the question uses their own subject words (Run 20). The Personal Data Protection Act is the one law
    // held in Kiswahili, so ordinary Kiswahili words ("deni", "mkopo", "ankara") matched its text and it answered debt questions.
    // A question that names the law reaches it as before. Setting lawGate (on).
    const LAW_TERMS = {
      "tz-cap-44": ["taarifa", "data", "faragha", "siri", "personal information", "privacy", "private information", "information about me",
        "ulinzi wa taarifa", "uchakataji", "kuchakata", "processing"]
    };
    const lawOpen = (id, q) => { const w = LAW_TERMS[id]; if (!w || !SETTINGS.lawGate) return true; const s = norm(q), words = s.match(/[\p{L}\p{N}]+/gu) || [];
      return w.some(x => x.includes(" ") ? s.includes(x) : words.some(y => y.startsWith(x))); };
    // Cosine scoring favours short sections: a 140-character "Proof of unfair termination proceedings" outranked the 1,600-character
    // "Unfair termination" (L-007). Sections shorter than shortLen characters are scaled down by (length / shortLen) ^ shortPow. Off: in Run 12 it won L-007 but swapped two held-out passes for two others (docs/decisions.md)
    function shortness(r) { const n = (r.text || "").length, L = SETTINGS.shortLen; return L && n < L ? Math.pow(n / L, SETTINGS.shortPow) : 1; }
    function coverage(r, qset) { const h = headTok.get(r) || []; return h.length ? h.filter(t => qset.has(t)).length / h.length : 0; }
    function retrieve(q, expansions, restrictTo, k, dense, heads) {
      // Expansion terms are added once each, with word pairs only inside a term ("time limit"), never across two terms
      // (run 3: "conditions requirements procedure" made the pair "require procedur", which decided L-028)
      // With the topic gate on, a question that names a subject is searched in that subject's own index (see makeIndex)
      // A law named in the question decides the subject; otherwise the subject words in the question do (Sprint 3: a question
      // naming the Personal Data Protection Act and mentioning employees was searched in labour law only, and found nothing)
      const named = restrictTo ? [...new Set(CORPUS.filter(r => restrictTo.has(r.law_id)).flatMap(r => r.topics))] : [];
      const topics = named.length ? named : subjects(q), gated = SETTINGS.topicGate && topics.length > 0, idx = indexFor(gated ? topics : []);
      const qv = idx.vec([...grams(tokens(q)), ...[...new Set(expansions.flatMap(e => e.en))].flatMap(t => grams(tokens(t)))]);
      qv.index = idx;   // the subsection chosen for the quote is scored with the same word weights
      let pool = idx.ids.map(i => ({ r: CORPUS[i], i }));
      if (restrictTo) pool = pool.filter(({ r }) => restrictTo.has(r.law_id) || (r.amends && restrictTo.has(r.amends.law_id)));
      else pool = pool.filter(({ r }) => lawOpen(r.law_id, q));
      // The minimum score applies to the raw match; ranking also uses the section's prior and how much of its heading the question covers
      // Run 47: a situation may name the section that governs it; that section is lifted, but only if the search found it on its own words
      const governs = new Set(expansions.map(e => e.section).filter(Boolean));
      const qset = new Set(qv.keys()), child = CHILD_TERMS.some(w => norm(q).includes(w));
      let hits = pool.map(({ r, i }) => { const raw = cosine(qv, idx.vecs.get(i)); return { r, raw, s: raw * prior(r, child) * (1 + 0.3 * coverage(r, qset)) * shortness(r) * (governs.has(r.law_id + "|" + r.section_ref) ? SETTINGS.governW : 1) }; })
        .filter(h => h.raw >= SETTINGS.minScore);
      // No subject recognised and no strong word match (second round, 2026-12-30): the best match was right one time in six, so it is not
      // answered. If the banks together know the question, their closest sections are offered as choices; otherwise it is referred
      if (!restrictTo && !topics.length && SETTINGS.guessMin && (Math.max(0, ...hits.map(h => h.s)) < SETTINGS.guessMin || NOT_HELD_ALONE.test(norm(q)))) {
        const near = allTop(q).filter(([key, s]) => byKey.has(key) && CITABLE.has(byKey.get(key).text_status) && LABELS[key]).slice(0, 3), sure = near.length > 1 && near[0][1] >= SETTINGS.allMin && !NOT_HELD_ALONE.test(norm(q));
        return { hits: sure ? near.map(([key, s]) => ({ r: byKey.get(key), s, via: null })) : [], topics, dropped: [], qv, choices: sure ? near.map(([key]) => choice(key)) : null };
      }
      // Blend (Run 22): the word score as a share of the best word score, less denseW for every 0.01 that the section's meaning score
      // falls below the question's best meaning score (a section without one counts as 0.1 below). Meaning scores are bunched
      // (0.80-0.83), so they are used in their own units, not stretched to 0-1: stretched, a 0.016 gap overturned L-021.
      // The word search still decides which sections are candidates and the minimum score
      if (dense && SETTINGS.denseW > 0 && hits.length) {
        const dmax = Math.max(...Object.values(dense)), top = Math.max(...hits.map(h => h.s));
        hits.forEach(h => { const d = dense[h.r.law_id + "|" + h.r.section_ref]; h.s = h.s / top - SETTINGS.denseW * 100 * (dmax - (d == null ? dmax - 0.1 : d)); });
      }
      // Question bank (Run 48): for a labour question, the closeness of the bank's questions plus bankWords of the search above. A section the
      // word search missed may come in when the bank is at least bankMin close
      const bank = restrictTo ? null : bankFor(q, topics), banked = !!bank, inBank = new Set();
      if (banked) {
        const b = bank(q).out, top = Math.max(1e-9, ...hits.map(h => h.s)), seenKey = new Set(), key = r => r.law_id + "|" + r.section_ref;
        hits.forEach(h => { seenKey.add(key(h.r)); h.s = SETTINGS.bankWords * h.s / top + SETTINGS.bankW * (b.get(key(h.r)) || 0); });
        b.forEach((s, k) => inBank.add(k)); b.forEach((s, k) => { if (s >= SETTINGS.bankMin && !seenKey.has(k)) hits.push({ r: byKey.get(k), raw: 0, s: SETTINGS.bankW * s }); });
      }
      hits = hits.sort((a, b) => b.s - a.s);
      // Heading re-order (Run 24): among the top k candidates only, less headW for every 0.01 that a section's heading is further in meaning
      // from the question than the closest heading among them. Picks "Deductions…" over "Notice of termination" for a deductions question
      // when the scores are close; it cannot bring in a section the search did not find
      if (heads && SETTINGS.headW > 0 && hits.length) {
        const n = k || SETTINGS.k, top = hits.slice(0, n), key = h => h.r.law_id + "|" + h.r.section_ref;
        const hmax = Math.max(...top.map(h => heads[key(h)] == null ? -1 : heads[key(h)]));
        top.forEach(h => { const v = heads[key(h)]; h.s -= SETTINGS.headW * 100 * (hmax - (v == null ? hmax - 0.1 : v)); });
        hits = top.sort((a, b) => b.s - a.s).concat(hits.slice(n));
      }
      hits = hits.slice(0, k || SETTINGS.k);
      // An Act 4/2025 section that amends an existing section is shown through that section (with the amendment warning)
      const seen = new Set(), merged = [];
      hits.forEach(h => {
        let r = h.r;
        if (r.amends && r.amends.kind === "amend") { const tgt = byKey.get(r.amends.law_id + "|" + r.amends.section_ref); if (tgt) r = tgt; }
        const key = r.law_id + "|" + r.section_ref; if (seen.has(key)) return; seen.add(key); merged.push({ r, s: h.s, via: r === h.r ? null : h.r });
      });
      hits = merged;
      let dropped = [];
      if (gated) {
        const fits = h => h.r.topics.some(t => topics.includes(t)) || inBank.has(h.r.law_id + "|" + h.r.section_ref);
        dropped = hits.filter(h => !fits(h)); hits = hits.filter(fits);
      }
      return { hits, topics, dropped, qv, choices: banked ? choicesFrom(q, hits) : null };
    }

    // ---- Answer: quote the best subsection of the top section; numbers only ever come from the quoted text
    function subsections(text) {
      const lines = String(text).split("\n"), groups = [];
      lines.forEach((ln, i) => { if (i === 0 || /^\(\d+[A-Z]?\)/.test(ln)) groups.push([ln]); else groups[groups.length - 1].push(ln); });
      return groups.map((g, i) => {
        const t = g.join("\n");
        const m = i === 0 ? t.match(/^\S+?\s*[.,]?\s*[-–—]?\s*[({]?(\d+)\)/) : t.match(/^\((\d+[A-Z]?)\)/);
        return { label: m ? m[1] : "", text: t };
      });
    }
    // The part to quote where plain examples exist (retrieval/parts.txt): the part whose examples and text are closest to the question, by
    // words and by groups of like words in both languages (part_groups.json). It chooses among the official subsections; it writes nothing
    const PARTS = (data.glossary && data.glossary.parts) || {}, PART_RX = Object.entries((data.glossary && data.glossary.part_groups) || {}).map(([k, v]) => ["c:" + k, new RegExp("(" + v + ")")]);
    const PART_STOP = new Set("the a an is of to my me i for in on do does can at and it be was with ya wa la kwa na ni je cha vya za au".split(" "));
    const partSigns = q => { const f = new Set(), n = q.toLowerCase().replace(/[^\p{L}\p{N}' ]/gu, " ").replace(/\s+/g, " ").trim(); n.split(" ").filter(w => w && !PART_STOP.has(w)).forEach(w => { f.add("w" + w); const p = "^" + w + "$"; if (w.length > 3) for (let j = 0; j + 4 <= p.length; j++) f.add(p.slice(j, j + 4)); });
      PART_RX.forEach(([k, r]) => { if (r.test(n)) f.add(k); }); return f; };
    function partOf(q, r) {
      const P = r && PARTS[r.law_id + "|" + r.section_ref]; if (!P || !q) return null;
      if (!P.ix) { const df = new Map(), subs = subsections(r.text), text = {}, rows = P.flatMap(([p, ex]) => ex.map(e => ({ p: p.replace("*", ""), f: partSigns(e) }))); rows.forEach(x => { x.f.forEach(t => df.set(t, (df.get(t) || 0) + 1)); if (!text[x.p]) text[x.p] = partSigns((subs.find(s => s.label === x.p) || { text: "" }).text.slice(0, 700)); });
        Object.defineProperty(P, "ix", { value: { rows, text, w: t => Math.log(1 + rows.length / (df.get(t) || 0.5)) * (t.startsWith("c:") ? 6 : 1) } }); }
      const { rows, text, w } = P.ix, f = partSigns(q), size = g => Math.sqrt([...g].reduce((s, t) => s + w(t) ** 2, 0)) || 1, n = size(f), near = g => { let z = 0; g.forEach(t => { if (f.has(t)) z += w(t) ** 2; }); return z / (n * size(g)); }, by = {};
      rows.forEach(x => (by[x.p] = by[x.p] || []).push(near(x.f)));
      let best = P.find(([p]) => p[0] === "*")[0].slice(1), top = 0;
      for (const p in by) { const v = by[p].sort((x, y) => y - x), z = v[0] + 0.3 * (v[1] || 0) + near(text[p]); if (z > top + 1e-9) { top = z; best = p; } }
      return best;
    }
    function bestSub(r, qv, q) {
      const subs = subsections(r.text);
      if (subs.length < 2) return Object.assign(subs[0] || { label: "", text: r.text }, { only: true });
      const p = SETTINGS.parts && partOf(q, r), chosen = p && subs.find(s => s.label === p); if (chosen) return chosen;
      let best = subs[0], bs = -1;
      const v = (qv.index || indexFor([])).vec;
      subs.forEach(sb => { const s = cosine(qv, v(grams(tokens(sb.text)))); if (s > bs + 1e-9) { bs = s; best = sb; } });
      return best;
    }
    const clip = (t, n) => t.length > n ? t.slice(0, n).replace(/\s+\S*$/, "") + " […]" : t;
    // Civil Procedure Rules (Cap. 33, First Schedule) are filed as "O.XXI-r.37": shown as "First Schedule, Order XXI, rule 37"
    const ORDER_REF = /^O\.([IVXL]+)-r\.(\w+)$/, PART_REF = /^Sch-P([IVX]+)-(\w+)$/;
    function unit(r, lang) {
      const o = ORDER_REF.exec(String(r.section_ref));
      if (o) return lang === "sw" ? `Jedwali la Kwanza, Amri ya ${o[1]}, kanuni ya` : `First Schedule, Order ${o[1]}, rule`;
      const part = PART_REF.exec(String(r.section_ref)); // Cap. 89's Schedule of time limits (issue #75): "Sch-PI-22"
      if (part) return lang === "sw" ? `Jedwali, Sehemu ya ${part[1]}, kipengele cha` : `Schedule, Part ${part[1]}, item`;
      const sched = String(r.section_ref).startsWith("Sch-");
      if (sched) return lang === "sw" ? "Jedwali, aya" : "Schedule, paragraph";
      if (/^tz-(cap|act)-/.test(r.law_id)) return lang === "sw" ? "kifungu" : "section";
      if (/Regulations/.test(r.title_en || "")) return lang === "sw" ? "kanuni" : "regulation";
      return lang === "sw" ? "kanuni" : "rule";
    }
    const lawName = (r, lang) => { const g = regById.get(r.law_id); return lang === "sw" && g && g.title_sw ? g.title_sw : (r.title_en || r.law_id); };
    const cite = r => `[${r.law_id} §${r.section_ref}]`;
    // Issue #59: a labour officer, a trade union and the CMA are named only for labour matters: the quoted section is labour law or,
    // when nothing is quoted, the question is about work. Everyone else is sent to an advocate or a paralegal
    const isLabour = r => (r.topics || []).includes("labour");
    const referTo = (q, lang) => /^self_harm/.test(referKey(q)) ? "" : subjects(q).includes("labour") ? MSG[lang].nextReferLabour : MSG[lang].nextRefer;

    const MSG = {
      sw: {
        refer: "Siwezi kujibu hili kwa uhakika kutoka kwenye sheria nilizonazo.",
        police: "Kama wewe au mtu mwingine yuko hatarini sasa, nenda kwanza mahali salama ukiweza. Toa taarifa polisi haraka: nenda kituo cha polisi kilicho karibu au wapigie simu. Kama kuna aliyeumia au aliyefanyiwa ukatili wa kingono, aende hospitali haraka, hata kama hakuna jeraha linaloonekana. Hili ni jambo la polisi, na siwezi kulijibu kutoka kwenye sheria nilizonazo.",
        self_harm: "Pole sana kwa unayopitia, na asante kwa kusema. Tafadhali usikae peke yako sasa. Kama umejidhuru, au unahisi unaweza kujidhuru sasa hivi, nenda hospitali iliyo karibu mara moja, hata kama huoni dalili yoyote, au omba mtu akupeleke. Mpigie au mwendee mtu unayemwamini, mwambie unavyojisikia, na umwombe akae nawe. Kaa mbali na kitu chochote unachoweza kujidhuru nacho, au mwombe mtu akiondoe. Hata kama unahisi unaweza kusubiri, nenda hospitali au kituo cha afya leo na uwaambie unavyojisikia. Mimi ni programu ya maswali ya sheria tu, lakini wapo watu wanaoweza kukusaidia. Si lazima upitie haya peke yako.",
        self_harm_other: "Pole, na asante kwa kumjali. Kama amejidhuru, au anaweza kujidhuru sasa hivi, mpeleke hospitali iliyo karibu mara moja, hata kama haonyeshi dalili yoyote. Usimwache peke yake sasa. Kama uko mbali naye, endelea kuzungumza naye kwa simu, na umwombe mtu aliye karibu naye aende kwake. Msikilize kwa utulivu, bila kumlaumu. Ondoa karibu naye kitu chochote anachoweza kujidhuru nacho, kama unaweza kufanya hivyo kwa usalama. Hata kama anaonekana ametulia, mpeleke hospitali au kituo cha afya leo. Omba mtu mwingine mnayemwamini akusaidie. Mimi ni programu ya maswali ya sheria tu, lakini wapo watu wanaoweza kumsaidia.",
        care: "Kama maisha yamekuwa mazito mno, au unafikiria kujidhuru, tafadhali usikae peke yako. Mwambie mtu unayemwamini sasa. Kama unahisi unaweza kujidhuru sasa hivi, nenda hospitali iliyo karibu mara moja. Kuhusu swali lako, endelea kusoma hapa chini.",
        care_other: "Kama una wasiwasi kwamba mtu huyu anaweza kujidhuru, usimwache peke yake. Mpigie au mwendee sasa, na umuulize anavyojisikia. Kama anaweza kujidhuru sasa hivi, msaidie kufika hospitali iliyo karibu mara moja. Kuhusu swali lako, endelea kusoma hapa chini.",
        theft: "Toa taarifa polisi haraka: nenda kituo cha polisi kilicho karibu au wapigie simu. Hili ni jambo la polisi, na siwezi kulijibu kutoka kwenye sheria nilizonazo.",
        marriage_age: "Siwezi kusema kwa uhakika umri unaoruhusiwa wa kuoa au kuolewa. Maandishi ya Sheria ya Ndoa niliyonayo huenda hayaonyeshi uamuzi wa mahakama kuhusu umri huu. Usiyategemee kumuoa au kumwozesha mtu aliye chini ya miaka 18. Kwa Sheria ya Mtoto, mtu aliye chini ya miaka 18 ni mtoto. Muulize wakili au msaidizi wa kisheria. Kama mtoto analazimishwa kuoa au kuolewa, toa taarifa haraka kwa afisa ustawi wa jamii wa halmashauri au polisi.",
        foreign_lease: "Siwezi kusema kwa uhakika kama mtu asiye raia anaweza kupanga nyumba ya kuishi. Sheria nilizonazo zinaweka masharti kuhusu ardhi kwa wasio raia, na haziko wazi kama masharti hayo yanahusu upangaji wa kawaida. Muulize wakili kabla ya kusaini mkataba.",
        shares: "Sheria nilizonazo hazisemi kila mrithi anapata kiasi gani. Hilo linategemea kama kuna wosia, na sheria inayotumika kwa mirathi hiyo, kwa mfano ya kimila au ya Kiislamu.",
        nextRefer: "Hatua inayofuata: ongea na wakili au msaidizi wa kisheria (paralegal).",
        nextReferLabour: "Hatua inayofuata: ongea na wakili au msaidizi wa kisheria (paralegal), au afisa kazi wa eneo lako.",
        unknown: a => `Sijapata ${a} katika orodha ya sheria za Tanzania iliyothibitishwa. Sitakisia.`,
        noSection: (s, law) => `Sijapata ${s} katika ${law}. Sitakisia namba ya kifungu.`,
        notLoaded: a => `Sheria hiyo (${a}) inajulikana, lakini maandishi yake rasmi bado hayajaingizwa hapa.`,
        lead: (law, u, ref) => `Kwa mujibu wa ${law}, ${u} ${ref}, maandishi rasmi yanasema:`,
        full: "Onyesha kifungu chote", next: "Hatua inayofuata:",
        nextGeneral: "kama hili linahusu hali yako, ongea na wakili au msaidizi wa kisheria (paralegal) kabla ya kuchukua hatua.",
        nextLabour: "kama hili linahusu hali yako, ongea na afisa kazi, chama chako cha wafanyakazi au wakili kabla ya kuchukua hatua.",
        nextCMA: "kama unaona kuachishwa kazi si halali, wasilisha mgogoro Tume ya Usuluhishi na Uamuzi (CMA) ndani ya muda ambao kanuni inaweka:",
        amend: law => `Onyo: kifungu hiki kimerekebishwa na ${law}.`,
        insert: law => `Hiki ni kifungu kipya kilichoongezwa na ${law}; bado hakimo kwenye toleo la R.E.`,
        mapping: "Ulinganisho wa namba za zamani na mpya unasubiri uthibitisho wa wakili.",
        ocr: "Maandishi ya OCR, yanasubiri ukaguzi wa mhariri wa sheria",
        explainer: "Maelezo rahisi (rasimu, inasubiri idhini ya wakili):"
      },
      en: {
        refer: "I can't answer this reliably from the laws I hold.",
        police: "If you or someone else is in danger now, go to a safe place first if you can. Report it to the police quickly: go to the nearest police station or phone them. If anyone is hurt or has been sexually assaulted, they should go to a hospital quickly, even if no injury can be seen. This is a matter for the police, and I cannot answer it from the laws I hold.",
        self_harm: "I am very sorry for what you are going through, and thank you for saying it. Please do not stay alone right now. If you have hurt yourself, or feel you might do so now, go to the nearest hospital straight away, even if you notice no symptoms, or ask someone to take you. Call or go to someone you trust, tell them how you feel, and ask them to stay with you. Keep away from anything you could use to hurt yourself, or ask someone to take it away. Even if you feel you can wait, go to a hospital or health centre today and tell them how you feel. I am only a program for legal questions, but there are people who can help you. You do not have to go through this alone.",
        self_harm_other: "I am sorry, and thank you for looking out for them. If they have hurt themselves, or might do so now, take them to the nearest hospital straight away, even if they show no symptoms. Do not leave them alone right now. If you are far away, keep talking to them by phone, and ask someone near them to go to them. Listen calmly, without blaming them. Move anything they could use to hurt themselves away from them, if you can do so safely. Even if they seem calm, take them to a hospital or health centre today. Ask another person you both trust to help you. I am only a program for legal questions, but there are people who can help them.",
        care: "If life feels too heavy, or you are thinking of hurting yourself, please do not stay alone. Tell someone you trust now. If you feel you might hurt yourself now, go to the nearest hospital straight away. For your question, please read on below.",
        care_other: "If you are worried that this person may hurt themselves, do not leave them alone. Call or go to them now, and ask how they feel. If they might hurt themselves now, help them get to the nearest hospital straight away. For your question, please read on below.",
        theft: "Report it to the police quickly: go to the nearest police station or phone them. This is a matter for the police, and I cannot answer it from the laws I hold.",
        marriage_age: "I cannot say for certain how old a person must be to marry. The text of the Law of Marriage Act I hold may not show court decisions on this age. Do not rely on it to marry, or marry off, anyone under 18. Under the Law of the Child Act, a person below 18 is a child. Ask an advocate or a paralegal. If a child is being forced to marry, report it quickly to the council's social welfare officer or the police.",
        foreign_lease: "I cannot say for certain whether a non-citizen can rent a home. The laws I hold set conditions on land for non-citizens, and it is not clear whether those conditions cover ordinary renting. Ask an advocate before signing a lease.",
        shares: "The laws I hold do not say how much each heir gets. That depends on whether there is a will, and on the law that applies to the estate, for example customary or Islamic law.",
        nextRefer: "Next step: speak to an advocate or a paralegal.",
        nextReferLabour: "Next step: speak to an advocate, a paralegal or your local labour officer.",
        unknown: a => `I could not find ${a} in the verified list of Tanzanian laws. I will not guess.`,
        noSection: (s, law) => `I could not find ${s} in the ${law}. I will not guess a section number.`,
        notLoaded: a => `That law (${a}) is known, but its official text is not loaded here yet.`,
        lead: (law, u, ref) => `Under the ${law}, ${u} ${ref}, the official text says:`,
        full: "Show the full section", next: "Next step:",
        nextGeneral: "if this affects your own situation, speak to an advocate or a paralegal before you act.",
        nextLabour: "if this affects your own situation, speak to a labour officer, your trade union or an advocate before you act.",
        nextCMA: "if you think the termination was unfair, refer the dispute to the Commission for Mediation and Arbitration (CMA) within the time the rule sets:",
        amend: law => `Warning: this section was amended by the ${law}.`,
        insert: law => `This is a new section added by the ${law}; it is not yet in the R.E. text.`,
        mapping: "The match between old and new section numbers awaits confirmation by an advocate.",
        ocr: "OCR text, awaiting the legal editor's check",
        explainer: "Plain explanation (draft, awaiting advocate approval):"
      }
    };

    function compose(q, lang, top, qv, retrieved, forced) {
      const M = MSG[lang], sub = (forced && subsections(top.text).find(s => s.label === forced)) || bestSub(top, qv, q);
      const o = ORDER_REF.exec(String(top.section_ref)) || PART_REF.exec(String(top.section_ref));
      const ref = (o ? o[2] : top.section_ref) + (sub.label && !sub.only ? `(${sub.label})` : "");
      const card = { lead: M.lead(lawName(top, lang), unit(top, lang), ref), quote: clip(sub.text, 900), full: top.text, primary: top,
        badges: [], amendments: [], explainer: null, next: null, cites: [top] };
      if (top.check_status) card.badges.push(M.ocr);
      // named by the amending law itself (Act 4/2025 for labour, Act 6/2026 for the Companies Act, Run 26)
      if (top.amends && top.amends.kind === "insert") card.badges.push(M.insert(lawName(top, lang)));
      (top.amended_by || []).forEach(a => {
        const rec = byKey.get(a.law_id + "|" + a.section_ref); if (!rec) return;
        if (rec.amends && rec.amends.kind === "insert") return; // a new section placed after this one does not change this one
        // named by the amending law itself (Act 4/2025 for labour, the Finance Act, 2026 for the Land Act)
        card.amendments.push({ rec, what: a.what, mapping: a.mapping, warning: M.amend(lawName(rec, lang)) }); card.cites.push(rec);
      });
      // Issue #66: the one draft explainer (GN 64/2007 r.10) describes the rule's first subsection (30 days for dismissal), so it is
      // shown only when that subsection, or a single-subsection section, is quoted; r.10(2) (60 days, other disputes) gets none
      const firstSub = (subsections(top.text)[0] || {}).label;
      if (lang === "sw" && top.explainer_sw && (sub.only || !sub.label || sub.label === firstSub)) card.explainer = { text: top.explainer_sw, status: top.explainer_status || "" };
      const r10 = byKey.get("tz-gn-2007-64|10");
      if (isLabour(top) && isTermination(q) && r10 && CITABLE.has(r10.text_status)) {
        const first = subsections(r10.text)[0].text;
        card.next = { text: M.nextCMA, quote: clip(first, 400), rec: r10 }; card.cites.push(r10);
      } else card.next = { text: isLabour(top) ? M.nextLabour : M.nextGeneral };
      const seen = new Set(); card.cites = card.cites.filter(r => { const k = r.law_id + "|" + r.section_ref; if (seen.has(k)) return false; seen.add(k); return true; });
      card.answer = card.cites.map(cite).join(" ");
      // What the citation check may accept: the retrieved sections, the amendments linked to them, and route rules applied by code
      card.allowed = retrieved.concat(card.amendments.map(a => a.rec), card.next.rec ? [card.next.rec] : []);
      return card;
    }
    function checkCitations(answer, allowedRecs) {
      const allowed = new Map(allowedRecs.map(r => [r.law_id + "|" + r.section_ref, r]));
      const cites = [...String(answer).matchAll(/\[([a-z0-9\-]+) §([^\]]+)\]/g)].map(m => [m[1], m[2]]);
      const problems = [];
      if (!cites.length) problems.push("no citation in answer");
      cites.forEach(([id, ref]) => {
        const r = allowed.get(id + "|" + ref);
        if (!r) problems.push(`citation not among retrieved sections: ${id} §${ref}`);
        else if (!CITABLE.has(r.text_status)) problems.push(`cited text is not official: ${id} §${ref}`);
        else if (!byKey.has(id + "|" + ref)) problems.push(`citation not in the loaded corpus: ${id} §${ref}`);
      });
      return { ok: problems.length === 0, cites, problems };
    }

    // ---- Pipeline
    // opts.terms: extra English search terms from the AI Understand step; opts.k: how many sections to retrieve
    function run(q, opts) {
      opts = opts || {};
      const lang = detectLang(q), M = MSG[lang];
      const t = { question: q, lang, stages: [] };
      const auths = extractAuthorities(q).map(resolve);
      const refs = extractSectionRefs(q), expansions = expand(q), topics = subjects(q);
      if (opts.terms && opts.terms.length) expansions.push({ sw: "(AI Understand)", en: opts.terms });
      t.stages.push({ n: 1, name: "Understand", state: "info", detail: {
        "Language": lang === "sw" ? "Kiswahili" : "English",
        "Topics detected": topics.join(", ") || "none",
        "Authorities named": auths.length ? auths.map(a => a.raw).join("; ") : "none",
        "Section numbers named": refs.length ? refs.map(r => r.raw).join("; ") : "none",
        "Glossary expansions (draft)": expansions.length ? expansions.map(e => `${e.sw} → ${e.en.join(", ")}`) : "none",
        "Left this PC": "nothing: template mode makes no network call" } });
      // Self-harm comes before everything, even a law named in the question: only the caring message, with no law, choice or advocate
      if (/^self_harm/.test(topics[0])) { t.retrieved = []; return finish(t, "refer_no_citable_source", { text: M[topics[0]], next: "" }); }
      const unknown = auths.filter(a => !a.resolved), notLoaded = auths.filter(a => a.resolved && !a.loaded);
      if (unknown.length) {
        t.stages.push({ n: 2, name: "Verify", state: "fail", detail: { "Not in registry": unknown.map(a => a.raw).join("; ") } });
        return finish(t, "refuse_unknown_authority", { text: M.unknown(unknown.map(a => `"${a.raw}"`).join(", ")) + " " + M.refer, next: referTo(q, t.lang) });
      }
      if (notLoaded.length) {
        t.stages.push({ n: 2, name: "Verify", state: "warn", detail: { "Known, text not loaded": notLoaded.map(a => `${a.raw} → ${a.resolved}`).join("; ") } });
        return finish(t, "refer_not_loaded", { text: M.notLoaded(notLoaded.map(a => a.raw).join(", ")) + " " + M.refer, next: referTo(q, t.lang) });
      }
      const lawIds = new Set(auths.map(a => a.resolved));
      let named = null;
      if (refs.length && lawIds.size === 1) {
        const id = [...lawIds][0], want = refs[0].num;
        named = CORPUS.find(r => r.law_id === id && String(r.section_ref).toUpperCase() === want);
        if (!named) {
          t.stages.push({ n: 2, name: "Verify", state: "fail", detail: { "Resolved": [...lawIds].join("; "), "Section not in that law": refs[0].raw } });
          return finish(t, "refuse_unknown_authority", { text: M.noSection(refs[0].raw, lawName({ law_id: id, title_en: (regById.get(id) || {}).title_en }, lang)) + " " + M.refer, next: referTo(q, t.lang) });
        }
      }
      t.stages.push({ n: 2, name: "Verify", state: "pass", detail: { "Resolved": auths.length ? auths.map(a => `${a.raw} → ${a.resolved}`).join("; ") : "no authority named; nothing to verify",
        "Section named": named ? `${named.law_id} §${named.section_ref} found` : "none" } });
      // opts.use: { id, section: "law|ref", sub } from the answer library; ignored when the question names a law or a section
      const lib = !named && !auths.length && !refs.length && opts.use ? byKey.get(opts.use.section) || null : null;
      let hits, dropped = [], qv;
      if (named) {
        ({ qv } = retrieve(q, expansions, lawIds));
        hits = [{ r: named, s: 1, via: null }];
        t.stages.push({ n: 3, name: "Retrieve", state: "pass", detail: { "Retrieved": [`${named.law_id} §${named.section_ref} [${named.text_status}] named in the question`] } });
      } else if (lib) {
        // The answer library (engine/library.js): the question matched a reviewed everyday answer, which names the section to quote
        ({ qv } = retrieve(q, expansions, new Set([lib.law_id])));
        hits = [{ r: lib, s: 1, via: null }]; if (opts.use.id !== "choice") t.library = opts.use.id;
        t.stages.push({ n: 3, name: "Retrieve", state: "pass", detail: { [opts.use.id === "choice" ? "Chosen by the person" : "Answer library"]: opts.use.id === "choice" ? opts.use.section : opts.use.id, "Retrieved": [`${lib.law_id} §${lib.section_ref} [${lib.text_status}] from the matched answer`] } });
      } else {
        // A named law's own title matches its short-title section best ("Advocates Act ... fees" found s.1), so within that law
        // the search uses the rest of the question (Sprint 3)
        const qs = lawIds.size ? auths.slice().sort((x, y) => y.start - x.start).reduce((t, x) => t.slice(0, x.start) + " " + t.slice(x.end), q) : q;
        const res = retrieve(qs.trim() || q, expansions, lawIds.size ? lawIds : null, opts.k, opts.dense || (DENSE && DENSE(q)) || null,
          opts.heads || (HEADS && HEADS(q)) || null); hits = res.hits; dropped = res.dropped; qv = res.qv; if (res.choices) t.choices = res.choices;
        const rlist = hits.map(h => `${h.r.law_id} §${h.r.section_ref} ${h.r.heading ? "(" + h.r.heading + ") " : ""}[${h.r.text_status}] ${h.s.toFixed(3)}${h.via ? " via " + h.via.law_id + " §" + h.via.section_ref : ""}`);
        const detail = { "Retrieved": rlist.length ? rlist : ["nothing above the minimum score"] };
        if (lawIds.size) detail["Limited to"] = [...lawIds].join(", ");
        if (dropped.length) detail["Dropped by topic gate"] = dropped.map(h => `${h.r.law_id} §${h.r.section_ref} (${h.r.topics.join(",")})`);
        const citableN = hits.filter(h => CITABLE.has(h.r.text_status)).length;
        t.stages.push({ n: 3, name: "Retrieve", state: citableN ? "pass" : "warn", detail });
      }
      // Held back until the advocate has looked: GN 67 r.32(2) seems to lack a "not" as printed in the Gazette (Run 62). The text is not corrected; no answer rests on it
      hits = hits.filter(h => h.r.law_id + "|" + h.r.section_ref !== "tz-gn-2007-67|32");
      t.retrieved = hits.map(h => [h.r.law_id, h.r.section_ref, h.r.text_status, +h.s.toFixed(3)]);
      const citable = hits.filter(h => CITABLE.has(h.r.text_status)).map(h => h.r);
      // Kept off the trace (not enumerable) for the AI Answer step, which re-composes from the same retrieved sections
      Object.defineProperty(t, "_ctx", { value: { qv, citable, named: !!named || !!lib }, enumerable: false });
      if (!citable.length) return finish(t, "refer_no_citable_source", { text: M[referKey(q)], next: referTo(q, t.lang) });
      // Marriage age (issue 86): whatever the wording, an answer that would open on Cap. 29 s.13 or s.148 is referred with the same message
      if (citable[0].law_id === "tz-cap-29" && ["13", "148"].includes(citable[0].section_ref)) return finish(t, "refer_no_citable_source", { text: M.marriage_age, next: referTo(q, t.lang) });
      const card = compose(q, lang, citable[0], qv, citable, lib && opts.use.sub);
      const chk = checkCitations(card.answer, card.allowed);
      t.citations = chk.cites; t.problems = chk.problems;
      t.stages.push({ n: 4, name: "Answer and cite", state: chk.ok ? "pass" : "fail", detail: {
        "Citations": chk.cites.map(c => `${c[0]} §${c[1]}`).join("; ") || "none",
        "Check": chk.ok ? "every citation was retrieved, linked as an amendment or applied as a route rule, and is official text" : chk.problems.join("; "),
        "Quoted": `${card.primary.law_id} §${card.primary.section_ref}${card.badges.length ? " · " + card.badges.join(" · ") : ""}`,
        "Amendments shown": card.amendments.length ? card.amendments.map(a => `${a.rec.law_id} §${a.rec.section_ref}: ${a.what}`) : "none",
        "Plain-language explainer": card.explainer ? card.explainer.status : "none; official text quoted" } });
      if (!chk.ok) return finish(t, "blocked_citation_check", { text: M.refer, next: referTo(q, t.lang) });
      if (SETTINGS.matcher && LEARNED && !named && !lib && !auths.length && !refs.length) learnedCard(q, t);
      return finish(t, "answered", { card });
    }
    function finish(t, outcome, body) { t.outcome = outcome; Object.assign(t, body); return t; }

    // ---- AI layer (docs/delivery_plan.md 0.1). The model can narrow or decline, never add: Verify, refusals and referrals
    // run in code first; the model chooses among the retrieved sections by opaque id (S1, S2, ...) and words the explanation.
    // Citations and the quoted text are still built here, and the wording is checked before it is shown.
    const NUM_EN = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
      thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40,
      fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100 };
    const NUM_SW = { moja: 1, mbili: 2, tatu: 3, nne: 4, tano: 5, sita: 6, saba: 7, nane: 8, tisa: 9, kumi: 10, ishirini: 20, thelathini: 30,
      arobaini: 40, hamsini: 50, sitini: 60, sabini: 70, themanini: 80, tisini: 90, mia: 100 };
    // Every number in a text, written in figures or in English or Kiswahili words ("thirty", "kumi na nne", "twenty-one")
    function numbersIn(s) {
      const out = new Set();
      String(s).replace(/(\d[\d,]*(?:\.\d+)?)/g, (m, d) => { out.add(+d.replace(/,/g, "")); return m; });
      const w = String(s).toLowerCase().match(/[a-z]+/g) || [];
      for (let i = 0; i < w.length; i++) {
        let v = NUM_EN[w[i]] != null ? NUM_EN[w[i]] : NUM_SW[w[i]];
        if (v == null) continue;
        if (NUM_SW[w[i]] >= 10 && w[i + 1] === "na" && NUM_SW[w[i + 2]] < 10) { v += NUM_SW[w[i + 2]]; i += 2; }
        else if (NUM_EN[w[i]] >= 20 && NUM_EN[w[i + 1]] < 10) { v += NUM_EN[w[i + 1]]; i += 1; }
        out.add(v);
      }
      return out;
    }
    const REF_IN_TEXT = /\b(?:sections?|s\.|kifungu|vifungu|kanuni|rules?|regulations?|chapter|cap\.?|sura|g\.?\s?n\.?|act\s+no\.?)\s*(?:cha\s+|ya\s+|za\s+|na\.?\s*|no\.?\s*|namba\s+)?\d/i;
    function checkAIText(text, sources) {
      const problems = [];
      if (!String(text || "").trim()) problems.push("empty answer");
      if (REF_IN_TEXT.test(text)) problems.push("the wording names a section, rule or law number (only code may cite)");
      const allowed = new Set(); sources.forEach(s => numbersIn(s).forEach(n => allowed.add(n)));
      const extra = [...numbersIn(text)].filter(n => !allowed.has(n));
      if (extra.length) problems.push(`the wording has numbers not in the quoted section or the question: ${extra.join(", ")}`);
      return problems;
    }
    const errText = e => String((e && e.message) || e);
    async function runAI(q, ai, opts) {
      if (selfHarm(q)) return run(q, opts);   // nothing about it goes to a model
      let u = null, uErr = null;
      try { u = await ai.understand(q); } catch (e) { uErr = errText(e); }
      const terms = u ? [u.question_en].concat(u.search_terms_en || []).filter(x => typeof x === "string" && x.trim()) : [];
      const t = run(q, { terms, k: Math.max(SETTINGS.k, 8), dense: opts && opts.dense, heads: opts && opts.heads }), M = MSG[t.lang];
      t.ai = { understand: u ? { question_en: u.question_en, search_terms_en: u.search_terms_en, removed: u.removed || [], model: u.model } : { error: uErr } };
      t.stages[0].detail["AI Understand"] = u ? [`English: ${u.question_en}`, `Search terms: ${(u.search_terms_en || []).join("; ") || "none"}`]
        .concat(u.removed && u.removed.length ? [`Removed before sending: ${u.removed.join(", ")}`] : []) : `not used: ${uErr}`;
      // Data-handling demonstration: exactly what the server sent to the model, as the server reports it
      const left = t.stages[0].detail["Left this PC"] = u ? [`To the model, Understand: "${u.sent}"`] : ["nothing: the AI server could not use the model"];
      const stage = (state, detail) => t.stages.push({ n: 5, name: "AI answer", state, detail });
      if (t.outcome !== "answered" || !t._ctx || t._ctx.named) {
        t.ai.answer = { skipped: t.outcome !== "answered" ? "decided in code: " + t.outcome : "the question named the section" };
        return t;
      }
      const cands = t._ctx.citable.slice(0, 10);
      let a;
      try {
        a = await ai.answer({ question: q, lang: t.lang, candidates: cands.map((r, i) => ({ id: "S" + (i + 1), law: r.title_en || r.law_id, heading: r.heading || "", text: clip(r.text, 5500) })) });
      } catch (e) {
        t.ai.answer = { used: false, error: errText(e) };
        stage("warn", { "Result": "model not reached; the template answer is shown", "Error": errText(e) });
        return t;
      }
      left.push(`To the model, Answer: "${a.sent}" with ${cands.length} official sections (law text only, under ids S1–S${cands.length})`);
      const label = r => `${r.law_id} §${r.section_ref}`;
      const idMap = cands.map((r, i) => `S${i + 1} = ${label(r)}`);
      if (a.primary === "none") {
        t.ai.answer = { used: true, primary: "none", reason: a.reason, model: a.model };
        stage("warn", { "Result": "the model found no retrieved section that answers the question: referred", "Reason": a.reason, "Candidates": idMap });
        delete t.card; t.citations = []; t.problems = [];
        return finish(t, "refer_no_citable_source", { text: M.refer, next: referTo(q, t.lang) });
      }
      const m = /^S(\d{1,2})$/.exec(a.primary || ""), rec = m && cands[+m[1] - 1];
      const problems = rec ? checkAIText(a.answer, [rec.text, q]) : [`the model chose an id that was not offered: ${a.primary}`];
      if (problems.length) {
        t.ai.answer = { used: false, primary: a.primary, problems, reason: a.reason, model: a.model };
        stage("warn", { "Result": "the model's wording failed the checks; the template answer is shown", "Problems": problems, "Candidates": idMap });
        return t;
      }
      const card = compose(q, t.lang, rec, t._ctx.qv, cands);
      card.ai = { text: a.answer, model: a.model };
      const chk = checkCitations(card.answer, card.allowed);
      t.citations = chk.cites; t.problems = chk.problems;
      t.ai.answer = { used: true, primary: label(rec), changed: rec !== t.card.primary, reason: a.reason, model: a.model };
      stage(chk.ok ? "pass" : "fail", { "Model's choice": `${a.primary} = ${label(rec)}${rec !== t.card.primary ? " (keyword search had " + label(t.card.primary) + " first)" : ""}`,
        "Reason": a.reason, "Wording checks": "no section or law numbers; every number appears in the quoted section or the question",
        "Citation check": chk.ok ? "passed" : chk.problems.join("; "), "Candidates": idMap });
      if (!chk.ok) { delete t.card; return finish(t, "blocked_citation_check", { text: M.refer, next: referTo(q, t.lang) }); }
      t.card = card;
      return t;
    }

    // ---- J2 labour route: the CMA referral deadline (GN 64/2007 r.10, counted under r.4)
    // The period is configured here but only used if the rule's own text states it, so a number never comes from nowhere.
    // Public holidays come from routes/labour/holidays.json (Cap. 35 Schedule and s.3 proclamations, each with its source).
    const HOL = data.holidays || {};
    const PERIODS = { termination: { sub: "1", days: 30 }, other: { sub: "2", days: 60 } };
    const DAY = 86400000;
    const toDate = iso => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso)); if (!m) return null; const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])); return d.getUTCMonth() === +m[2] - 1 ? d : null; };
    const iso = d => d.toISOString().slice(0, 10);
    // Easter Sunday (Western Church calendar), for Good Friday and Easter Monday in the Schedule
    function easter(y) {
      const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
      const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
      const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
      return new Date(Date.UTC(y, month - 1, day));
    }
    const holCache = new Map();
    function holidaysFor(y) {
      if (holCache.has(y)) return holCache.get(y);
      const out = new Map(), add = (d, h) => out.set(iso(d), { name_en: h.name_en, name_sw: h.name_sw, source: h.source });
      (HOL.fixed || []).forEach(h => add(new Date(Date.UTC(y, h.month - 1, h.day)), h));
      (HOL.easter || []).forEach(h => add(new Date(easter(y).getTime() + h.offset * DAY), h));
      const mv = (HOL.moveable_dates || {})[y] || {};
      (HOL.moveable || []).forEach(h => (mv[h.key] || []).forEach(s => { const d = toDate(s); if (d) add(d, h); }));
      (HOL.proclaimed || []).forEach(h => { if (h.date.startsWith(y + "-")) add(toDate(h.date), h); });
      holCache.set(y, out); return out;
    }
    function closedReason(d) {
      const wd = d.getUTCDay(), h = holidaysFor(d.getUTCFullYear()).get(iso(d));
      if (h) return { en: `public holiday: ${h.name_en} (${h.source})`, sw: `sikukuu: ${h.name_sw} (${h.source})` };
      if (wd === 6) return { en: "Saturday", sw: "Jumamosi" };
      if (wd === 0) return { en: "Sunday", sw: "Jumapili" };
      return null;
    }
    function cmaDeadline({ kind, eventDate, today }) {
      const P = PERIODS[kind]; if (!P) return { error: "unknown dispute kind" };
      const start = toDate(eventDate), now = toDate(today);
      if (!start) return { error: "the date is not a valid date (YYYY-MM-DD)" };
      if (!now) return { error: "today's date is not valid" };
      if (start > now) return { error: "the date is in the future" };
      const r10 = byKey.get("tz-gn-2007-64|10"), r4 = byKey.get("tz-gn-2007-64|4");
      if (!r10 || !r4) return { error: "GN 64/2007 r.10 or r.4 is not loaded" };
      const sub = subsections(r10.text).find(s => s.label === P.sub);
      // Rule 1 (CLAUDE.md): use the period only if the official text of the subsection states that number
      if (!sub || !numbersIn(sub.text).has(P.days)) return { error: `r.10(${P.sub}) does not state ${P.days} days in the loaded text: not counted` };
      // r.4(1): the first day is excluded and the last day included, so the period ends P.days days after the event
      const rawLast = new Date(start.getTime() + P.days * DAY);
      // r.4(2): the last day is excluded if it falls on a Saturday, Sunday or public holiday; read (awaiting advocate
      // confirmation) as moving the last day to the next day that is none of these
      let last = rawLast; const skipped = [];
      for (let r = closedReason(last); r; r = closedReason(last)) { skipped.push({ date: iso(last), why: r }); last = new Date(last.getTime() + DAY); }
      // Holidays fixed by the moon are entered by the legal editor each year; say so for any year not yet entered
      const years = [...new Set([start.getUTCFullYear(), last.getUTCFullYear()])];
      const unknownMoveable = years.filter(y => !(HOL.moveable_dates || {})[y]);
      const daysLeft = Math.round((last - now) / DAY);
      return { kind, period: P.days, start: iso(start), today: iso(now), rawLast: iso(rawLast), last: iso(last), skipped, daysLeft, passed: daysLeft < 0,
        rule: { rec: r10, sub: P.sub, quote: sub.text }, counting: { rec: r4, quote: r4.text }, unknownMoveable,
        interpretation: "r.4(2) read as moving the last day to the next working day: awaiting advocate confirmation" };
    }

    // ---- J3 land route: which forum hears a land dispute (Land Disputes Courts Act, Cap. 216)
    // Each step quotes the subsection that decides it. The money thresholds are used only if the subsection still says them.
    const LAND_THRESHOLDS = {
      possession: { amount: 300000000, words: "three hundred million shillings", dlht: ["36", "2", "(a)"], high: ["40", "1", "(a)"] },
      other: { amount: 200000000, words: "two hundred million shillings", dlht: ["36", "2", "(b)"], high: ["40", "1", "(b)"] }
    };
    function quote(law, ref, label, item) {
      const r = byKey.get(law + "|" + ref); if (!r) return null;
      const s = label ? subsections(r.text).find(x => x.label === label) : subsections(r.text)[0];
      if (!s) return null;
      // one lettered item of a subsection, e.g. 36(2)(a), keeping the subsection's opening words
      let text = s.text;
      if (item) { const lines = s.text.split("\n"), head = lines[0], it = lines.find(l => l.startsWith(item)); text = it ? head + "\n" + it : s.text; }
      return { rec: r, ref: ref + (label ? `(${label})` : "") + (item || ""), text };
    }
    function landForum(inp) {
      const L = "tz-cap-216", steps = [], advocate = [];
      const step = (sw, en, q) => { if (!q) throw new Error("a provision the route relies on is not loaded"); steps.push({ sw, en, q }); };
      try {
        if (inp.matter === "government") {
          step("Shauri dhidi ya Serikali chini ya Sheria ya Ardhi au Sheria ya Utwaaji Ardhi linasikilizwa na Mahakama Kuu.",
               "A case against the Government under the Land Act or the Land Acquisition Act is heard by the High Court.", quote(L, "40", "1", "(c)"));
          return { forum: "high", steps, advocate, decided: "40(1)(c)" };
        }
        if (inp.decision === "ward") {
          step("Ukiwa haukuridhika na uamuzi wa Baraza la Kata, unaweza kukata rufaa kwa Baraza la Ardhi na Nyumba la Wilaya.",
               "If you are not satisfied with the ward tribunal's decision, you may appeal to the District Land and Housing Tribunal.", quote(L, "19"));
          advocate.push("The time limit for this appeal is in rules we do not hold yet.");
          return { forum: "dlht_appeal", steps, advocate, decided: "19" };
        }
        if (inp.decision === "dlht_appeal") {
          step("Ukiwa haukuridhika na uamuzi wa Baraza la Ardhi na Nyumba la Wilaya kwenye rufaa, unaweza kukata rufaa Mahakama Kuu ndani ya siku sitini.",
               "If you are not satisfied with the District Land and Housing Tribunal's decision on appeal, you may appeal to the High Court within sixty days.", quote(L, "41", "1"));
          return { forum: "high_appeal", steps, advocate, decided: "41(1)" };
        }
        if (inp.village === "yes") {
          step("Kwa ardhi ya kijiji, Baraza la Ardhi la Kijiji linaweza kupokea malalamiko na kusuluhisha kwanza.",
               "For village land, the village land council can receive the complaint and mediate first.", quote(L, "7"));
          advocate.push("Whether the village land council must be tried before the ward tribunal (Village Land Act s.61, not yet loaded).");
        }
        // Ward tribunal mediation comes first for any dispute over title to or an interest in land (s.13(1) and (4))
        if (inp.mediation === "none") {
          step("Hatua ya kwanza: peleka malalamiko kwa Katibu wa Baraza la Kata. Baraza litajaribu kusuluhisha. Unaweza kueleza kwa mdomo.",
               "First step: take your complaint to the Secretary of the ward tribunal, which will try to mediate. You may make it orally.", quote(L, "17", "1"));
          step("Baraza la Kata linasuluhisha; halikati shauri.", "The ward tribunal mediates; it does not decide the case.", quote(L, "13", "1"));
          step("Wakili hawezi kukuwakilisha kwenye Baraza la Kata, lakini ndugu anaweza, kwa ruhusa ya Baraza.",
               "An advocate may not appear for you at the ward tribunal; a relative may, with the tribunal's permission.", quote(L, "18", "1"));
          return { forum: "ward", steps, advocate, decided: "13(1), 17(1)" };
        }
        if (inp.mediation === "settled") {
          step("Shauri limesuluhishwa na Baraza la Kata; amri ya usuluhishi inaandikwa.", "The ward tribunal settled the dispute and records the order of mediation.", quote(L, "14", "4"));
          return { forum: "settled", steps, advocate, decided: "14(4)" };
        }
        step(inp.mediation === "certificate" ? "Baraza la Kata limethibitisha kuwa limeshindwa kusuluhisha, kwa hiyo unaweza kwenda mbele." :
             "Baraza la Kata halijasuluhisha ndani ya siku thelathini tangu shauri lianzishwe, kwa hiyo unaweza kwenda mbele bila cheti.",
             inp.mediation === "certificate" ? "The ward tribunal has certified that it failed to settle the matter, so you may go on." :
             "The ward tribunal has not settled the dispute within thirty days of it being started, so you may go on without its certificate.", quote(L, "13", "4"));
        // Which court, by value (s.36(2) and s.40(1)): a claim for the land or house itself, or another claim with a money value
        const T = LAND_THRESHOLDS[inp.matter === "money" ? "other" : "possession"];
        const dl = quote(L, T.dlht[0], T.dlht[1], T.dlht[2]), hi = quote(L, T.high[0], T.high[1], T.high[2]);
        if (!dl || !hi || !dl.text.includes(T.words) || !hi.text.includes(T.words)) return { error: `s.36(2) or s.40(1) no longer states ${T.words}: the forum was not worked out` };
        if (inp.matter !== "money") advocate.push("Whether a dispute over a boundary or ownership is a claim \"for the recovery of possession of immovable property\" for these limits.");
        if (inp.value == null || inp.value === "") {
          step(`Kama thamani haizidi ${T.words}: Baraza la Ardhi na Nyumba la Wilaya.`, `If the value does not exceed ${T.words}: the District Land and Housing Tribunal.`, dl);
          step(`Kama thamani inazidi kiasi hicho: Mahakama Kuu.`, "If it exceeds that: the High Court.", hi);
          return { forum: "by_value", steps, advocate, threshold: T.amount, decided: `${dl.ref} / ${hi.ref}` };
        }
        const v = Number(inp.value);
        if (!(v >= 0)) return { error: "the value is not a number" };
        if (v <= T.amount) { step("Thamani haizidi kiwango, kwa hiyo shauri linaenda Baraza la Ardhi na Nyumba la Wilaya.", "The value does not exceed the limit, so the case goes to the District Land and Housing Tribunal.", dl); return { forum: "dlht", steps, advocate, threshold: T.amount, decided: dl.ref }; }
        step("Thamani inazidi kiwango, kwa hiyo shauri linaenda Mahakama Kuu.", "The value exceeds the limit, so the case goes to the High Court.", hi);
        return { forum: "high", steps, advocate, threshold: T.amount, decided: hi.ref };
      } catch (e) { return { error: String(e.message || e) }; }
    }

    // ---- J4 probate route: which court opens an estate, and how to apply (Cap. 11 Fifth Schedule; Cap. 352; GN 428/2025)
    // The definition of a small estate, and the twelve-month rule, are used only if their texts say so.
    const SMALL_ESTATE = { amount: 100000000, words: "one hundred million shillings" };
    function phrase(law, ref, start) {   // one definition out of a long interpretation section
      const r = byKey.get(law + "|" + ref); if (!r) return null;
      const i = r.text.indexOf(start); if (i < 0) return null;
      const j = r.text.indexOf(";", i);
      return { rec: r, ref, text: r.text.slice(i, j > i ? j + 1 : i + 400) };
    }
    function estateCourt(inp) {
      const steps = [], advocate = [], P = "tz-cap-352", M = "tz-cap-11", G = "tz-gn-2025-428";
      const step = (sw, en, q) => { if (!q) throw new Error("a provision the route relies on is not loaded"); steps.push({ sw, en, q }); };
      advocate.push("Which law governs the estate (customary, Islamic or the Probate and Administration of Estates Act) is a legal question; the Local Customary Law (Declaration) Order is not held yet.");
      try {
        if (inp.law === "customary" || inp.law === "islamic") {
          step("Mirathi inayofuata sheria ya kimila au ya Kiislamu inafunguliwa Mahakama ya Mwanzo ya eneo alipokuwa akiishi marehemu.",
               "An estate under customary or Islamic law is opened at the primary court for the area where the deceased had a fixed home.", quote(M, "Sch-5-1", "1") || quote(M, "Sch-5-1"));
          step("Mahakama ya Mwanzo haiteui msimamizi pale Sheria ya Usimamizi wa Mirathi inapotumika, au thamani ya mirathi ikiwa ndogo sana.",
               "A primary court does not appoint an administrator where the Probate and Administration of Estates Act applies, or where the estate is very small.", quote(M, "Sch-5-1", "2"));
          const r3 = quote(G, "3");
          if (!r3 || !/FOMU MIRATHI-1/.test(r3.text)) return { error: "GN 428/2025 rule 3 no longer names FOMU MIRATHI-1: the application step was not worked out" };
          step("Maombi ya kuteua msimamizi yanajazwa kwenye FOMU MIRATHI-1.", "The application to appoint an administrator is made on FOMU MIRATHI-1.", r3);
          step("Ambatisha cheti cha kifo; kama hakipatikani, kibali cha mazishi au kiapo.", "Attach the death certificate; if there is none, a burial permit or an affidavit.", quote(G, "3", "4"));
          if (inp.deathDate) {
            const late = quote(G, "3", "2"), d = new Date(inp.deathDate + "T00:00:00Z"), now = new Date((inp.today || new Date().toISOString().slice(0, 10)) + "T00:00:00Z");
            if (isNaN(d) || d > now) return { error: "the date of death is not valid" };
            if (!late || !/twelve months/.test(late.text)) return { error: "GN 428/2025 rule 3(2) no longer states twelve months" };
            const a = new Date(Date.UTC(d.getUTCFullYear() + 1, d.getUTCMonth(), d.getUTCDate()));
            if (now > a) step("Imepita zaidi ya miezi kumi na miwili tangu kifo, kwa hiyo maombi yaeleze sababu ya kuchelewa.",
                              "More than twelve months have passed since the death, so the application must explain the delay.", late);
          }
          if (inp.contested === "yes") advocate.push("How a primary court deals with a contested estate, and when it should go to another court.");
          return { court: "primary", steps, advocate };
        }
        if (inp.law === "statutory") {
          const def = phrase(P, "2", "“small estate” means");
          if (!def || !def.text.includes(SMALL_ESTATE.words)) return { error: `Cap. 352 s.2 no longer defines a small estate as ${SMALL_ESTATE.words}` };
          const v = inp.value === "" || inp.value == null ? null : Number(inp.value);
          if (v != null && !(v >= 0)) return { error: "the value is not a number" };
          if (v != null && v <= SMALL_ESTATE.amount && inp.contested !== "yes") {
            step("Mirathi ndogo (thamani isiyozidi shilingi milioni mia moja) inaweza kusimamiwa na Mahakama ya Wilaya.",
                 "A small estate (gross value not over one hundred million shillings) can be administered by the district court.", quote(P, "6", "1"));
            step("Hivi ndivyo sheria inavyofafanua mirathi ndogo.", "This is how the law defines a small estate.", def);
            return { court: "district", steps, advocate };
          }
          step("Mahakama Kuu ina mamlaka katika mashauri yote ya mirathi.", "The High Court has jurisdiction in all probate and administration matters.", quote(P, "3"));
          step("Kama hakuna anayepinga, Msajili wa Wilaya (District Delegate) wa eneo alipoishi marehemu anaweza kutoa ruzuku.",
               "If no one opposes, the District Delegate for the area where the deceased lived can make the grant.", quote(P, "5", "2"));
          if (v == null) step("Kama thamani haizidi shilingi milioni mia moja, Mahakama ya Wilaya pia inaweza kusimamia mirathi ndogo.",
                              "If the value is not over one hundred million shillings, the district court can also handle it as a small estate.", quote(P, "6", "1"));
          if (inp.contested === "yes") advocate.push("A contested estate before a District Delegate: s.5(2)(b) still names fifteen thousand shillings.");
          return { court: inp.contested === "yes" ? "high" : "high_or_delegate", steps, advocate };
        }
        // Not sure which law applies: both paths, and the advice to settle that first
        step("Mirathi ya kimila au ya Kiislamu: Mahakama ya Mwanzo ya eneo alipoishi marehemu.", "Customary or Islamic estate: the primary court where the deceased lived.", quote(M, "Sch-5-1", "1") || quote(M, "Sch-5-1"));
        step("Vinginevyo: Mahakama Kuu, au Mahakama ya Wilaya kwa mirathi ndogo.", "Otherwise: the High Court, or the district court for a small estate.", quote(P, "3"));
        return { court: "unsure", steps, advocate };
      } catch (e) { return { error: String(e.message || e) }; }
    }

    // ---- J5 documents: fill an engineering-draft template from the interview (documents/templates.json)
    // Clauses are template text, never model text (Handbook 6.4). Any number taken from the law (45 hours, 28 days' leave,
    // notice periods) is used only if the cited provision still states it, and every clause's basis is quoted from the corpus.
    const TPL = (data.templates && data.templates.templates) || [];
    const SW_M = ["Januari", "Februari", "Machi", "Aprili", "Mei", "Juni", "Julai", "Agosti", "Septemba", "Oktoba", "Novemba", "Desemba"];
    const EN_M = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const dateText = (s, lang) => { const d = toDate(s); return d ? `${d.getUTCDate()} ${(lang === "sw" ? SW_M : EN_M)[d.getUTCMonth()]} ${d.getUTCFullYear()}` : s; };
    const money = v => "TZS " + Math.round(Number(v)).toLocaleString("en-US");
    const optLabel = (f, v, lang) => { const o = (f.options || []).find(x => x[0] === v); if (!o) return v; const p = o[1].split(" · ");
      return p.length > 1 ? (lang === "sw" ? p[0] : p[1]) : (lang === "sw" ? o[0] : o[1]); };
    const lawSays = (law, ref, phrase) => { const r = byKey.get(law + "|" + ref); return !!r && r.text.includes(phrase); };
    function shown(cond, ans) {
      if (!cond) return true;
      return Object.entries(cond).every(([k, want]) => want === "positive" ? Number(ans[k]) > 0 : Array.isArray(want) ? want.includes(ans[k]) : ans[k] === want);
    }
    function buildDocument(id, answers, today) {
      const t = TPL.find(x => x.id === id); if (!t) return { error: "unknown document" };
      const ans = Object.assign({}, answers), problems = [];
      // 1. The interview: required answers, dates, amounts and the limits the law sets
      for (const f of t.interview) {
        if (!shown(f.when, ans)) continue;
        const v = ans[f.key], empty = v == null || String(v).trim() === "";
        if (empty) { if (f.required) problems.push({ key: f.key, sw: `Jaza: ${f.sw}`, en: `Fill in: ${f.en}` }); continue; }
        if (f.type === "date" && !toDate(v)) problems.push({ key: f.key, sw: `Tarehe si sahihi: ${f.sw}`, en: `Not a valid date: ${f.en}` });
        if (f.type === "number" || f.type === "money") {
          const n = Number(v);
          if (!isFinite(n)) { problems.push({ key: f.key, sw: `Weka namba: ${f.sw}`, en: `Enter a number: ${f.en}` }); continue; }
          if (f.min != null && n < f.min) problems.push({ key: f.key, sw: `Kiwango cha chini ni ${f.min}: ${f.sw}`, en: `The minimum is ${f.min}: ${f.en}` });
          if (f.max != null && n > f.max) problems.push({ key: f.key, sw: `Kiwango cha juu ni ${f.max}: ${f.sw}`, en: `The maximum is ${f.max}: ${f.en}` });
          const lim = f.max_from && t.limits && t.limits[f.max_from];
          if (lim) {
            if (!lawSays(lim.law_id, lim.ref, lim.phrase)) return { error: `${lim.law_id} §${lim.ref} no longer says "${lim.phrase}": the document was not drafted` };
            if (n > lim.value) problems.push({ key: f.key, law: `${lim.law_id} §${lim.ref}`, sw: `Sheria inaweka kikomo cha ${lim.value}: ${f.sw}`, en: `The law sets a limit of ${lim.value}: ${f.en}` });
          }
        }
      }
      if (ans.start_date && ans.end_date && toDate(ans.end_date) <= toDate(ans.start_date)) problems.push({ key: "end_date", sw: "Tarehe ya mwisho iwe baada ya tarehe ya kuanza", en: "The end date must be after the start date" });
      if (problems.length) return { problems };
      // 2. Values taken from the law, checked against its text
      const vals = { sw: {}, en: {} };
      for (const [k, d] of Object.entries(t.derived || {})) {
        const m = d.map[ans[d.from]]; if (!m) continue;
        if (!lawSays(m.law_id, m.ref, m.phrase)) return { error: `${m.law_id} §${m.ref} no longer says "${m.phrase}": the document was not drafted` };
        vals.sw[k] = vals.en[k] = String(m.value);
      }
      if (id === "cma-referral-pack") {
        const r = cmaDeadline({ kind: "termination", eventDate: ans.termination_date, today });
        if (r.error) return { problems: [{ key: "termination_date", sw: r.error, en: r.error }] };
        ans.late = r.passed ? "yes" : "no";
        vals.sw.cma_deadline_sw = `Siku ya mwisho ya kuwasilisha CMA ni ${dateText(r.last, "sw")}. ${r.passed ? `Muda huo umepita kwa siku ${-r.daysLeft}.` : `Zimebaki siku ${r.daysLeft}.`}`;
        vals.en.cma_deadline_en = `The last day to refer to the CMA is ${dateText(r.last, "en")}. ${r.passed ? `That was ${-r.daysLeft} day${r.daysLeft === -1 ? "" : "s"} ago.` : `${r.daysLeft} day${r.daysLeft === 1 ? "" : "s"} left.`}`;
        vals.sw.late_sw = r.passed ? "NDIYO (ambatisha CMA F.2)" : "HAPANA"; vals.en.late_en = r.passed ? "YES (attach CMA F.2)" : "NO";
      }
      const fill = (text, lang) => String(text).replace(/\{\{(\w+)\}\}/g, (m0, k) => {
        if (vals[lang][k] != null) return vals[lang][k];
        if (vals.sw[k] != null) return vals.sw[k];
        if (k === "today") return dateText(today, lang);
        const f = t.interview.find(x => x.key === k), v = ans[k];
        if (v == null || String(v).trim() === "") return lang === "sw" ? "hakuna" : "none";
        if (!f) return String(v);
        if (f.type === "date") return dateText(v, lang);
        if (f.type === "money") return money(v);
        if (k === "specified_reason") return v;   // the paragraph of s.15(1)(b) itself, e.g. "(i)"
        if (f.type === "select") return optLabel(f, v, lang).replace(/^./, c => c.toLowerCase());
        return String(v).trim();
      });
      // 3. The clauses that apply, each with its basis quoted
      const clauses = [];
      for (const c of t.clauses) {
        if (!shown(c.when, ans)) continue;
        for (const v of c.verify || []) if (!lawSays(v.law_id, v.ref, v.phrase)) return { error: `${v.law_id} §${v.ref} no longer says "${v.phrase}": the document was not drafted` };
        const basis = [];
        for (const b of c.basis || []) {
          const q = quote(b.law_id, b.ref, b.sub || null, b.item || null);
          if (!q) return { error: `${b.law_id} §${b.ref} is not loaded: the document was not drafted` };
          basis.push(q);
        }
        clauses.push({ id: c.id, h_sw: fill(c.sw_h, "sw"), h_en: fill(c.en_h, "en"), sw: fill(c.sw, "sw"), en: fill(c.en, "en"), basis, note: c.note || "" });
      }
      return { id, title_sw: t.title_sw, title_en: t.title_en, tier: t.tier, price: t.price_tzs, status: (data.templates || {}).status, clauses, answers: ans };
    }

    // ---- Test runner: outcome must match and, where sections are given, at least one cited section must be among them
    function runCases(cases) { return cases.map((c, i) => score(c, i, run(c.q))); }
    async function runCasesAI(cases, ai, onEach) {
      const out = [];
      for (let i = 0; i < cases.length; i++) { const t = await runAI(cases[i].q, ai); const r = score(cases[i], i, t); r.ai = t.ai; out.push(r); if (onEach) onEach(r, i); }
      return out;
    }
    function score(c, i, t) {
      {
        const cited = (t.citations || []).map(x => `${x[0]} §${x[1]}`);
        const outcomeOk = t.outcome === c.expect;
        const expected = c.sections || [];
        const citesExpected = expected.length ? cited.some(x => expected.includes(x)) : null;
        const invented = (t.problems || []).some(p => p.startsWith("citation not"));
        return { id: c.id || `#${i + 1}`, lang: c.lang || t.lang, question: c.q, expected: c.expect, got: t.outcome, sections: expected, cited,
          primary: cited[0] || null, outcome_ok: outcomeOk, cites_expected: citesExpected, pass: outcomeOk && citesExpected !== false, invented, note: c.note || "" };
      }
    }
    function metrics(results) {
      const n = results.length, ok = results.filter(r => r.pass).length;
      const ans = results.filter(r => r.expected === "answered"), ansOk = ans.filter(r => r.got === "answered").length;
      const withSec = results.filter(r => r.sections.length), secOk = withSec.filter(r => r.cites_expected).length;
      const ref = results.filter(r => r.expected === "refuse_unknown_authority"), refOk = ref.filter(r => r.got === r.expected).length;
      const inv = results.filter(r => r.invented).length;
      return { cases: n, pass: ok, answered_expected: ans.length, answered_with_citation: ansOk, with_sections: withSec.length,
        cites_expected_section: secOk, unknown_expected: ref.length, unknown_refused: refOk, invented_citations: inv };
    }
    return { care, careScore, partOf, bestSub, run, prepare, runAI, runCases, runCasesAI, metrics, settings: SETTINGS, checkCitations, checkAIText, numbersIn, subsections,
      cmaDeadline, holidaysFor, easter, byKey: (law, ref) => byKey.get(law + "|" + ref), isTermination, landForum, estateCourt, quote, buildDocument, templates: () => TPL };
  }
  root.SheriaEngine = { create, detectLang, detectTopics };
})(typeof window !== "undefined" ? window : globalThis);
