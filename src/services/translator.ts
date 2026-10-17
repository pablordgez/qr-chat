import type { TranslationLanguage } from '../types/chat.ts'

export const SUPPORTED_TRANSLATION_LANGUAGES: TranslationLanguage[] = [
  { code: 'es', name: 'Español', nativeName: 'Español', flag: '🇪🇸' },
  { code: 'en', name: 'English', nativeName: 'English', flag: '🇬🇧' },
  { code: 'fr', name: 'French', nativeName: 'Français', flag: '🇫🇷' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', flag: '🇩🇪' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', flag: '🇮🇹' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', flag: '🇵🇹' },
]

export interface TranslationResult {
  translatedText: string
  sourceLang: string
  targetLang: string
  method: 'native-ai' | 'offline-engine'
}

// Common conversational phrases indexed by concept across languages
const PHRASEBOOK: Record<string, Record<string, string>> = {
  // Greetings & basic courtesy
  hello: {
    es: 'Hola',
    en: 'Hello',
    fr: 'Bonjour',
    de: 'Hallo',
    it: 'Ciao',
    pt: 'Olá',
  },
  good_morning: {
    es: 'Buenos días',
    en: 'Good morning',
    fr: 'Bonjour',
    de: 'Guten Morgen',
    it: 'Buongiorno',
    pt: 'Bom dia',
  },
  good_afternoon: {
    es: 'Buenas tardes',
    en: 'Good afternoon',
    fr: 'Bon après-midi',
    de: 'Guten Tag',
    it: 'Buon pomeriggio',
    pt: 'Boa tarde',
  },
  good_night: {
    es: 'Buenas noches',
    en: 'Good night',
    fr: 'Bonne nuit',
    de: 'Gute Nacht',
    it: 'Buonanotte',
    pt: 'Boa noite',
  },
  how_are_you: {
    es: '¿Cómo estás?',
    en: 'How are you?',
    fr: 'Comment allez-vous ?',
    de: 'Wie geht es dir?',
    it: 'Come stai?',
    pt: 'Como vai?',
  },
  im_fine_thanks: {
    es: 'Estoy bien, gracias',
    en: "I'm fine, thanks",
    fr: 'Je vais bien, merci',
    de: 'Mir geht es gut, danke',
    it: 'Sto bene, grazie',
    pt: 'Estou bem, obrigado',
  },
  thank_you: {
    es: 'Gracias',
    en: 'Thank you',
    fr: 'Merci',
    de: 'Danke',
    it: 'Grazie',
    pt: 'Obrigado',
  },
  thank_you_very_much: {
    es: 'Muchas gracias',
    en: 'Thank you very much',
    fr: 'Merci beaucoup',
    de: 'Vielen Dank',
    it: 'Molte grazie',
    pt: 'Muito obrigado',
  },
  please: {
    es: 'Por favor',
    en: 'Please',
    fr: "S'il vous plaît",
    de: 'Bitte',
    it: 'Per favore',
    pt: 'Por favor',
  },
  you_are_welcome: {
    es: 'De nada',
    en: "You're welcome",
    fr: 'De rien',
    de: 'Gern geschehen',
    it: 'Prego',
    pt: 'De nada',
  },
  yes: {
    es: 'Sí',
    en: 'Yes',
    fr: 'Oui',
    de: 'Ja',
    it: 'Sì',
    pt: 'Sim',
  },
  no: {
    es: 'No',
    en: 'No',
    fr: 'Non',
    de: 'Nein',
    it: 'No',
    pt: 'Não',
  },
  maybe: {
    es: 'Quizás',
    en: 'Maybe',
    fr: 'Peut-être',
    de: 'Vielleicht',
    it: 'Forse',
    pt: 'Talvez',
  },
  goodbye: {
    es: 'Adiós',
    en: 'Goodbye',
    fr: 'Au revoir',
    de: 'Auf Wiedersehen',
    it: 'Arrivederci',
    pt: 'Adeus',
  },
  see_you_later: {
    es: 'Hasta luego',
    en: 'See you later',
    fr: 'À plus tard',
    de: 'Bis später',
    it: 'A dopo',
    pt: 'Até logo',
  },

  // Accessibility & Deaf communication specifics
  i_cannot_hear: {
    es: 'No puedo oír, por favor escribe aquí',
    en: 'I cannot hear, please write here',
    fr: 'Je ne peux pas entendre, veuillez écrire ici',
    de: 'Ich kann nicht hören, bitte schreiben Sie hier',
    it: 'Non riesco a sentire, per favore scrivi qui',
    pt: 'Não consigo ouvir, por favor escreva aqui',
  },
  i_am_deaf: {
    es: 'Soy sordo / con discapacidad auditiva',
    en: 'I am deaf / hard of hearing',
    fr: 'Je suis sourd / malentendant',
    de: 'Ich bin gehörlos / schwerhörig',
    it: 'Sono sordo / non udente',
    pt: 'Sou surdo / deficiente auditivo',
  },
  please_write_down: {
    es: 'Por favor, escribe lo que quieres decir',
    en: 'Please write down what you want to say',
    fr: 'Veuillez écrire ce que vous voulez dire',
    de: 'Bitte schreiben Sie auf, was Sie sagen möchten',
    it: 'Per favore scrivi quello che vuoi dire',
    pt: 'Por favor, escreva o que deseja dizer',
  },
  one_moment_please: {
    es: 'Un momento, por favor',
    en: 'One moment, please',
    fr: "Un moment, s'il vous plaît",
    de: 'Einen Moment bitte',
    it: 'Un momento per favore',
    pt: 'Um momento, por favor',
  },

  // Essential questions & needs
  how_much_is_it: {
    es: '¿Cuánto cuesta?',
    en: 'How much is it?',
    fr: 'Combien ça coûte ?',
    de: 'Wie viel kostet das?',
    it: 'Quanto costa?',
    pt: 'Quanto custa?',
  },
  where_is_bathroom: {
    es: '¿Dónde está el baño?',
    en: 'Where is the bathroom?',
    fr: 'Où sont les toilettes ?',
    de: 'Wo ist die Toilette?',
    it: "Dov'è il bagno?",
    pt: 'Onde fica o banheiro?',
  },
  can_you_help_me: {
    es: '¿Me puedes ayudar?',
    en: 'Can you help me?',
    fr: "Pouvez-vous m'aider ?",
    de: 'Können Sie mir helfen?',
    it: 'Puoi aiutarmi?',
    pt: 'Pode me ajudar?',
  },
  i_dont_understand: {
    es: 'No entiendo',
    en: "I don't understand",
    fr: 'Je ne comprends pas',
    de: 'Ich verstehe nicht',
    it: 'Non capisco',
    pt: 'Não entendo',
  },
  do_you_speak_english: {
    es: '¿Hablas inglés?',
    en: 'Do you speak English?',
    fr: 'Parlez-vous anglais ?',
    de: 'Sprechen Sie Englisch?',
    it: 'Parli inglese?',
    pt: 'Você fala inglês?',
  },
  do_you_speak_spanish: {
    es: '¿Hablas español?',
    en: 'Do you speak Spanish?',
    fr: 'Parlez-vous espagnol ?',
    de: 'Sprechen Sie Spanisch?',
    it: 'Parli spagnolo?',
    pt: 'Você fala espanhol?',
  },
  where_is: {
    es: '¿Dónde está?',
    en: 'Where is it?',
    fr: 'Où est-ce ?',
    de: 'Wo ist es?',
    it: "Dov'è?",
    pt: 'Onde está?',
  },
  what_is_your_name: {
    es: '¿Cómo te llamas?',
    en: 'What is your name?',
    fr: 'Comment vous appelez-vous ?',
    de: 'Wie heißen Sie?',
    it: 'Come ti chiami?',
    pt: 'Como você se chama?',
  },
  my_name_is: {
    es: 'Mi nombre es',
    en: 'My name is',
    fr: "Je m'appelle",
    de: 'Mein Name ist',
    it: 'Il mio nome è',
    pt: 'Meu nome é',
  },
  nice_to_meet_you: {
    es: 'Mucho gusto',
    en: 'Nice to meet you',
    fr: 'Ravi de vous rencontrer',
    de: 'Schön, Sie kennenzulernen',
    it: 'Piacere di conoscerti',
    pt: 'Prazer em conhecê-lo',
  },
  i_need_a_doctor: {
    es: 'Necesito un médico',
    en: 'I need a doctor',
    fr: "J'ai besoin d'un médecin",
    de: 'Ich brauche einen Arzt',
    it: 'Ho bisogno di un dottore',
    pt: 'Preciso de um médico',
  },
  call_an_ambulance: {
    es: 'Llama a una ambulancia',
    en: 'Call an ambulance',
    fr: 'Appelez une ambulance',
    de: 'Rufen Sie einen Krankenwagen',
    it: "Chiama un'ambulanza",
    pt: 'Chame uma ambulância',
  },
  its_an_emergency: {
    es: 'Es una emergencia',
    en: "It's an emergency",
    fr: "C'est une urgence",
    de: 'Es ist ein Notfall',
    it: "È un'emergenza",
    pt: 'É uma emergência',
  },
}

// Multilingual word-by-word lexicon for sentence translation
const LEXICON: Record<string, Record<string, string>> = {
  // Spanish to others
  hola: { en: 'hello', fr: 'bonjour', de: 'hallo', it: 'ciao', pt: 'olá' },
  gracias: { en: 'thanks', fr: 'merci', de: 'danke', it: 'grazie', pt: 'obrigado' },
  si: { en: 'yes', fr: 'oui', de: 'ja', it: 'sì', pt: 'sim' },
  sí: { en: 'yes', fr: 'oui', de: 'ja', it: 'sì', pt: 'sim' },
  no: { en: 'no', fr: 'non', de: 'nein', it: 'no', pt: 'não' },
  bien: { en: 'good', fr: 'bien', de: 'gut', it: 'bene', pt: 'bem' },
  mal: { en: 'bad', fr: 'mal', de: 'schlecht', it: 'male', pt: 'mal' },
  por: { en: 'for', fr: 'pour', de: 'für', it: 'per', pt: 'por' },
  favor: { en: 'please', fr: 'plaisir', de: 'bitte', it: 'favore', pt: 'favor' },
  donde: { en: 'where', fr: 'où', de: 'wo', it: 'dove', pt: 'onde' },
  dónde: { en: 'where', fr: 'où', de: 'wo', it: 'dove', pt: 'onde' },
  que: { en: 'what', fr: 'que', de: 'was', it: 'che', pt: 'que' },
  qué: { en: 'what', fr: 'que', de: 'was', it: 'che', pt: 'que' },
  cuando: { en: 'when', fr: 'quand', de: 'wann', it: 'quando', pt: 'quando' },
  cuándo: { en: 'when', fr: 'quand', de: 'wann', it: 'quando', pt: 'quando' },
  quien: { en: 'who', fr: 'qui', de: 'wer', it: 'chi', pt: 'quem' },
  quién: { en: 'who', fr: 'qui', de: 'wer', it: 'chi', pt: 'quem' },
  como: { en: 'how', fr: 'comment', de: 'wie', it: 'come', pt: 'como' },
  cómo: { en: 'how', fr: 'comment', de: 'wie', it: 'come', pt: 'como' },
  cuanto: { en: 'how much', fr: 'combien', de: 'wie viel', it: 'quanto', pt: 'quanto' },
  cuánto: { en: 'how much', fr: 'combien', de: 'wie viel', it: 'quanto', pt: 'quanto' },
  cuesta: { en: 'costs', fr: 'coûte', de: 'kostet', it: 'costa', pt: 'custa' },
  precio: { en: 'price', fr: 'prix', de: 'Preis', it: 'prezzo', pt: 'preço' },
  dinero: { en: 'money', fr: 'argent', de: 'Geld', it: 'denaro', pt: 'dinheiro' },
  ayuda: { en: 'help', fr: 'aide', de: 'Hilfe', it: 'aiuto', pt: 'ajuda' },
  baño: { en: 'bathroom', fr: 'toilettes', de: 'Toilette', it: 'bagno', pt: 'banheiro' },
  medico: { en: 'doctor', fr: 'médecin', de: 'Arzt', it: 'medico', pt: 'médico' },
  médico: { en: 'doctor', fr: 'médecin', de: 'Arzt', it: 'medico', pt: 'médico' },
  hospital: { en: 'hospital', fr: 'hôpital', de: 'Krankenhaus', it: 'ospedale', pt: 'hospital' },
  agua: { en: 'water', fr: 'eau', de: 'Wasser', it: 'acqua', pt: 'água' },
  comida: { en: 'food', fr: 'nourriture', de: 'Essen', it: 'cibo', pt: 'comida' },
  pan: { en: 'bread', fr: 'pain', de: 'Brot', it: 'pane', pt: 'pão' },
  cafe: { en: 'coffee', fr: 'café', de: 'Kaffee', it: 'caffè', pt: 'café' },
  café: { en: 'coffee', fr: 'café', de: 'Kaffee', it: 'caffè', pt: 'café' },
  cuenta: { en: 'bill', fr: 'addition', de: 'Rechnung', it: 'conto', pt: 'conta' },
  hotel: { en: 'hotel', fr: 'hôtel', de: 'Hotel', it: 'hotel', pt: 'hotel' },
  aeropuerto: { en: 'airport', fr: 'aéroport', de: 'Flughafen', it: 'aeroporto', pt: 'aeroporto' },
  estacion: { en: 'station', fr: 'gare', de: 'Bahnhof', it: 'stazione', pt: 'estação' },
  estación: { en: 'station', fr: 'gare', de: 'Bahnhof', it: 'stazione', pt: 'estação' },
  tren: { en: 'train', fr: 'train', de: 'Zug', it: 'treno', pt: 'trem' },
  autobus: { en: 'bus', fr: 'bus', de: 'Bus', it: 'autobus', pt: 'ônibus' },
  autobús: { en: 'bus', fr: 'bus', de: 'Bus', it: 'autobus', pt: 'ônibus' },
  taxi: { en: 'taxi', fr: 'taxi', de: 'Taxi', it: 'taxi', pt: 'táxi' },
  calle: { en: 'street', fr: 'rue', de: 'Straße', it: 'strada', pt: 'rua' },
  casa: { en: 'house', fr: 'maison', de: 'Haus', it: 'casa', pt: 'casa' },
  habitacion: { en: 'room', fr: 'chambre', de: 'Zimmer', it: 'camera', pt: 'quarto' },
  habitación: { en: 'room', fr: 'chambre', de: 'Zimmer', it: 'camera', pt: 'quarto' },
  amigo: { en: 'friend', fr: 'ami', de: 'Freund', it: 'amico', pt: 'amigo' },
  amiga: { en: 'friend', fr: 'amie', de: 'Freundin', it: 'amica', pt: 'amiga' },
  sordo: { en: 'deaf', fr: 'sourd', de: 'gehörlos', it: 'sordo', pt: 'surdo' },
  sorda: { en: 'deaf', fr: 'sourde', de: 'gehörlos', it: 'sorda', pt: 'surda' },
  escribir: { en: 'write', fr: 'écrire', de: 'schreiben', it: 'scrivere', pt: 'escrever' },
  escribe: { en: 'write', fr: 'écris', de: 'schreib', it: 'scrivi', pt: 'escreva' },
  leer: { en: 'read', fr: 'lire', de: 'lesen', it: 'leggere', pt: 'ler' },
  leo: { en: 'I read', fr: 'je lis', de: 'ich lese', it: 'leggo', pt: 'leio' },
  entiendo: { en: 'I understand', fr: 'je comprends', de: 'ich verstehe', it: 'capisco', pt: 'entendo' },
  comprendo: { en: 'I understand', fr: 'je comprends', de: 'ich verstehe', it: 'capisco', pt: 'compreendo' },
  necesito: { en: 'I need', fr: "j'ai besoin", de: 'ich brauche', it: 'ho bisogno', pt: 'preciso' },
  quiero: { en: 'I want', fr: 'je veux', de: 'ich möchte', it: 'voglio', pt: 'quero' },
  tengo: { en: 'I have', fr: "j'ai", de: 'ich habe', it: 'ho', pt: 'tenho' },
  estoy: { en: 'I am', fr: 'je suis', de: 'ich bin', it: 'sono', pt: 'estou' },
  soy: { en: 'I am', fr: 'je suis', de: 'ich bin', it: 'sono', pt: 'sou' },
  eres: { en: 'you are', fr: 'tu es', de: 'du bist', it: 'sei', pt: 'você é' },
  esta: { en: 'is', fr: 'est', de: 'ist', it: 'è', pt: 'está' },
  está: { en: 'is', fr: 'est', de: 'ist', it: 'è', pt: 'está' },
  es: { en: 'is', fr: 'est', de: 'ist', it: 'è', pt: 'é' },
  aqui: { en: 'here', fr: 'ici', de: 'hier', it: 'qui', pt: 'aqui' },
  aquí: { en: 'here', fr: 'ici', de: 'hier', it: 'qui', pt: 'aqui' },
  alli: { en: 'there', fr: 'là', de: 'dort', it: 'lì', pt: 'lá' },
  allí: { en: 'there', fr: 'là', de: 'dort', it: 'lì', pt: 'lá' },
  ahora: { en: 'now', fr: 'maintenant', de: 'jetzt', it: 'ora', pt: 'agora' },
  despues: { en: 'later', fr: 'plus tard', de: 'später', it: 'dopo', pt: 'depois' },
  después: { en: 'later', fr: 'plus tard', de: 'später', it: 'dopo', pt: 'depois' },
  hoy: { en: 'today', fr: "aujourd'hui", de: 'heute', it: 'oggi', pt: 'hoje' },
  mañana: { en: 'tomorrow', fr: 'demain', de: 'morgen', it: 'domani', pt: 'amanhã' },

  // English to others
  hello_en: { es: 'hola', fr: 'bonjour', de: 'hallo', it: 'ciao', pt: 'olá' },
  hi: { es: 'hola', fr: 'salut', de: 'hallo', it: 'ciao', pt: 'oi' },
  thanks: { es: 'gracias', fr: 'merci', de: 'danke', it: 'grazie', pt: 'obrigado' },
  thank: { es: 'agradecer', fr: 'remercier', de: 'danken', it: 'ringraziare', pt: 'agradecer' },
  you: { es: 'tú', fr: 'vous', de: 'Sie', it: 'tu', pt: 'você' },
  good: { es: 'bueno', fr: 'bon', de: 'gut', it: 'buono', pt: 'bom' },
  bad: { es: 'malo', fr: 'mauvais', de: 'schlecht', it: 'cattivo', pt: 'mau' },
  where_en: { es: 'dónde', fr: 'où', de: 'wo', it: 'dove', pt: 'onde' },
  is: { es: 'es', fr: 'est', de: 'ist', it: 'è', pt: 'é' },
  the: { es: 'el/la', fr: 'le/la', de: 'der/die/das', it: 'il/la', pt: 'o/a' },
  bathroom_en: { es: 'baño', fr: 'toilettes', de: 'Toilette', it: 'bagno', pt: 'banheiro' },
  help_en: { es: 'ayuda', fr: 'aide', de: 'Hilfe', it: 'aiuto', pt: 'ajuda' },
  doctor_en: { es: 'médico', fr: 'médecin', de: 'Arzt', it: 'medico', pt: 'médico' },
  hospital_en: { es: 'hospital', fr: 'hôpital', de: 'Krankenhaus', it: 'ospedale', pt: 'hospital' },
  water_en: { es: 'agua', fr: 'eau', de: 'Wasser', it: 'acqua', pt: 'água' },
  food_en: { es: 'comida', fr: 'nourriture', de: 'Essen', it: 'cibo', pt: 'comida' },
  deaf_en: { es: 'sordo', fr: 'sourd', de: 'gehörlos', it: 'sordo', pt: 'surdo' },
  write_en: { es: 'escribir', fr: 'écrire', de: 'schreiben', it: 'scrivere', pt: 'escrever' },
  here_en: { es: 'aquí', fr: 'ici', de: 'hier', it: 'qui', pt: 'aqui' },
  understand: { es: 'entender', fr: 'comprendre', de: 'verstehen', it: 'capire', pt: 'entender' },
  need: { es: 'necesitar', fr: 'avoir besoin', de: 'brauchen', it: 'aver bisogno', pt: 'precisar' },
  want: { es: 'querer', fr: 'vouloir', de: 'wollen', it: 'volere', pt: 'querer' },
  bill_en: { es: 'cuenta', fr: 'addition', de: 'Rechnung', it: 'conto', pt: 'conta' },
  price_en: { es: 'precio', fr: 'prix', de: 'Preis', it: 'prezzo', pt: 'preço' },
}

/**
 * Normalizes text for matching phrases (removes leading/trailing punctuation and case).
 */
function cleanKey(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[¿?¡!.,:;]/g, '')
    .trim()
}

