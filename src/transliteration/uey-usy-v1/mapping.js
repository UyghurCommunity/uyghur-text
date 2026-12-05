// Modern UEY/USY letter correspondences adapted from WarisWorks/uyghur-ocr.
// MIT attribution and upstream revision are recorded in ../NOTICE.md.
import { reverseMapping } from '../shared.js';

export const ARABIC_TO_CYRILLIC = {
  'ا': 'а', 'ە': 'ә', 'ب': 'б', 'پ': 'п', 'ت': 'т', 'ج': 'җ', 'چ': 'ч',
  'خ': 'х', 'د': 'д', 'ر': 'р', 'ز': 'з', 'ژ': 'ж', 'س': 'с', 'ش': 'ш',
  'غ': 'ғ', 'ف': 'ф', 'ق': 'қ', 'ك': 'к', 'گ': 'г', 'ڭ': 'ң', 'ل': 'л',
  'م': 'м', 'ن': 'н', 'ھ': 'һ', 'و': 'о', 'ۇ': 'у', 'ۆ': 'ө', 'ۈ': 'ү',
  'ۋ': 'в', 'ې': 'е', 'ى': 'и', 'ي': 'й',
};

export const CYRILLIC_TO_ARABIC = reverseMapping(ARABIC_TO_CYRILLIC);

export const CONTEXTUAL_TO_CYRILLIC = { 'يا': 'я', 'يۇ': 'ю' };
export const CONTEXTUAL_TO_ARABIC = reverseMapping(CONTEXTUAL_TO_CYRILLIC);
