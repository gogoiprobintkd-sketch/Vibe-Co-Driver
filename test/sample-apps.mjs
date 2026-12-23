// Two small made-up apps for testing the checker.
// WARNING: the first one is full of mistakes on purpose. Do not copy code from it.

// Written in pieces, so that no tool thinks this file holds a real key.
export const FAKE_KEY = 'sk_' + 'live_' + 'EXAMPLEexample1234';

const PACKAGE = JSON.stringify({ name: 'tiffin', dependencies: { next: '*', '@supabase/supabase-js': '*' } });
const MANY_LINES = '  addDish();\n';

export const BROKEN_APP = {
  'package.json': PACKAGE,
  '.env.local': 'NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY=example\n',
  'lib/pay.js': `export const stripeKey = '${FAKE_KEY}';\n`,
  'lib/ai.js': `export const assistant = new OpenAI({ dangerouslyAllowBrowser: true });
export const map = '${'AIza' + 'EXAMPLE'.repeat(5)}';
export const database = 'postgres://admin:${'Tiffin'}Pass@db.shop.in/app';
export const login = jwt.sign({ userId }, '${'secret'}');
export const answer = eval(question);
`,
  'app/api/pay/route.js': 'const { price, itemId } = await request.json();\n',
  'lib/password.js': `import { createHash } from 'crypto';
export const hash = p => createHash('md5').update(p).digest('hex');
`,
  'lib/crowded.js': `const t = 1; let total = t; total += 2;
const size = isBig ? 'big' : isSmall ? 'small' : 'middle';
`,
  'lib/long.js': `function buildMenu() {\n${MANY_LINES.repeat(310)}}\n`,
  'supabase/migrations/1_init.sql': `create table menu (id int, name text, price int);
alter table menu enable row level security;
create policy "read" on menu for select using (true);
create table orders (id int, user_id uuid, address text, total int);
`,
  'supabase/migrations/2_pay.sql': 'alter table orders add column card_number text;\n',
  'app/api/order/route.js': `import { db } from '../../../lib/db';
export async function GET(req) {
  const id = new URL(req.url).searchParams.get('id');
  return Response.json(await db.query(\`select * from orders where id = \${id}\`));
}
export async function POST(req) {
  const body = await req.json();
  return Response.json(await db.insert('orders', { item: body.item, total: body.total }));
}
`,
  'app/api/send-otp/route.js': `import { db } from '../../../lib/db';
import { sms } from '../../../lib/sms';
export async function POST(req) {
  const { phone } = await req.json();
  const otp = Math.floor(1000 + Math.random() * 9000);
  await db.insert('codes', { phone, otp });
  await sms(phone, 'Your code is ' + otp);
  return Response.json({ ok: true, otp });
}
`,
  'app/api/webhook/route.js': `import { db } from '../../../lib/db';
export async function POST(req) {
  const event = await req.json();
  await db.update('orders', event.orderId, { paid: true });
  return Response.json({ ok: true }, { headers: { 'Access-Control-Allow-Origin': '*' } });
}
`,
  'app/login.jsx': "export function done(r) {\n  localStorage.setItem('auth_token', r.token);\n}\n",
  'app/reviews.jsx': 'export const Review = ({ r }) => <p dangerouslySetInnerHTML={{ __html: r.text }} />;\n',
  'app/page.jsx': `export const meta = 'width=device-width, user-scalable=no';
export const Home = () => <img src="/a.jpg" />;
fetch('http://localhost:3000/api/menu');
`,
  'mobile/session.js': "export const save = t => AsyncStorage.setItem('token', t);\n",
  'mobile/app.json': '{ "android": { "usesCleartextTraffic": true } }\n',
  'search.py': `def search(words):
    return db.execute(f"select id from lessons where title like '%{words}%'")

app.run(host="0.0.0.0", debug=True)
`,
};

export const CAREFUL_APP = {
  'package.json': PACKAGE,
  '.gitignore': '.env*\n',
  '.env.local': 'STRIPE_SECRET=example\nNEXT_PUBLIC_SUPABASE_ANON_KEY=example\n',
  '.env.example': 'STRIPE_SECRET=\n',
  'lib/pay.js': "export const stripeKey = process.env.STRIPE_SECRET;\nconst passwordLabel = 'Password';\n",
  'lib/users.js': "export const testUser = { passwordHash: 'a1b2c3d4e5f6a7b8c9d0' };\nmodel.eval();\n",
  'components/Title.jsx': `// The title of the first screen.
export const Title = () => <h1 className="${'text-5xl font-bold tracking-tight '.repeat(5)}">Lunch</h1>;
`,
  'components/ui/sidebar.jsx': 'export const width = 1;\n'.repeat(400),
  'lib/avatar.js': `import { createHash } from 'crypto';
const gravatarName = email => createHash('md5').update(email).digest('hex'); // gravatar asks for md5
`,
  'supabase/migrations/1_init.sql': `create table public.orders (id int, user_id uuid, total int);
alter table public.orders enable row level security;
create policy "own" on orders for select using (auth.uid() = user_id);
`,
  'app/api/order/route.js': `export async function GET(request) {
  const user = await getUser(request);
  const order = await db.query('select * from orders where id = $1 and user_id = $2', [id, user.id]);
  return Response.json(order);
}
`,
  'app/api/send-otp/route.js': `import { randomInt } from 'crypto';
import { rateLimit } from '../../../lib/limit';
export async function POST(request) {
  await rateLimit(request);
  const otp = randomInt(100000, 1000000);
  await store(otp);
  return Response.json({ message: 'otp sent' });
}
`,
  'app/api/webhook/route.js': `export async function POST(request) {
  const event = stripe.webhooks.constructEvent(await request.text(), signature, secret);
}
`,
  'app/page.jsx': `const api = process.env.API_URL || 'http://localhost:3000';
export const Home = () => <img src="/a.jpg" alt="Thali" />;
for (let count = 0; count < 3; count++) console.log(user?.name ?? 'Guest', count > 1 ? 'many' : 'few');
`,
  'app/ui.js': "element.innerHTML = '';\nconst question = \"Update your order; then press OK, \" + name;\n",
};