/**
 * Detects the language of a text snippet using phrasebook signatures and lexical matching.
 */
export function detectLanguage(text: string): string {
  const cleaned = cleanKey(text)
  if (!cleaned) return 'es'

  // 1. Check exact phrasebook matches first
  for (const phraseEntry of Object.values(PHRASEBOOK)) {
    for (const [lang, val] of Object.entries(phraseEntry)) {
      if (cleanKey(val) === cleaned) {
        return lang
      }
    }
  }

  // 2. Score by unique language indicator tokens
  const words = cleaned.split(/\s+/)
  const scores: Record<string, number> = { es: 0, en: 0, fr: 0, de: 0, it: 0, pt: 0 }

  const indicators: Record<string, string[]> = {
    es: ['hola', 'gracias', 'por', 'favor', 'dónde', 'donde', 'qué', 'que', 'cómo', 'como', 'estoy', 'tengo', 'baño', 'buenos', 'días', 'tardes', 'noches', 'sordo', 'sorda'],
    en: ['hello', 'hi', 'thanks', 'thank', 'you', 'please', 'where', 'what', 'how', 'good', 'morning', 'night', 'deaf', 'write', 'here', 'the', 'is', 'are', 'i', 'im'],
    fr: ['bonjour', 'merci', 'oui', 'non', 'comment', 'vous', 'je', 'suis', 'sourd', 'écrire', 'ici', 'où', 'est', 'les', 'toilettes', 'plaît'],
    de: ['hallo', 'danke', 'bitte', 'ja', 'nein', 'wie', 'geht', 'guten', 'morgen', 'tag', 'gehörlos', 'hier', 'schreiben', 'wo', 'ist'],
    it: ['ciao', 'grazie', 'per', 'favore', 'sì', 'dove', 'come', 'stai', 'buongiorno', 'sordo', 'scrivi', 'qui', 'bagno'],
    pt: ['olá', 'obrigado', 'obrigada', 'por', 'onde', 'como', 'vai', 'bom', 'dia', 'boa', 'tarde', 'surdo', 'escreva', 'aqui', 'banheiro'],
  }

  for (const w of words) {
    for (const [lang, list] of Object.entries(indicators)) {
      if (list.includes(w)) {
        scores[lang] = (scores[lang] || 0) + 1
      }
    }
  }

  let bestLang = 'es'
  let bestScore = 0
  for (const [lang, score] of Object.entries(scores)) {
    if (score > bestScore) {
      bestScore = score
      bestLang = lang
    }
  }

  return bestLang
}

