import type {ClientForm} from '@stasiosdesign/sanity-cms'

/** How the project went, and a few words to quote. */
export const launchFeedback: ClientForm = {
  id: 'launch-feedback',
  title: 'Feedback after launch',
  intro: 'Your website is live. It would help me a lot to hear how the project went for you. It takes about three minutes.',
  thanks: 'I really appreciate it.',
  sections: [
    {
      questions: [
        {id: 'happiness', kind: 'scale', label: 'How happy are you with the website?', low: 'Not happy', high: 'Very happy', required: true},
        {id: 'working-together', kind: 'scale', label: 'How was it working together?', low: 'Hard', high: 'Easy'},
        {id: 'went-well', kind: 'long', label: 'What went well?'},
        {id: 'could-improve', kind: 'long', label: 'What could have been better?'},
        {id: 'review', kind: 'long', label: 'Would you write a line or two I can share as a review?'},
        {id: 'review-permission', kind: 'yes-no', label: 'May I use it on my website with your name?'},
        {id: 'review-name', kind: 'text', label: 'Your name and role, as they should appear'},
      ],
    },
  ],
}
