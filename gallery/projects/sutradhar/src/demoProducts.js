// Practice products for the demo shop (made-up items, not real brands).
// They are added only when the products table is empty.

const DEMO_PRODUCTS = [
  {
    name: 'Ruled Notebook A5', category: 'Notebooks', drawing: 'ruledNotebook',
    mainColor: '#1d3f9e', price: 90, stock: 40,
    description: '160 pages of smooth ruled paper in a sturdy soft cover. Good for class notes and daily writing.',
  },
  {
    name: 'Hardcover Journal', category: 'Notebooks', drawing: 'hardcoverJournal',
    mainColor: '#0d5c4a', price: 280, stock: 18,
    description: 'A hardcover journal with a ribbon bookmark and an elastic band. 200 cream pages.',
  },
  {
    name: 'Spiral Notebook', category: 'Notebooks', drawing: 'spiralNotebook',
    mainColor: '#ff6a26', price: 120, stock: 30,
    description: 'Wire-bound notebook that lies flat when open. 140 ruled pages.',
  },
  {
    name: 'Dotted Grid Notebook', category: 'Notebooks', drawing: 'dottedNotebook',
    mainColor: '#8d7be0', price: 150, stock: 22,
    description: 'Dotted pages for lists, sketches and neat planning. 120 pages.',
  },
  {
    name: 'Ball Pen Pack of 10', category: 'Pens and Pencils', drawing: 'ballPens',
    mainColor: '#1f4fd1', price: 100, stock: 60,
    description: 'Ten smooth blue ball pens with a comfortable grip.',
  },
  {
    name: 'Gel Pen Colour Set', category: 'Pens and Pencils', drawing: 'gelPens',
    mainColor: '#ee2f63', price: 180, stock: 25,
    description: 'Six bright gel pens in assorted colours. Quick-drying ink.',
  },
  {
    name: 'Fountain Pen', category: 'Pens and Pencils', drawing: 'fountainPen',
    mainColor: '#1b2a52', price: 350, stock: 12,
    description: 'A classic fountain pen with a fine gold-coloured nib. Comes with two ink cartridges.',
  },
  {
    name: 'HB Pencils Box of 12', category: 'Pens and Pencils', drawing: 'pencils',
    mainColor: '#ffbe1a', price: 80, stock: 50,
    description: 'Twelve HB pencils with soft erasers. Easy to sharpen.',
  },
  {
    name: 'Desk Organizer', category: 'Desk Items', drawing: 'deskOrganizer',
    mainColor: '#e9ecf2', price: 420, stock: 10,
    description: 'Four compartments for pens, notes and small tools. Keeps your desk tidy.',
  },
  {
    name: 'Sticky Notes Pack', category: 'Desk Items', drawing: 'stickyNotes',
    mainColor: '#ffd84d', price: 60, stock: 70,
    description: 'Five pads of colourful sticky notes. 100 sheets in each pad.',
  },
  {
    name: 'Mini Stapler', category: 'Desk Items', drawing: 'stapler',
    mainColor: '#e0283f', price: 130, stock: 3,
    description: 'A small, strong stapler with a box of staples. Fits easily in a bag.',
  },
  {
    name: 'LED Desk Lamp', category: 'Desk Items', drawing: 'deskLamp',
    mainColor: '#0f9c98', price: 750, stock: 0,
    description: 'A bendable desk lamp with soft white light. Gentle on the eyes.',
  },
];

export function addDemoProductsIfEmpty(database) {
  const countRow = database.prepare('SELECT COUNT(*) AS productCount FROM products').get();
  if (countRow.productCount > 0) {
    return;
  }
  const insertProduct = database.prepare(
    `INSERT INTO products (name, category, description, drawing, mainColor, price, stock)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  for (const product of DEMO_PRODUCTS) {
    insertProduct.run(
      product.name, product.category, product.description,
      product.drawing, product.mainColor, product.price, product.stock
    );
  }
}