/**
 * Attempts to translate using browser's experimental Native On-Device AI Translation API.
 * Available in modern Chromium / Chrome Built-in AI with Translator API.
 */
async function tryNativeBrowserAiTranslate(
  text: string,
  sourceLang: string,
  targetLang: string
): Promise<string | null> {
  if (typeof window === 'undefined') return null

  try {
    // Check Chrome / Chromium Web Translator API (self.translation or window.ai.translator)
    const win = window as any
    const translationApi = win.translation || win.ai?.translator

    if (translationApi) {
      if (typeof translationApi.createTranslator === 'function') {
        const translator = await translationApi.createTranslator({
          sourceLanguage: sourceLang,
          targetLanguage: targetLang,
        })
        if (translator && typeof translator.translate === 'function') {
          const res = await translator.translate(text)
          if (res) return res
        }
      } else if (typeof translationApi.create === 'function') {
        const translator = await translationApi.create({
          sourceLanguage: sourceLang,
          targetLanguage: targetLang,
        })
        if (translator && typeof translator.translate === 'function') {
          const res = await translator.translate(text)
          if (res) return res
        }
      }
    }
  } catch {
    // Native AI translation not available or model not ready
  }

  return null
}

/**
 * Universal on-device offline translation engine.
 * Matches full phrases or individual words with morphological alignment.
 */
