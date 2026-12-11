import { getDocument, pageDoc, reader } from './content';
import * as D from './defaults';

/**
 * The menu at the top of every page: its words are the home page document's
 * menu section (studio/schemaTypes/pages/home.ts), shared by every page as
 * the footer is, each falling back to its own (defaults.ts). `attrs` marks
 * the menu for the Studio's page editor: the section, held by the home page.
 */
export async function menuWords() {
  const { t } = reader(await getDocument('homePage'), D.homePage);
  // (shown on desktops only: tablets and phones open the side menu instead, data-cms-show for the Studio)
  return { t, attrs: { ...pageDoc('homePage'), 'data-page-field': 'menu', 'data-page-format': 'section', 'data-cms-show': 'desktop' } };
}
