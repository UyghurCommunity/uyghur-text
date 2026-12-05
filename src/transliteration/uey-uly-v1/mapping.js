// Modern UEY/ULY letter correspondences adapted from WarisWorks/uyghur-ocr.
// MIT attribution and upstream revision are recorded in ../NOTICE.md.
import { reverseMapping } from '../shared.js';

export const ARABIC_TO_LATIN = {
  'ا': 'a', 'ە': 'e', 'ب': 'b', 'پ': 'p', 'ت': 't', 'ج': 'j', 'چ': 'ch',
  'خ': 'x', 'د': 'd', 'ر': 'r', 'ز': 'z', 'ژ': 'zh', 'س': 's', 'ش': 'sh',
  'غ': 'gh', 'ف': 'f', 'ق': 'q', 'ك': 'k', 'گ': 'g', 'ڭ': 'ng', 'ل': 'l',
  'م': 'm', 'ن': 'n', 'ھ': 'h', 'و': 'o', 'ۇ': 'u', 'ۆ': 'ö', 'ۈ': 'ü',
  'ۋ': 'w', 'ې': 'ë', 'ى': 'i', 'ي': 'y',
};

export const LATIN_TO_ARABIC = reverseMapping(ARABIC_TO_LATIN);
export const DIGRAPHS = new Set(['ch', 'gh', 'ng', 'sh', 'zh']);
