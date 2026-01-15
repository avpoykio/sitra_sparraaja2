// ============================================================================
// FIXED SLIDE TITLES (1-10)
// ============================================================================
export const FIXED_SLIDE_TITLES = [
  'Idea at the Core',
  'Problem & Current State',
  'Process (Baseline)',
  'Change: What Actually Changes',
  'Solution as a Concept',
  'Impact Chain',
  'Rough Numbers',
  'Implementation Plan',
  'Scaling & Reuse',
  'Risks, Open Questions & Ask',
] as const;

// Translated slide titles
export const SLIDE_TITLES_BY_LANGUAGE = {
  fi: [
    'Idea ytimessä',
    'Ongelma & nykytila',
    'Prosessi (lähtötaso)',
    'Muutos: Mikä todella muuttuu',
    'Ratkaisu käsitteenä',
    'Vaikutusketju',
    'Karkeat luvut',
    'Toteutussuunnitelma',
    'Skaalaus & uudelleenkäyttö',
    'Riskit, avoimet kysymykset & pyyntö',
  ],
  sv: [
    'Idén i kärnan',
    'Problem & nuläge',
    'Process (baslinjen)',
    'Förändring: Vad förändras egentligen',
    'Lösning som koncept',
    'Påverkanskedja',
    'Grova siffror',
    'Genomförandeplan',
    'Skalning & återanvändning',
    'Risker, öppna frågor & önskemål',
  ],
} as const;

// ============================================================================
// SLIDE-SPECIFIC MINIMUM CHECKLISTS
// ============================================================================
// These are the requirements each slide must meet to pass validation.

export const SLIDE_MINIMUM_CHECKLISTS: Record<number, string[]> = {
  1: [
    'Clear X→Y→Z one-liner present',
    'Target group explicitly mentioned',
    'Promise/value proposition stated',
    'Why now / urgency explained',
  ],
  2: [
    '1–2 concrete pain examples given',
    'Who suffers identified',
    'Evidence or observation provided',
  ],
  3: [
    'Process step described',
    'Before state explained',
    'One baseline metric included',
  ],
  4: [
    'Concrete work/behavior change described (no tech jargon)',
    'What reduces or removes stated',
    'What replaces stated',
    'Owner identified',
  ],
  5: [
    'What is delivered described',
    'User-visible flow (before/during/after) explained',
    'MVP defined',
  ],
  6: [
    'Output present',
    'Outcome present',
    'Impact present',
    'Metric included',
    'Time horizon stated',
  ],
  7: [
    'Benefits range estimated',
    'Costs range estimated',
    'Top 3 assumptions listed',
  ],
  8: [
    '0–30 day plan described (early results/signals)',
    '30–90 day implementation plan described (validation evidence for next funding phase)',
    'Owner/roles mentioned',
  ],
  9: [
    'Scaling logic explained',
    'What is reusable stated',
    'Shared capabilities (data/APIs/identity) yes/no answered',
  ],
  10: [
    '3 major risks listed',
    'What to validate next stated',
    'Clear next ask defined',
  ],
};

// ============================================================================
// LANGUAGE LABELS (for UI)
// ============================================================================
export const LANGUAGES = {
  fi: 'Suomi',
  sv: 'Svenska',
} as const;

export type Language = keyof typeof LANGUAGES;

export const DEFAULT_LANGUAGE: Language = 'fi';

// ============================================================================
// KEY SLIDES FOR NARRATIVE PARAGRAPHS
// ============================================================================
// These slides will show the user's verbatim input as narrative paragraphs
export const KEY_SLIDES_FOR_NARRATIVE = [1, 2, 5, 6, 7, 8, 10] as const;

