import type {ClientForm} from '@stasiosdesign/sanity-cms'

/** The words, pictures and details a build needs. */
export const contentAndAssets: ClientForm = {
  id: 'content-and-assets',
  title: 'Content and assets',
  intro: 'Everything I need to put your website together. Fill it in as you find things: it saves as you go, so you can come back to it as often as you like.',
  thanks: 'That’s everything. I’ll be in touch if anything is missing.',
  sections: [
    {
      title: 'Contact details for the website',
      questions: [
        {id: 'public-email', kind: 'email', label: 'Email address to show'},
        {id: 'public-phone', kind: 'phone', label: 'Phone number to show'},
        {id: 'address-hours', kind: 'long', label: 'Address and opening hours'},
        {id: 'social-links', kind: 'long', label: 'Your social media links', help: 'One on each line.'},
      ],
    },
    {
      title: 'Words',
      questions: [
        {id: 'one-liner', kind: 'long', label: 'One or two sentences that say what you do', required: true},
        {id: 'about', kind: 'long', label: 'About you', help: 'How it started, who’s behind it, what matters to you.'},
        {id: 'services', kind: 'long', label: 'Your services or products', help: 'A name and a sentence or two for each.', required: true},
        {id: 'reviews', kind: 'long', label: 'Reviews or testimonials to include', help: 'With the person’s name, and their permission.'},
      ],
    },
    {
      title: 'Files',
      text: 'Put them in a folder on Google Drive, Dropbox or WeTransfer, let anyone with the link open it, and paste the link.',
      questions: [
        {id: 'logo', kind: 'files', label: 'Your logo', help: 'An SVG, AI, EPS or PDF file is best.'},
        {id: 'photos', kind: 'files', label: 'Photos', help: 'The largest versions you have.'},
        {id: 'documents', kind: 'files', label: 'Documents or brand guidelines'},
      ],
    },
    {
      title: 'Domain',
      questions: [
        {id: 'domain', kind: 'text', label: 'Your website’s address', help: 'For example yourbusiness.com.'},
        {id: 'registrar', kind: 'text', label: 'Where did you buy it?', help: 'GoDaddy, Namecheap and so on. Please don’t write any passwords here.'},
      ],
    },
  ],
}
