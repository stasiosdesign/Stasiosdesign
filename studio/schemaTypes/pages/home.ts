import {defineType} from 'sanity'
import {HomeIcon} from '@sanity/icons/Home'
import {pageGroup, pageSection} from '@stasiosdesign/sanity-cms'
import {blocksField, lineField, linesField, textField} from '../shared/fields'

// The home page, section by section in the order it shows them, with the
// menu at the top of every page and the footer that ends every page but
// Let's Talk (both global: kept here, shown everywhere). A singleton with
// the fixed ID "homePage". Where the phone layout has its own wording, it
// has its own field ("on phones"); otherwise one field serves every
// layout. Every word on the page is a field (2026-12-11, the user's ask),
// the animated word-art included: its words are here, its animation (which
// words are struck through, the question marks) is the site's.
export const homePage = defineType({
  name: 'homePage',
  title: 'Home page',
  type: 'document',
  icon: HomeIcon,
  fields: [
    // The side menu and the tablet bar's button joined the menu on 2026-12-11 (they were the site's code)
    pageSection('menu', 'Menu', 'Where each link goes stays in the site’s code.', [
      pageGroup('bar', 'Top bar', [
        lineField('home', 'Link: Home'),
        lineField('work', 'Link: Work'),
        lineField('about', 'Link: About'),
        lineField('talk', 'Link: Talk'),
        lineField('contact', 'Button: Contact me'),
      ]),
      pageGroup('side', 'Side menu', [
        lineField('sideTitle', 'Heading'),
        lineField('sideHome', 'Link: Home'),
        lineField('sideWork', 'Link: Work'),
        lineField('sideAbout', 'Link: About'),
        lineField('sideTalk', 'Link: Let’s Talk'),
        lineField('socials', 'Heading: Socials'),
        lineField('instagram', 'Link: Instagram'),
        lineField('linkedin', 'Link: LinkedIn'),
        lineField('email', 'Link: Email', 'Uses the footer’s email address.'),
        lineField('behance', 'Link: Behance'),
      ]),
    ], {global: true}),
    // The hero has two versions (2026-12-11): one for desktops, one for tablets and phones, each in its group
    pageSection('hero', 'Hero', '', [
      pageGroup('desktop', 'Desktop', [
        lineField('line1', 'Heading 1'),
        lineField('line2', 'Heading 2'),
        lineField('line3', 'Heading 3'),
        lineField('viewWork', 'Button: View work'),
        textField('statement', 'Tagline', 'Put *asterisks* around the highlighted words.', 2),
        lineField('cornerLeft', 'Corner: left'),
        lineField('cornerRight', 'Corner: right'),
      ]),
      pageGroup('tablet', 'Tablet and phone', [
        linesField('tabletLines', 'Heading', ''),
        textField('tabletLead', 'Paragraph', undefined, 2),
        lineField('quoteButton', 'Button: Quote'),
        lineField('readMoreButton', 'Button: Read more'),
      ]),
    ]),
    pageSection('intro', 'Introduction', '', [
      linesField('lines', 'Large paragraph', ''),
      textField('button', 'Button: Round', 'Start a new line where it breaks.', 2),
    ]),
    pageSection('offer', 'Offer', '', [
      textField('text', 'Paragraph'),
      lineField('button', 'Button: Book a call'),
      textField('note', 'Small print', undefined, 2),
    ]),
    pageSection('recentWorks', 'Recent works', '', [lineField('heading', 'Heading')]),
    // A component (2026-12-11): the two case-study mockups move and react to the pointer, so the
    // section is chosen whole, on the page and in the layers, and its words are set in the panel.
    // Its pictures stay in the site's code (the site has no picture fields yet).
    pageSection(
      'showcase',
      'Case-study showcase',
      'The pictures stay in the site’s code.',
      [lineField('cursorLabel', 'Cursor label', 'Follows the pointer over the mockups.')],
      {component: true},
    ),
    pageSection('expectations', 'What to expect', '', [
      lineField('heading', 'Heading'),
      lineField('subheading', 'Subheading'),
      blocksField(
        'points',
        'Cards',
        '',
        [lineField('value', 'Large word'), lineField('label', 'Label')],
        'value',
      ),
      pageGroup('about', 'About card', [
        lineField('aboutIntro', 'Bold sentence'),
        textField('aboutText', 'Paragraph'),
        textField('aboutPhone', 'Paragraph (tablet and phone)', 'Replaces both on tablets and phones.', 4),
      ]),
      pageGroup('cleanCode', 'Clean Code card', [
        lineField('cleanCode', 'Heading'),
        lineField('cleanCodeButton', 'Button'),
      ]),
    ]),
    pageSection('design', 'Distinct design', '', [
      textField('text', 'Paragraph'),
      pageGroup('circle', 'Circle', [
        lineField('title', 'Heading'),
        lineField('subtitle', 'Subheading'),
        linesField('questions', 'Questions around it', 'Top, right, bottom, left.'),
      ]),
    ]),
    pageSection('copy', 'Copy that converts', '', [
      lineField('heading', 'Heading'),
      lineField('lead', 'Bold sentence'),
      textField('text', 'Paragraph'),
      textField('textPhone', 'Paragraph (tablet and phone)'),
      pageGroup('animation', 'Animated sentence', [
        lineField('animOpening', 'First line'),
        lineField('animCrossed1', 'Crossed out (1)'),
        lineField('animKept', 'Kept word'),
        lineField('animCrossed2', 'Crossed out (2)'),
        lineField('animCrossed3', 'Crossed out (3)'),
        lineField('animClosing', 'Last words'),
      ]),
    ]),
    pageSection('solutions', 'Frustrations and solutions', '', [
      lineField('crossedHeading', 'Heading: crossed out'),
      lineField('heading', 'Heading'),
      blocksField(
        'cards',
        'Cards',
        '',
        [
          lineField('titleCrossed', 'Title: crossed out'),
          lineField('titleFirst', 'Title: first words'),
          lineField('titleSecond', 'Title: last word', 'The question mark after it stays.'),
          lineField('subheading', 'Heading', 'The frustration.'),
          textField('text', 'Paragraph', 'The solution.', 3),
        ],
        'subheading',
      ),
      lineField('button', 'Button: Let’s talk'),
    ]),
    pageSection('process', 'The process', '', [
      lineField('heading', 'Heading'),
      blocksField(
        'steps',
        'Steps',
        '',
        [lineField('duration', 'Duration'), lineField('name', 'Heading'), textField('text', 'Paragraph')],
        'name',
      ),
    ]),
    pageSection('closing', 'Closing call', '', [
      lineField('tagline', 'Tagline'),
      lineField('heading', 'Heading'),
      lineField('button', 'Button: Book a call'),
    ]),
    // Global (2026-12-11): every page but Let's Talk shows this one footer, kept once, here
    pageSection('footer', 'Footer', 'Ends every page but Let’s Talk.', [
      lineField('heading', 'Heading'),
      lineField('contactButton', 'Button: Contact'),
      lineField('callButton', 'Button: Call'),
      lineField('instagram', 'Instagram handle'),
      lineField('linkedin', 'LinkedIn name'),
      lineField('email', 'Email address', 'The email links use it too.'),
      lineField('phone', 'Phone number', 'The phone links use it too.'),
      lineField('getInContact', 'Heading: Get in contact'),
      lineField('bookCall', 'Button: Book a call'),
      lineField('quoteButton', 'Button: Quote'),
      lineField('socials', 'Heading: Socials'),
    ], {global: true}),
  ],
  preview: {prepare: () => ({title: 'Home page'})},
})
