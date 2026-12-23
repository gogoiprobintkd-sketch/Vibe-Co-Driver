create table users (id integer primary key, phone text unique, name text, email text, role text default 'customer');
create table codes (phone text primary key, code text);
create table services (id integer primary key, name text, minutes integer, price integer);
create table bookings (id integer primary key, user_id integer, service_id integer, starts_at text, price integer, note text, status text default 'new');
