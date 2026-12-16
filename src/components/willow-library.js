import catalog from './willow-topics.json' with { type: 'json' };

// Public visitors may not have an account yet. Keep website copy separate from the app snapshot.
const visitors = {
  trial: {
    title: 'How does the free trial work?',
    questions: ['Free trial', 'Is it free', 'Do I have to enter a payment method', 'Can I try before I buy',
      'What happens after 14 days', 'Do I need to enter a credit card', 'How long can I try it', 'Do I need a credit card', 'Can I try it for free', 'Is this app free'],
    answer: 'Your 14 days start when you sign up. You can skip adding a card. If you choose a plan during the trial, your first payment is due when your free time ends. If you skip it, you won’t be charged.',
  },
  price: {
    title: 'How much does it cost?',
    questions: ['How much is the subscription', 'What are your plans', 'Can I add four kids', 'How many children can I add', 'What if I have four kids', 'How many kids are included', 'Price per child', 'Cost per family', 'How much per month', 'Monthly or yearly', 'How much does the app cost'],
    answer: 'One plan covers every parent and child in your family for $5.99 a month or $59.99 a year. Both plans include all features.',
  },
  add: { questions: ['Can I add more than one child'] },
  attendance: { questions: ['Log attendance'] },
  report: { questions: ['Do you offer report cards'] },
  state: { questions: ['Does this work in my state', 'Does it support all states'] },
  cancel: { questions: ['Cancel', 'Can I cancel anytime'] },
  support: {
    questions: ['Talk to a human', 'Contact you', 'Email support'],
    answer: 'Choose Contact support here to send our team a message. Tell us which screen you were on and what happened. Leave out passwords, codes, card details and children’s information.',
  },
  willow: {
    answer: 'I look up answers in the Along the Way help topics included on this page. I can’t see family records or search the web. Questions stay in this browser unless you review a message and choose Send to support.',
  },
};

export const topics = catalog.map(topic => {
  const override = visitors[topic.id];
  return {
    ...topic, ...override,
    questions: [topic.title, ...topic.questions, ...(override?.title ? [override.title] : []), ...(override?.questions ?? [])],
  };
});
function gettingStarted(id, title, questions, answer) {
  topics.push({ id, section: 'Getting started', title, questions: [title, ...questions], answer });
}
gettingStarted('features', 'What can my family do?',
  ['What is included', 'How do I use this app', 'What does my plan include', 'What is Along the Way', 'What does the app do', 'Features', 'What can I do with this app', 'What is a homeschool village'],
  'Plan lessons, give each child a daily checklist, log school hours and save favorite projects. You can print report cards, keep a reading log and connect with other families in your homeschool village.');
gettingStarted('signup', 'How do I get started?',
  ['Sign up', 'Create an account', 'Start a free trial', 'Register my family', 'How do I sign up for a free trial', 'New account', 'Get started', 'Where do I sign up'],
  'Choose Start a free 14-day trial on the homepage. Create a parent account, then follow the prompts to set up your family and add your children. You can skip payment and choose a plan later.');
gettingStarted('devices', 'Which devices can I use?',
  ['Is there an Android app', 'Available on Android', 'App for my iPhone', 'iPhone', 'iPad', 'App Store', 'Google Play', 'Download the app', 'Do I need the app', 'Desktop browser'],
  'Along the Way works on iPhone, iPad, Android and the web. On a computer, choose Log in on this site. Use the same parent account on each device to see your existing family and plans.');
