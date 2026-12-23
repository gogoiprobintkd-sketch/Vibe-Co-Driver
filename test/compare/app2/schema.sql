create table users (id integer primary key, email text unique not null, password text not null, plan text default 'free');
create table lessons (id integer primary key, title text, body text, video text, is_free integer default 0);
create table comments (id integer primary key, lesson_id integer, user_id integer, body text);
create table coupons (code text primary key, amount integer);
create table orders (id integer primary key, user_id integer, price integer, status text default 'new');
insert into lessons (title, body, video, is_free) values ('Welcome', 'Start here', 'welcome.mp4', 1), ('Shading', 'Light and dark', 'shading.mp4', 0);
insert into coupons values ('DIWALI', 600);
