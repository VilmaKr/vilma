// The 31 letters of the Macedonian alphabet, for the alphabet page (src/pages/[lang]/alphabet.astro).
// Most example words come from lessons 1 and 2 of the Elena app. How each letter sounds is in
// src/locales/*.json ("alphabet.say"), because it is explained differently in each language.
// "meaning" has no Macedonian: the Macedonian page shows the word alone.

export const LETTERS = [
  { "upper": "А", "lower": "а", "latin": "a", "word": "аптека", "meaning": { "en": "pharmacy", "fr": "pharmacie", "it": "farmacia" } },
  { "upper": "Б", "lower": "б", "latin": "b", "word": "бурек", "meaning": { "en": "burek (savoury pie)", "fr": "burek (feuilleté salé)", "it": "burek (sfoglia salata)" } },
  { "upper": "В", "lower": "в", "latin": "v", "word": "вода", "meaning": { "en": "water", "fr": "eau", "it": "acqua" } },
  { "upper": "Г", "lower": "г", "latin": "g", "word": "град", "meaning": { "en": "city", "fr": "ville", "it": "città" } },
  { "upper": "Д", "lower": "д", "latin": "d", "word": "ден", "meaning": { "en": "day", "fr": "jour", "it": "giorno" } },
  { "upper": "Ѓ", "lower": "ѓ", "latin": "gj", "word": "ѓеврек", "meaning": { "en": "bread ring", "fr": "couronne de pain", "it": "ciambella di pane" } },
  { "upper": "Е", "lower": "е", "latin": "e", "word": "езеро", "meaning": { "en": "lake", "fr": "lac", "it": "lago" } },
  { "upper": "Ж", "lower": "ж", "latin": "ž", "word": "жаба", "meaning": { "en": "frog", "fr": "grenouille", "it": "rana" } },
  { "upper": "З", "lower": "з", "latin": "z", "word": "здраво", "meaning": { "en": "hello", "fr": "bonjour", "it": "ciao" } },
  { "upper": "Ѕ", "lower": "ѕ", "latin": "dz", "word": "ѕвезда", "meaning": { "en": "star", "fr": "étoile", "it": "stella" } },
  { "upper": "И", "lower": "и", "latin": "i", "word": "излез", "meaning": { "en": "exit", "fr": "sortie", "it": "uscita" } },
  { "upper": "Ј", "lower": "ј", "latin": "j", "word": "јаболко", "meaning": { "en": "apple", "fr": "pomme", "it": "mela" } },
  { "upper": "К", "lower": "к", "latin": "k", "word": "кафе", "meaning": { "en": "coffee", "fr": "café", "it": "caffè" } },
  { "upper": "Л", "lower": "л", "latin": "l", "word": "леб", "meaning": { "en": "bread", "fr": "pain", "it": "pane" } },
  { "upper": "Љ", "lower": "љ", "latin": "lj", "word": "љубов", "meaning": { "en": "love", "fr": "amour", "it": "amore" } },
  { "upper": "М", "lower": "м", "latin": "m", "word": "мама", "meaning": { "en": "mum", "fr": "maman", "it": "mamma" } },
  { "upper": "Н", "lower": "н", "latin": "n", "word": "нос", "meaning": { "en": "nose", "fr": "nez", "it": "naso" } },
  { "upper": "Њ", "lower": "њ", "latin": "nj", "word": "њива", "meaning": { "en": "field", "fr": "champ", "it": "campo" } },
  { "upper": "О", "lower": "о", "latin": "o", "word": "око", "meaning": { "en": "eye", "fr": "œil", "it": "occhio" } },
  { "upper": "П", "lower": "п", "latin": "p", "word": "пекара", "meaning": { "en": "bakery", "fr": "boulangerie", "it": "panetteria" } },
  { "upper": "Р", "lower": "р", "latin": "r", "word": "риба", "meaning": { "en": "fish", "fr": "poisson", "it": "pesce" } },
  { "upper": "С", "lower": "с", "latin": "s", "word": "сок", "meaning": { "en": "juice", "fr": "jus", "it": "succo" } },
  { "upper": "Т", "lower": "т", "latin": "t", "word": "такси", "meaning": { "en": "taxi", "fr": "taxi", "it": "taxi" } },
  { "upper": "Ќ", "lower": "ќ", "latin": "kj", "word": "ќерка", "meaning": { "en": "daughter", "fr": "fille", "it": "figlia" } },
  { "upper": "У", "lower": "у", "latin": "u", "word": "улица", "meaning": { "en": "street", "fr": "rue", "it": "strada" } },
  { "upper": "Ф", "lower": "ф", "latin": "f", "word": "фала", "meaning": { "en": "thanks", "fr": "merci", "it": "grazie" } },
  { "upper": "Х", "lower": "х", "latin": "h", "word": "хотел", "meaning": { "en": "hotel", "fr": "hôtel", "it": "albergo" } },
  { "upper": "Ц", "lower": "ц", "latin": "c", "word": "цвет", "meaning": { "en": "flower", "fr": "fleur", "it": "fiore" } },
  { "upper": "Ч", "lower": "ч", "latin": "č", "word": "чај", "meaning": { "en": "tea", "fr": "thé", "it": "tè" } },
  { "upper": "Џ", "lower": "џ", "latin": "dž", "word": "џеб", "meaning": { "en": "pocket", "fr": "poche", "it": "tasca" } },
  { "upper": "Ш", "lower": "ш", "latin": "š", "word": "шише", "meaning": { "en": "bottle", "fr": "bouteille", "it": "bottiglia" } }
];

// The letters explained under "What to watch out for" (their sounds are in "alphabet.say").
export const VOWELS = ["а", "е", "и", "о", "у"];
export const LOOKALIKES = ["в", "н", "р", "с", "х", "у", "ј"];
export const NEW_SOUNDS = ["ж", "ч", "ш", "ц", "џ", "ѕ", "љ", "њ", "ќ", "ѓ"];

export const letter = (lower: string) => LETTERS.find((l) => l.lower === lower)!;
