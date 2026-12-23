const PAY_KEY = 'pk_test_salon_page_key';
const $ = id => document.getElementById(id);
let services = [];
fetch('/api/services').then(r => r.json()).then(list => { services = list; for (const s of list) $('service').add(new Option(`${s.name} ₹${s.price}`, s.id)); });
$('book').onclick = async () => {
  $('book').disabled = true;
  const s = services.find(x => x.id == $('service').value);
  const r = await fetch('/api/bookings', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ serviceId: s.id, startsAt: $('time').value, cost: s.price, note: $('note').value }) });
  const out = await r.json();
  $('message').textContent = r.ok ? 'Booked. Now pay to confirm.' : out.error;
  $('book').disabled = false;
};
