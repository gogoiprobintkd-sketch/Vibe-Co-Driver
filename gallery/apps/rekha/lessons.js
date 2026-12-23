// The drawing lessons of Rekha. Each step is one or more pencil lines on a sheet of 400 by 400.
// This file stays on the server. Paid lines are sent only to people who have paid.
export const LESSONS = [
  {
    id: 'cat', title: 'A sleepy cat', isFree: true,
    steps: [
      { say: 'Start with a round head.', lines: ['M130 190 a70 62 0 1 0 140 0 a70 62 0 1 0 -140 0'] },
      { say: 'Two ears, like small mountains.', lines: [
        'M140 155 L142 92 L184 131',
        'M216 131 L258 92 L260 155',
      ] },
      { say: 'Closed eyes. It is asleep.', lines: ['M158 190 q14 14 28 0', 'M214 190 q14 14 28 0'] },
      { say: 'Nose, mouth and whiskers.', lines: [
        'M194 208 h12 l-6 8 z', 'M200 216 q-9 12 -18 4', 'M200 216 q9 12 18 4',
        'M128 205 l-40 -8', 'M128 217 l-40 6', 'M272 205 l40 -8', 'M272 217 l40 6',
      ] },
      { say: 'One long line for the sleeping body.', lines: [
        'M262 224 C360 236 372 340 270 344 H150 C100 344 96 286 144 236',
      ] },
    ],
  },
  {
    id: 'boat', title: 'A boat at dawn', isFree: true,
    steps: [
      { say: 'The water first. One calm line.', lines: ['M30 270 q42 -14 85 0 t85 0 t85 0 t85 0'] },
      { say: 'The boat sits in the water.', lines: ['M110 268 L132 312 H262 L294 266'] },
      { say: 'A mast and a full sail.', lines: ['M196 312 V110', 'M196 118 C278 150 284 210 270 246 H196'] },
      { say: 'The small sail in front.', lines: ['M196 132 C160 170 146 210 140 246 H196'] },
      { say: 'The sun, half awake.', lines: [
        'M300 200 a34 34 0 0 1 68 0',
        'M334 148 v-20',
        'M286 170 l-15 -13',
        'M382 170 l12 -12',
      ] },
    ],
  },
  {
    id: 'elephant', title: 'An elephant walking', isFree: false,
    steps: [
      { say: 'A big round back.', lines: ['M120 200 C130 110 290 100 318 200'] },
      { say: 'Head and trunk in one line.', lines: [
        'M130 170 C80 130 50 180 66 226 C76 260 50 280 44 300 C40 320 66 322 70 302 C80 270 104 262 108 236',
      ] },
      { say: 'A wide, soft ear.', lines: ['M130 158 C182 150 186 226 142 236 C124 220 118 186 130 158'] },
      { say: 'Four strong legs.', lines: [
        'M108 236 C122 262 132 280 130 330 H164 V276',
        'M164 276 C200 290 236 288 258 274 V330 H294 C294 290 324 260 318 200',
      ] },
      { say: 'Eye, tail and a tusk.', lines: [
        'M98 188 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0',
        'M318 200 q26 20 18 52',
        'M86 236 q-14 16 -26 10',
      ] },
    ],
  },
  {
    id: 'lotus', title: 'A lotus, petal by petal', isFree: false,
    steps: [
      { say: 'The middle petal stands up.', lines: [
        'M200 120 C160 170 160 230 200 270 C240 230 240 170 200 120',
      ] },
      { say: 'One petal leans on each side.', lines: [
        'M168 176 C120 160 118 230 200 270',
        'M232 176 C280 160 282 230 200 270',
      ] },
      { say: 'Two more open wide.', lines: [
        'M136 200 C70 200 90 270 200 270',
        'M264 200 C330 200 310 270 200 270',
      ] },
      { say: 'The water holds the flower.', lines: [
        'M80 286 q30 -10 60 0 t60 0 t60 0 t60 0',
        'M120 308 q20 -8 40 0 t40 0 t40 0 t40 0',
      ] },
    ],
  },
];
