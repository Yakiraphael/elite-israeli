import { useTranslation } from './LanguagesContext';
import he from './dictionaries/home_he';

const DICTS = { he };

// וו ייעודי למחרוזות דף הבית — מחזיר אובייקט מובנה לפי סקציות רכיבים.
// שימוש: const { hero, mission } = useHomeStrings();
export function useHomeStrings() {
  const { lang } = useTranslation();
  return DICTS[lang] || DICTS.he;
}