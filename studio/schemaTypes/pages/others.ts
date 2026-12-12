import {defineType} from 'sanity'
import {CaseIcon} from '@sanity/icons/Case'
import {CommentIcon} from '@sanity/icons/Comment'
import {UserIcon} from '@sanity/icons/User'
import {pageSection} from '@stasiosdesign/sanity-cms'
import {lineField, textField} from '../shared/fields'

// The site's other fixed pages, one document each (ID = type). Each field
// is shown by the element of the same name on the page; empty, the page
// keeps its own words.

/** Work: the heading over the projects. The case studies' names and years in its list are each case study's own (List name, List year). */
export const workPage = defineType({
  name: 'workPage',
  title: 'Work page',
  type: 'document',
  icon: CaseIcon,
  fields: [
    pageSection('hero', 'Hero', '', [
      lineField('line1', 'Heading 1'),
      lineField('line2', 'Heading 2'),
    ]),
  ],
  preview: {prepare: () => ({title: 'Work page'})},
})

/** Let's Talk: the introduction, the ways to get in touch, and the quote form's words. The large LETS TALK and the styled name stay in the site's code. */
export const letsTalkPage = defineType({
  name: 'letsTalkPage',
  title: 'Let’s Talk page',
  type: 'document',
  icon: CommentIcon,
  fields: [
    pageSection('intro', 'Introduction', '', [
      textField('message', 'Paragraph', 'Followed by the email address.', 2),
      textField('cardMessage', 'Contact card: paragraph', 'Followed by the email address.', 2),
      lineField('hello', 'Contact card: greeting'),
    ]),
    pageSection('contact', 'Contact', '', [
      lineField('email', 'Email address', 'The email links use it too.'),
      lineField('phone', 'Phone number', 'The phone links use it too.'),
      lineField('bookButton', 'Button: Book a call'),
      lineField('socialLabel', 'Label: Social media', 'On the contact card.'),
      lineField('callLabel', 'Label: Schedule a call', 'On the contact card.'),
    ]),
    pageSection('form', 'Quote form', 'The form’s own labels stay in the site’s code.', [
      lineField('heading', 'Heading'),
      lineField('subheading', 'Subheading'),
      lineField('successHeading', 'Once sent: heading'),
      textField('success', 'Once sent: paragraph', undefined, 2),
      lineField('successButton', 'Once sent: button'),
      lineField('error', 'Error message', 'Shown when the form can’t be sent.'),
    ]),
  ],
  preview: {prepare: () => ({title: 'Let’s Talk page'})},
})

/** About: a placeholder page for now ("Page coming soon") */
export const aboutPage = defineType({
  name: 'aboutPage',
  title: 'About page',
  type: 'document',
  icon: UserIcon,
  fields: [pageSection('hero', 'Hero', 'The page is a placeholder for now.', [lineField('heading', 'Heading')])],
  preview: {prepare: () => ({title: 'About page'})},
})
