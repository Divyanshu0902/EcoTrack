import batteriesImg from '../assets/categories/loose-batteries.jpg';
import cablesImg from '../assets/categories/cables-chargers.jpg';
import desktopsImg from '../assets/categories/desktops-towers.jpg';
import laptopsImg from '../assets/categories/laptops-notebooks.jpg';
import monitorsImg from '../assets/categories/monitors-tvs.jpg';
import printersImg from '../assets/categories/printers-scanners.jpg';
import smallElectronicsImg from '../assets/categories/small-appliances.jpg';
import mobileDevicesImg from '../assets/categories/smartphones-tablets.jpg';

import batteriesLineImg from '../assets/categories-line/loose-batteries.svg';
import cablesLineImg from '../assets/categories-line/cables-chargers.svg';
import desktopsLineImg from '../assets/categories-line/desktops-towers.svg';
import laptopsLineImg from '../assets/categories-line/laptops-notebooks.svg';
import monitorsLineImg from '../assets/categories-line/monitors-tvs.svg';
import printersLineImg from '../assets/categories-line/printers-scanners.svg';
import smallElectronicsLineImg from '../assets/categories-line/small-appliances.svg';
import mobileDevicesLineImg from '../assets/categories-line/smartphones-tablets.svg';

const CATEGORY_IMAGE_BY_SLUG = {
  'loose-batteries': batteriesImg,
  'cables-chargers': cablesImg,
  'desktops-towers': desktopsImg,
  'laptops-notebooks': laptopsImg,
  'monitors-tvs': monitorsImg,
  'printers-scanners': printersImg,
  'small-appliances': smallElectronicsImg,
  'smartphones-tablets': mobileDevicesImg,
};

const CATEGORY_LINE_IMAGE_BY_SLUG = {
  'loose-batteries': batteriesLineImg,
  'cables-chargers': cablesLineImg,
  'desktops-towers': desktopsLineImg,
  'laptops-notebooks': laptopsLineImg,
  'monitors-tvs': monitorsLineImg,
  'printers-scanners': printersLineImg,
  'small-appliances': smallElectronicsLineImg,
  'smartphones-tablets': mobileDevicesLineImg,
};

/**
 * Returns the local optimized image asset for an ItemType slug, or null if unmapped.
 * Supports 'photo' (default, dark-studio photography for Guide) and 'line' (technical line art for Submit).
 *
 * @param {string} slug
 * @param {'photo' | 'line'} [variant='photo']
 * @returns {string | null}
 */
export function getCategoryImage(slug, variant = 'photo') {
  if (variant === 'line') {
    return CATEGORY_LINE_IMAGE_BY_SLUG[slug] || null;
  }
  return CATEGORY_IMAGE_BY_SLUG[slug] || null;
}