// ============================================================================
// UI TEXTS (minimal, for prompts/buttons)
// ============================================================================
export const UI_TEXTS = {
  fi: {
    writeInOwnWords: 'Kirjoita omin sanoin',
    minCharacters: 100,
    maxCharacters: 500,
    characterCount: 'merkkiä',
    tooShort: 'Vähintään 100 merkkiä',
    tooLong: 'Enintään 500 merkkiä',
    submit: 'Lähetä',
    loading: 'Ladataan...',
    revisePrompt: 'Paranna vastaustasi alla olevien ohjeiden mukaan:',
    slideComplete: 'Slide valmis!',
    deckComplete: 'Deck valmis!',
    copyDeck: 'Kopioi deck JSON',
    copied: 'Kopioitu!',
    startNew: 'Aloita uusi sessio',
    organisationName: 'Organisaation nimi',
    ideaRaw: 'Ideasi (3–8 riviä)',
    optionalContext: 'Lisäkonteksti (valinnainen)',
    createSession: 'Aloita sparraus',
    grade: 'Arvosana',
    missing: 'Puuttuu',
    suggestions: 'Ehdotukset',
    currentSlide: 'Nykyinen slide',
    slideList: 'Slidet',
    // Slideshow & PDF download
    downloadPdf: 'Lataa PDF',
    downloading: 'Ladataan PDF...',
    previousSlide: 'Edellinen',
    nextSlide: 'Seuraava',
    slideOf: '/',
    // Lead capture form
    enterDetailsToDownload: 'Anna yhteystietosi ladataksesi deckin PDF-muodossa',
    contactName: 'Nimi',
    contactEmail: 'Sähköposti',
    contactPhone: 'Puhelinnumero',
    contactOrganisation: 'Organisaatio',
    submitDetails: 'Lähetä ja lataa PDF',
    submittingDetails: 'Tallennetaan...',
    detailsSaved: 'Tiedot tallennettu!',
    namePlaceholder: 'Etunimi Sukunimi',
    emailPlaceholder: 'nimi@organisaatio.fi',
    phonePlaceholder: '+358 40 123 4567',
    organisationPlaceholder: 'Organisaation nimi',
    invalidEmail: 'Tarkista sähköpostiosoite',
    invalidPhone: 'Tarkista puhelinnumero',
    requiredField: 'Pakollinen kenttä',
    core: 'Ydinviesti',
    keyMetric: 'Avainmittari',
    baseline: 'Lähtötaso',
    target: 'Tavoite',
    timeHorizon: 'Aikajänne',
    confidence: 'Varmuus',
    notes: 'Huomiot',
    // Explanation artifacts (guided flow)
    howAiWorked: 'Miten tekoäly työskenteli',
    aiTimeline: 'Vaiheet',
    aiChecklist: 'Tarkistuslista',
    aiRationale: 'Yhteenveto',
    aiDiff: 'Mitä muuttui',
    aiStepValidate: 'Tarkistus (validointi)',
    aiStepUpdate: 'Sisällön päivitys',
    aiStepSave: 'Tallennus',
    aiStepAsk: 'Seuraava kysymys',
    aiBefore: 'Ennen',
    aiAfter: 'Jälkeen',
    currentContent: 'Nykyinen sisältö',
    bulletsLabel: 'Pääkohdat',
    pleaseCondenseAnswer: 'Kiteytä vastausta',
    // Narrative paragraphs (done state)
    narrativeLabel: 'Kuvaus omin sanoin',
    // Validation panel
    coachFeedback: 'Sparraajan palaute',
    tipsHeader: 'Vinkkejä parantamiseen',
    stillMissing: 'Puuttuu vielä',
    gradeExcellent: 'Erinomainen',
    gradeGood: 'Hyvä',
    gradeSatisfactory: 'Riittävä',
    gradePoor: 'Puutteellinen',
    // Landing hero
    landingHero: {
      headline: 'Kirkasta ideasi IdeaSparraajalla',
      subhead: 'Älykäs sparraaja auttaa strukturoimaan idean ytimen, vaikutuksen ja toteutettavuuden vastaamaan Sitran odotuksia.',
      cta: 'Aloita sparraus',
      stage1: {
        headline: 'Alussa voi olla sekavaa. Se on ok.',
        copy: 'Karkea idea riittää. Sparraaja kulkee kanssasi, kysyy olennaisen ja auttaa kiteyttämään idean eteenpäin.',
        micro: 'Tarvitset vain raakatekstiä ideastasi',
      },
      stage2: {
        headline: 'Tuottavuuden kasvua',
        copy: 'Tehdään yhdessä julkisen sektorin tuottavuudesta mitattavaa ja skaalautuvaa.',
        micro: 'IdeaSparraaja auttaa miettimään mittareita',
      },
      stage3: {
        headline: 'Yksi slide kerrallaan. Eteenpäin.',
        copy: 'Vastaa omin sanoin. Työkalu arvioi jokaisen sliden ja kertoo, mitä parantaa — kunnes tulos on erinomainen',
        micro: 'Riittävä → Hyvä → Erinomainen',
      },
      stage4: {
        headline: 'Idea Deck, jonka voit ladata itsellesi.',
        copy: 'Lopputuloksena tiivis pitch deck itse hakemuksen valmisteluun: hyödyt, kustannukset, oletukset, suunnitelma ja selkeä seuraava pyyntö.',
      },
    },
    // Generating loader
    generatingLoader: {
      prefix: 'Luodaan esityksen runkoa:',
    },
  },
  sv: {
    writeInOwnWords: 'Skriv med egna ord',
    minCharacters: 100,
    maxCharacters: 500,
    characterCount: 'tecken',
    tooShort: 'Minst 100 tecken',
    tooLong: 'Högst 500 tecken',
    submit: 'Skicka',
    loading: 'Laddar...',
    revisePrompt: 'Förbättra ditt svar enligt instruktionerna nedan:',
    slideComplete: 'Slide klar!',
    deckComplete: 'Deck klar!',
    copyDeck: 'Kopiera deck JSON',
    copied: 'Kopierad!',
    startNew: 'Starta en ny session',
    organisationName: 'Organisationens namn',
    ideaRaw: 'Din idé (3–8 rader)',
    optionalContext: 'Ytterligare kontext (valfritt)',
    createSession: 'Starta sparring',
    grade: 'Betyg',
    missing: 'Saknas',
    suggestions: 'Förslag',
    currentSlide: 'Aktuell slide',
    slideList: 'Slides',
    // Slideshow & PDF download
    downloadPdf: 'Ladda ner PDF',
    downloading: 'Laddar PDF...',
    previousSlide: 'Föregående',
    nextSlide: 'Nästa',
    slideOf: '/',
    // Lead capture form
    enterDetailsToDownload: 'Ange dina kontaktuppgifter för att ladda ner din deck som PDF',
    contactName: 'Namn',
    contactEmail: 'E-post',
    contactPhone: 'Telefonnummer',
    contactOrganisation: 'Organisation',
    submitDetails: 'Skicka och ladda ner PDF',
    submittingDetails: 'Sparar...',
    detailsSaved: 'Uppgifter sparade!',
    namePlaceholder: 'Förnamn Efternamn',
    emailPlaceholder: 'namn@organisation.se',
    phonePlaceholder: '+46 70 123 4567',
    organisationPlaceholder: 'Organisationens namn',
    invalidEmail: 'Kontrollera e-postadressen',
    invalidPhone: 'Kontrollera telefonnumret',
    requiredField: 'Obligatoriskt fält',
    core: 'Kärnbudskap',
    keyMetric: 'Nyckeltal',
    baseline: 'Utgångsläge',
    target: 'Mål',
    timeHorizon: 'Tidshorisont',
    confidence: 'Säkerhet',
    notes: 'Anteckningar',
    // Explanation artifacts (guided flow)
    howAiWorked: 'Hur AI:n arbetade',
    aiTimeline: 'Steg',
    aiChecklist: 'Checklista',
    aiRationale: 'Sammanfattning',
    aiDiff: 'Vad ändrades',
    aiStepValidate: 'Kontroll (validering)',
    aiStepUpdate: 'Uppdatering av innehåll',
    aiStepSave: 'Sparande',
    aiStepAsk: 'Nästa fråga',
    aiBefore: 'Före',
    aiAfter: 'Efter',
    currentContent: 'Nuvarande innehåll',
    bulletsLabel: 'Punkter',
    pleaseCondenseAnswer: 'Kondensera svaret',
    // Narrative paragraphs (done state)
    narrativeLabel: 'Beskrivning med egna ord',
    // Validation panel
    coachFeedback: 'Sparrarens feedback',
    tipsHeader: 'Tips för förbättring',
    stillMissing: 'Saknas fortfarande',
    gradeExcellent: 'Utmärkt',
    gradeGood: 'Bra',
    gradeSatisfactory: 'Tillräcklig',
    gradePoor: 'Dålig',
    // Landing hero
    landingHero: {
      headline: 'Förtydliga din idé med IdeaSparraaja',
      subhead: 'En smart sparrare hjälper dig strukturera idéns kärna, påverkan och genomförbarhet för att motsvara Sitras förväntningar.',
      cta: 'Starta sparring',
      stage1: {
        headline: 'I början kan det vara rörigt. Det är okej.',
        copy: 'En grov idé räcker. Sparraren följer med dig, ställer de rätta frågorna och hjälper dig förtydliga idén framåt.',
        micro: 'Du behöver bara råtext om din idé',
      },
      stage2: {
        headline: 'Produktivitetstillväxt',
        copy: 'Låt oss tillsammans göra den offentliga sektorns produktivitet mätbar och skalbar.',
        micro: 'IdeaSparraaja hjälper dig tänka på mätetal',
      },
      stage3: {
        headline: 'En slide i taget. Framåt.',
        copy: 'Svara med egna ord. Verktyget bedömer varje slide och berättar vad som kan förbättras — tills resultatet är utmärkt.',
        micro: 'Tillräcklig → Bra → Utmärkt',
      },
      stage4: {
        headline: 'En deck du kan ladda ner som PDF.',
        copy: 'Slutresultatet är en kompakt pitch deck för att förbereda själva ansökan: fördelar, kostnader, antaganden, plan och en tydlig nästa begäran.',
      },
    },
    // Generating loader
    generatingLoader: {
      prefix: 'Skapar presentationsramverk:',
    },
  },
} as const;

