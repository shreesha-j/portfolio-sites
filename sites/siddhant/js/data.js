// Copy, icons and relations for the Your Studio scroll. All text written for this rebuild.
window.SITE = {
  // section starts / widths in the 1440×900 frame (same rhythm as the reference)
  sections: [
    ['hero', 0, 1440, 'Welcome'], ['tech-stack', 1440, 935, 'Tech stack'], ['case-studies', 2375, 1280, 'Case studies'],
    ['ai-literacy', 3655, 960, 'AI literacy'], ['soft-skills', 4615, 1200, 'Soft skills'], ['testimonals', 5815, 2736, 'Testimonials'],
    ['side-projects', 8551, 1240, 'Side projects'], ['results', 9791, 3400, 'Results'], ['ask-ai', 13191, 1193, 'Ask AI'],
    ['explore', 14384, 660, 'Explore'], ['lets-talk', 15044, 1400, "Let's talk"]
  ],
  // scroll position (frame px) at which each section becomes the current one in the ensō menu
  current: [0, 1550, 1750, 3850, 3950, 5650, 8750, 9550, 12950, 14350, 14600],
  heroWords: ['a tea-fuelled crew', 'a quiet workshop', 'a pixel dojo', 'a small band of makers'],
  loaderTags: ['made to slow you down.', 'every stroke drawn by hand.'],
  icons: {
    hero: 'M3 5.5 Q12 2.5 21 5.5 M4.5 9.5 H19.5 M7 6 V21 M17 6 V21 M12 4.5 V9.5',
    'tech-stack': 'M19 3 L10 13.5 M10 13.5 C6.5 13.5 5.5 16.5 4 20.5 C8 20.5 11 19 11 15.5 Z',
    'case-studies': 'M2 20 L9 8 L12.5 13.5 L15.5 10 L22 20 Z',
    'ai-literacy': 'M12 2 L13.8 10.2 L22 12 L13.8 13.8 L12 22 L10.2 13.8 L2 12 L10.2 10.2 Z',
    'soft-skills': 'M12 21 V11 M12 13.5 C12 8.5 8.5 6.5 4 6.5 C4 10.5 7 13.5 12 13.5 M12 11 C12 7 15 4 20 4 C20 8 17 11 12 11',
    testimonals: 'M4 7 H10 V12 C10 16 8 18 4.5 19 M14 7 H20 V12 C20 16 18 18 14.5 19',
    'side-projects': 'M12 3 V21 M4.2 7.5 L19.8 16.5 M4.2 16.5 L19.8 7.5 M12 9 a3 3 0 1 0 .01 0',
    results: 'M5 20 V14 M10 20 V9 M15 20 V12 M20 20 V5 M3 21 H21',
    'ask-ai': 'M4 4.5 H20 V15.5 H11 L6 20 V15.5 H4 Z M8 9 H16 M8 12 H13',
    explore: 'M12 2.5 a9.5 9.5 0 1 0 .01 0 M8 16 L16 8 M10 8 H16 V14',
    'lets-talk': 'M3 6 H21 V18 H3 Z M3 6 L12 13 L21 6'
  },
  glyphs: [
    'M12 3 L18 12 L12 21 L6 12 Z M12 3 V13',
    'M12 4 L21 9 L12 14 L3 9 Z M3 13 L12 18 L21 13',
    'M13 2 L5 13 H11 L10 22 L19 10 H13 Z',
    'M12 3 L20 7.5 V16.5 L12 21 L4 16.5 V7.5 Z M4 7.5 L12 12 L20 7.5 M12 12 V21',
    'M12 12 m-1 0 a1 1 0 1 1 2 0 a3 3 0 1 1 -6 0 a5 5 0 1 1 10 0 a7 7 0 1 1 -14 0',
    'M8 5 L19 12 L8 19 Z',
    'M4 4 H10 V10 H4 Z M14 4 H20 V10 H14 Z M4 14 H10 V20 H4 Z M14 14 H20 V20 H14 Z',
    'M2 14 C5 8 8 8 11 14 C14 20 17 20 22 12',
    'M12 3 C12 9 15 12 21 12 C15 12 12 15 12 21 C12 15 9 12 3 12 C9 12 12 9 12 3 Z',
    'M7 3 V21 M17 3 V21 M3 7 H21 M3 17 H21',
    'M6 6 m-2.5 0 a2.5 2.5 0 1 0 5 0 a2.5 2.5 0 1 0 -5 0 M18 12 m-2.5 0 a2.5 2.5 0 1 0 5 0 a2.5 2.5 0 1 0 -5 0 M6 18 m-2.5 0 a2.5 2.5 0 1 0 5 0 a2.5 2.5 0 1 0 -5 0 M8.2 7.2 L15.8 10.8 M8.2 16.8 L15.8 13.2',
    'M19 3 L10 13.5 M10 13.5 C6.5 13.5 5.5 16.5 4 20.5 C8 20.5 11 19 11 15.5 Z'
  ],
  // the 12 tool tiles on the skills wall (invented tool names)
  tools: [
    ['Inkwell', 0], ['Gridline', 6], ['Sparkhand', 8], ['Loopwise', 4],
    ['Shopfront', 3], ['Motionbook', 7], ['Notecraft', 9], ['Linkflow', 10],
    ['Tallyboard', 'M5 20 V14 M10 20 V9 M15 20 V12 M20 20 V5'], ['Weavekit', 1], ['Curvebench', 'M5 19 C5 9 19 15 19 5'], ['Pipeworks', 2]
  ],
  // skill pill -> tool indices it is made with
  pills: [
    ['Interaction Design', [0, 5, 1]], ['Site Building', [0, 9, 11]], ['Prototyping', [0, 1, 5]], ['Web Development', [9, 11, 7]],
    ['Responsive Design', [0, 1]], ['User Research', [6, 8]], ['UX Writing', [6, 2]], ['User Testing', [8, 5]],
    ['Design Thinking', [6, 1]], ['Wireframing', [1, 0]], ['Design Systems', [1, 9]], ['Product Design', [1, 6]],
    ['Brand Design', [3, 10]], ['Motion Design', [5, 3]], ['Micro-interactions', [5, 0]], ['AI Art Direction', [2, 3]],
    ['Prompt Engineering', [2, 7]], ['Workflow Automation', [7, 11]], ['Data-informed Design', [8, 6]], ['E-commerce Design', [4, 0]],
    ['Collaboration', [6, 7]], ['Problem-Solving', [6, 2]]
  ],
  quotes: [
    { fake: '“It’s like watching a haiku load.”', real: '“The new site went live and our team stopped apologising for it.”', who: 'Lantern & Co' },
    { fake: '“Single-handedly calmed our launch. Twice.”', real: '“Give them the messy brief, they hand back something calm.”', who: 'Northpaw Supply' },
    { fake: '“Our designers want to frame the invoices.”', real: '“Bookings went up and the support inbox went quiet.”', who: 'Lantern & Co' }
  ],
  footerLines: [
    'Built this scroll in three weeks.', 'Every component drawn from scratch.', 'We design it, then build it. Nothing lost in handoff.',
    'Senior hands on every pixel, every time.', 'We sweat the micro-interactions most people skip.', 'Ships fast, without shipping sloppy.',
    'Speaks fluent founder, developer and user.', 'Automates the boring parts with small AI helpers.'
  ]
};
