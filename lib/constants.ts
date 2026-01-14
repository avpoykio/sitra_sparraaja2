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
  'Delivery: 90-Day Plan',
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
    'Toteutus: 90 päivän suunnitelma',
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
    'Leverans: 90-dagars plan',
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
    '0–30 day plan described',
    '31–60 day plan described',
    '61–90 day plan described',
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
// UI TEXTS (minimal, for prompts/buttons)
// ============================================================================
export const UI_TEXTS = {
  fi: {
    writeInOwnWords: 'Kirjoita omin sanoin (3–8 riviä)',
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
  },
  sv: {
    writeInOwnWords: 'Skriv med egna ord (3–8 rader)',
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
  },
} as const;
