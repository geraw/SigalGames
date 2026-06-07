export const targetWords = [
  "שולחן", "ספרים", "עפרון", "מחברת", "טלפון", "כסאות", "תמונה", "תיקון", 
  "פיתוח", "גלידה", "חברים", "משפחה", "ילדים", "הורים", "אנשים", "עבודה", 
  "מחשבה", "רעיון", "סיפור", "שירים", "תרבות", "ספורט", "קפיצה", "שחייה", 
  "נסיעה", "מונית", "ספינה", "תלמיד", "מדעים", "כימיה", "אקלים", "סביבה", 
  "חרמון", "כינרת", "נתניה", "חולון", "רחובות", "עננים", "חמישה", "פשוטה", 
  "גדולה", "קטנים", "חדשים", "ישנים", "מהירה", "איטית", "אהבות", "מתנות", 
  "שרשרת", "טבעות", "כובעים", "שמלות", "חולצות", "גופייה", "מעילים", "כפפות", 
  "גרביים", "עוגיות", "עוגות", "לחמים", "גבינה", "ירקות", "תפוזים", "תפוחים", 
  "בננות", "אגסים", "ענבים", "אפרסק", "לימון", "קישוא", "גזרים", "סלטים", 
  "מרקים", "בשרים", "ביצים", "מיצים", "יינות", "בירות", "כוסות", "צלחות", 
  "סכינים", "מזלגות", "כפיות", "סירים", "תנורים", "שירות", "לקוחות", "מנהלים", 
  "עובדים", "פקידים", "מוכרים", "קונים", "חנויות", "קניון", "שטרות", "ארנקים", 
  "קופות", "כרטיס", "מנעול", "חצרות", "גינות", "פרחים", "ענפים", "ציפור", 
  "כלבים", "חתולים", "סוסים", "כבשים", "עיזים", "אפרוח", "נשרים", "יונים", 
  "נחשים", "דבורה", "קופים", "פילים", "אריות", "דובים", "זאבים", "שועלים", "נכדים"
];

// Helper to check if a word is a valid Hebrew word format
export function isValidHebrewWord(word) {
  if (word.length !== 5) return false;
  // Regex to ensure only Hebrew letters
  return /^[\u0590-\u05fe]{5}$/.test(word);
}

// Map standard letters to final letters if they are at the end of the word
export function normalizeHebrewWord(word) {
  // Hebrew final letters: ם, ן, ץ, ף, ך
  // Standard letters: מ, נ, צ, פ, כ
  const finalMap = {
    'מ': 'ם',
    'נ': 'ן',
    'צ': 'ץ',
    'פ': 'ף',
    'כ': 'ך'
  };
  
  let normalized = word.split('');
  const lastIndex = normalized.length - 1;
  if (finalMap[normalized[lastIndex]]) {
    normalized[lastIndex] = finalMap[normalized[lastIndex]];
  }
  
  // Also reverse map for comparison if user typed a final letter in the middle
  for (let i = 0; i < lastIndex; i++) {
    const reverseMap = {
      'ם': 'מ',
      'ן': 'נ',
      'ץ': 'צ',
      'ף': 'פ',
      'ך': 'כ'
    };
    if (reverseMap[normalized[i]]) {
      normalized[i] = reverseMap[normalized[i]];
    }
  }
  
  return normalized.join('');
}