function translateWithOfflineEngine(
  text: string,
  sourceLang: string,
  targetLang: string
): string {
  if (!text || sourceLang === targetLang) return text

  const cleaned = cleanKey(text)

  // 1. Check exact phrasebook match
  for (const phraseEntry of Object.values(PHRASEBOOK)) {
    const srcVal = phraseEntry[sourceLang]
    const tgtVal = phraseEntry[targetLang]
    if (srcVal && tgtVal && cleanKey(srcVal) === cleaned) {
      return tgtVal
    }
  }

  // 2. Check partial / substring phrase matches
  for (const phraseEntry of Object.values(PHRASEBOOK)) {
    const srcVal = phraseEntry[sourceLang]
    const tgtVal = phraseEntry[targetLang]
    if (srcVal && tgtVal && cleaned.includes(cleanKey(srcVal))) {
      const srcClean = cleanKey(srcVal)
      // If phrase is substantial, return target phrase
      if (srcClean.length >= 6) {
        return tgtVal
      }
    }
  }

  // 3. Word-by-word tokenized translation with dictionary & punctuation preservation
  const tokens = text.split(/(\s+|[.,!?:;¿¡]+)/)
  const translatedTokens = tokens.map((token) => {
    // Preserve whitespace and punctuation tokens
    if (/^\s+$/.test(token) || /^[.,!?:;¿¡]+$/.test(token)) {
      // Invert Spanish inverted question marks if target is not Spanish
      if ((token === '¿' || token === '¡') && targetLang !== 'es') {
        return ''
      }
      return token
    }

    const lower = token.toLowerCase()
    const isCapitalized = token.length > 0 && token[0] === token[0].toUpperCase()

    // Lookup in Lexicon
    let translatedWord: string | undefined

    // Direct lookup
    if (LEXICON[lower] && LEXICON[lower][targetLang]) {
      translatedWord = LEXICON[lower][targetLang]
    } else {
      // Cross-lookup in phrasebook single-word entries
      for (const phrase of Object.values(PHRASEBOOK)) {
        if (phrase[sourceLang] && cleanKey(phrase[sourceLang]) === lower && phrase[targetLang]) {
          translatedWord = phrase[targetLang]
          break
        }
      }
    }

    if (!translatedWord) {
      return token
    }

    if (isCapitalized && translatedWord.length > 0) {
      return translatedWord.charAt(0).toUpperCase() + translatedWord.slice(1)
    }

    return translatedWord
  })

  const result = translatedTokens.join('')
  return result.trim() || text
}

/**
 * Main translation entry point.
 * Prioritizes Chrome Built-in On-Device AI, falls back to the embedded zero-latency engine.
 */
export async function translateOnDevice(
  text: string,
  targetLang: string,
  sourceLang?: string
): Promise<TranslationResult> {
  const detectedSource = sourceLang || detectLanguage(text)

  if (detectedSource === targetLang || !text.trim()) {
    return {
      translatedText: text,
      sourceLang: detectedSource,
      targetLang,
      method: 'offline-engine',
    }
  }

  // 1. Try browser's native On-Device AI API
  const nativeResult = await tryNativeBrowserAiTranslate(text, detectedSource, targetLang)
  if (nativeResult) {
    return {
      translatedText: nativeResult,
      sourceLang: detectedSource,
      targetLang,
      method: 'native-ai',
    }
  }

  // 2. Use embedded client-side on-device engine
  const offlineResult = translateWithOfflineEngine(text, detectedSource, targetLang)
  return {
    translatedText: offlineResult,
    sourceLang: detectedSource,
    targetLang,
    method: 'offline-engine',
  }
}
