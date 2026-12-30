import type {ClientForm} from '@stasiosdesign/sanity-cms'

/** The business, its customers and what the website is for. */
export const websiteBrief: ClientForm = {
  id: 'website-brief',
  title: 'Website brief',
  intro: 'A few questions about your business and what you want from the website. Answer what you can: rough notes are fine, and we can talk through the rest.',
  thanks: 'I’ll read through your answers and get back to you with the next steps.',
  sections: [
    {
      title: 'Your business',
      questions: [
        {id: 'business-name', kind: 'text', label: 'What’s your business called?', required: true},
        {id: 'what-you-do', kind: 'long', label: 'What do you do, in your own words?', help: 'As you’d say it to someone you’ve just met.', required: true},
        {id: 'customers', kind: 'long', label: 'Who are your best customers, and how do they find you?'},
        {id: 'why-you', kind: 'long', label: 'Why do people choose you over someone else?'},
        {id: 'competitors', kind: 'long', label: 'Who are your main competitors?', help: 'Names or links.'},
      ],
    },
    {
      title: 'The website',
      questions: [
        {id: 'current-website', kind: 'url', label: 'Your current website, if you have one'},
        {id: 'what-works', kind: 'long', label: 'What works on it, and what doesn’t?'},
        {id: 'main-goal', kind: 'one', label: 'What’s the main thing the website should do?', options: ['Bring in enquiries', 'Take bookings', 'Sell products', 'Show our work', 'Explain what we do'], other: true, required: true},
        {id: 'pages', kind: 'many', label: 'Which pages do you think you need?', options: ['Home', 'About', 'Services', 'Work or case studies', 'Team', 'Blog or news', 'Shop', 'Contact'], other: true},
        {id: 'special-needs', kind: 'long', label: 'Does it need to do anything special?', help: 'Bookings, payments, members, a newsletter, other tools it should connect to.'},
      ],
    },
    {
      title: 'How it should look',
      questions: [
        {id: 'brand-assets', kind: 'yes-no', label: 'Do you have a logo and brand colours to keep?'},
        {id: 'liked-websites', kind: 'long', label: 'Which websites do you like, and what do you like about them?', help: 'Links to two or three are plenty.'},
        {id: 'boldness', kind: 'scale', label: 'How bold should it feel?', low: 'Quiet', high: 'Very bold'},
        {id: 'avoid', kind: 'long', label: 'Is there anything you don’t want to see?'},
      ],
    },
    {
      title: 'The project',
      questions: [
        {id: 'launch-date', kind: 'date', label: 'When would you like it live?'},
        {id: 'budget', kind: 'text', label: 'Is there a budget in mind?'},
        {id: 'sign-off', kind: 'text', label: 'Who will sign things off?'},
        {id: 'anything-else', kind: 'long', label: 'Anything else I should know?'},
      ],
    },
  ],
}
