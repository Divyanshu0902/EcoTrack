import batteriesImg from '../assets/categories/loose-batteries.jpg';
import cablesImg from '../assets/categories/cables-chargers.jpg';
import desktopsImg from '../assets/categories/desktops-towers.jpg';
import laptopsImg from '../assets/categories/laptops-notebooks.jpg';
import monitorsImg from '../assets/categories/monitors-tvs.jpg';
import printersImg from '../assets/categories/printers-scanners.jpg';
import smallElectronicsImg from '../assets/categories/small-appliances.jpg';
import mobileDevicesImg from '../assets/categories/smartphones-tablets.jpg';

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

/**
 * Returns the local optimized image asset for an ItemType slug, or null if unmapped.
 *
 * @param {string} slug
 * @returns {string | null}
 */
export function getCategoryImage(slug) {
  return CATEGORY_IMAGE_BY_SLUG[slug] || null;
}