// ============================================================================
// MISSING CODE LABELS (human-readable translations)
// ============================================================================
// These are short, lowercase labels for inline display as footnotes
export const MISSING_CODE_LABELS = {
  fi: {
    CORE_NOT_ONE_SENTENCE: 'ydinviesti ei ole yksi lause',
    BULLETS_TOO_MANY: 'liikaa luettelomerkkejä',
    BULLETS_TOO_FEW: 'liian vähän luettelomerkkejä',
    METRIC_MISSING: 'mittari puuttuu',
    METRIC_NOT_CONCRETE: 'mittari ei ole konkreettinen',
    BASELINE_MISSING: 'lähtötaso puuttuu',
    TARGET_MISSING: 'tavoite puuttuu',
    CONFIDENCE_MISSING: 'varmuusaste puuttuu',
    SCOPE_UNCLEAR: 'laajuus epäselvä',
    TARGET_GROUP_MISSING: 'kohderyhmä puuttuu',
    PROMISE_MISSING: 'lupaus puuttuu',
    WHY_NOW_MISSING: 'miksi nyt puuttuu',
    PROBLEM_NOT_CONCRETE: 'ongelma ei ole konkreettinen',
    EVIDENCE_MISSING: 'todisteet puuttuvat',
    PROCESS_STEP_MISSING: 'prosessivaihe puuttuu',
    BEFORE_STATE_MISSING: 'alkutila puuttuu',
    CHANGE_NOT_DESCRIBED: 'muutosta ei ole kuvattu',
    OWNER_MISSING: 'omistaja puuttuu',
    MVP_MISSING: 'MVP puuttuu',
    USER_FLOW_MISSING: 'käyttäjäpolku puuttuu',
    IMPACT_CHAIN_BROKEN: 'vaikutusketju katkennut',
    BENEFITS_MISSING: 'hyödyt puuttuvat',
    COSTS_MISSING: 'kustannukset puuttuvat',
    ASSUMPTIONS_MISSING: 'oletukset puuttuvat',
    PLAN_0_30_MISSING: '0–30 päivän suunnitelma puuttuu',
    PLAN_30_90_MISSING: '30–90 päivän toteutussuunnitelma puuttuu',
    PLAN_31_60_MISSING: '31–60 päivän suunnitelma puuttuu',
    PLAN_61_90_MISSING: '61–90 päivän suunnitelma puuttuu',
    SCALING_LOGIC_MISSING: 'skaalauslogiikka puuttuu',
    SHARED_CAPABILITIES_MISSING: 'jaetut kyvykkyydet puuttuvat',
    RISKS_MISSING: 'riskit puuttuvat',
    NEXT_ASK_MISSING: 'seuraava pyyntö puuttuu',
    HYPE_LANGUAGE: 'liian markkinointihenkistä kieltä',
  },
  sv: {
    CORE_NOT_ONE_SENTENCE: 'kärnbudskapet är inte en mening',
    BULLETS_TOO_MANY: 'för många punkter',
    BULLETS_TOO_FEW: 'för få punkter',
    METRIC_MISSING: 'mätetal saknas',
    METRIC_NOT_CONCRETE: 'mätetal är inte konkret',
    BASELINE_MISSING: 'utgångsläge saknas',
    TARGET_MISSING: 'mål saknas',
    CONFIDENCE_MISSING: 'säkerhetsnivå saknas',
    SCOPE_UNCLEAR: 'omfattning otydlig',
    TARGET_GROUP_MISSING: 'målgrupp saknas',
    PROMISE_MISSING: 'löfte saknas',
    WHY_NOW_MISSING: 'varför nu saknas',
    PROBLEM_NOT_CONCRETE: 'problem är inte konkret',
    EVIDENCE_MISSING: 'bevis saknas',
    PROCESS_STEP_MISSING: 'processsteg saknas',
    BEFORE_STATE_MISSING: 'utgångsläge saknas',
    CHANGE_NOT_DESCRIBED: 'förändring inte beskriven',
    OWNER_MISSING: 'ägare saknas',
    MVP_MISSING: 'MVP saknas',
    USER_FLOW_MISSING: 'användarflöde saknas',
    IMPACT_CHAIN_BROKEN: 'påverkanskedja bruten',
    BENEFITS_MISSING: 'fördelar saknas',
    COSTS_MISSING: 'kostnader saknas',
    ASSUMPTIONS_MISSING: 'antaganden saknas',
    PLAN_0_30_MISSING: '0–30 dagars plan saknas',
    PLAN_30_90_MISSING: '30–90 dagars genomförandeplan saknas',
    PLAN_31_60_MISSING: '31–60 dagars plan saknas',
    PLAN_61_90_MISSING: '61–90 dagars plan saknas',
    SCALING_LOGIC_MISSING: 'skalningslogik saknas',
    SHARED_CAPABILITIES_MISSING: 'delade förmågor saknas',
    RISKS_MISSING: 'risker saknas',
    NEXT_ASK_MISSING: 'nästa begäran saknas',
    HYPE_LANGUAGE: 'för marknadsförande språk',
  },
} as const;
