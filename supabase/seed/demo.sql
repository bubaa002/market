-- Sample shop for the showcase and local development. Never load this into a client's shop.
update public.settings set plan = 'pro', name = 'STRYDE', tagline = 'Made to move.', whatsapp = '255700000000', email = 'hello@example.com', city = 'Dar es Salaam',
  announcements = array['Free delivery over TZS 300,000', 'Order on WhatsApp', 'Easy exchanges within 7 days'],
  drop_title = 'The street is calling', drop_at = now() + interval '9 days', free_delivery_over = 300000, return_days = 7, guarantee = '6-month sole guarantee', welcome_code = 'KARIBU10';
insert into public.categories (slug, name, name_sw, sort) values ('sneakers','Sneakers','Sneakers',1),('running','Running','Mazoezi',2),('boots','Boots','Buti',3),('formal','Formal','Rasmi',4),('heels','Heels','Visigino',5),('slides','Slides','Ndala',6);
insert into public.delivery_zones (name, fee, eta, sort) values ('Dar es Salaam: city centre', 5000, 'Same day', 1), ('Dar es Salaam: other areas', 8000, '1 day', 2), ('Other regions (by bus)', 15000, '2–3 days', 3);
insert into public.stores (name, address, directions, phone, lat, lng, hours, sort) values
 ('STRYDE Kariakoo (sample)', 'Sample address, Kariakoo, Dar es Salaam', 'Sample shop: not a real location', '255700000000', -6.8190, 39.2740, '{"mon":["09:00","19:00"],"tue":["09:00","19:00"],"wed":["09:00","19:00"],"thu":["09:00","19:00"],"fri":["09:00","19:00"],"sat":["09:00","18:00"],"sun":null}', 1),
 ('STRYDE Mikocheni (sample)', 'Sample address, Mikocheni, Dar es Salaam', 'Sample shop: not a real location', '255700000000', -6.7660, 39.2450, '{"mon":["10:00","20:00"],"tue":["10:00","20:00"],"wed":["10:00","20:00"],"thu":["10:00","20:00"],"fri":["10:00","20:00"],"sat":["10:00","20:00"],"sun":["12:00","18:00"]}', 2);
insert into public.promo_codes (code, percent, min_total) values ('KARIBU10', 10, 100000);
insert into public.posts (slug, title, excerpt, body, image, live) values ('how-to-care-for-suede', 'How to care for suede', 'Three small habits that keep a pair looking new.', E'## Brush first\nLet mud dry, then brush gently in one direction.\n\n## Keep it dry\nRain happens. Stuff the shoes with paper and dry them in the shade, never on a heater.\n\n## Rotate\nGive each pair a day of rest between wears.', '/shoes/campaign.jpg', true);

do $$
declare r record; c record; pid uuid; cid uuid; s int;
begin
  for r in select * from jsonb_to_recordset('[
    {"slug":"aero-runner-01","name":"Aero Runner 01","cat":"sneakers","aud":["men","women"],"price":185000,"up":"Engineered mesh","sole":"Foam and rubber","d":"A light everyday runner with a cushioned sole. Soft enough for long days on your feet, bold enough to be noticed.","age":0,"lo":38,"hi":45,"cols":[["Ember","#fe5816","#fe5816","hero-ember"],["Volt","#bfeb56","#bfeb56","hero-volt"],["Cobalt","#2759fd","#2759fd","hero-cobalt"],["Bone","#e6ddcc","#e6ddcc","hero-bone"]]},
    {"slug":"court-hi","name":"Court Hi","cat":"sneakers","aud":["men","women"],"price":210000,"up":"Leather","sole":"Rubber cupsole","d":"A padded high-top with a sturdy cupsole and a clean shape.","age":1,"lo":39,"hi":44,"cols":[["Shadow","#2b2b2d","#e8e5e1","hightop"]]},
    {"slug":"pace-one","name":"Pace One","cat":"running","aud":["women"],"price":165000,"was":205000,"up":"Breathable knit","sole":"Responsive foam","d":"Built for morning kilometres: breathable on top, springy underneath.","age":2,"lo":36,"hi":42,"cols":[["Coral","#ff7a5c","#e8e5e1","runner"]]},
    {"slug":"mason-chelsea","name":"Mason Chelsea","cat":"boots","aud":["men"],"price":245000,"up":"Full-grain leather","sole":"Stitched rubber","d":"A pull-on leather boot that looks better the more you wear it.","age":20,"lo":40,"hi":45,"cols":[["Cognac","#8a4b23","#e8e5e1","chelsea"]]},
    {"slug":"regent-oxford","name":"Regent Oxford","cat":"formal","aud":["men"],"price":230000,"up":"Polished leather","sole":"Leather and rubber","d":"A classic closed-lace oxford for offices, weddings and Sundays.","age":30,"lo":40,"hi":45,"cols":[["Black","#151515","#e8e5e1","oxford"]]},
    {"slug":"amara-pump","name":"Amara Pump","cat":"heels","aud":["women"],"price":195000,"up":"Smooth leather","sole":"9 cm heel","d":"A pointed pump with a steady heel and a cushioned insole.","age":12,"lo":36,"hi":41,"cols":[["Bordeaux","#5a1526","#e8e5e1","heel"]]},
    {"slug":"pwani-slide","name":"Pwani Slide","cat":"slides","aud":["men","women","kids"],"price":95000,"up":"Leather strap","sole":"Moulded footbed","d":"For the beach, the house and everything between.","age":40,"lo":34,"hi":44,"cols":[["Tan","#b98b5e","#e8e5e1","slide"]]}
  ]') as x(slug text, name text, cat text, aud text[], price int, was int, up text, sole text, d text, age int, lo int, hi int, cols jsonb) loop
    insert into public.products (slug, name, category_id, audience, price, was, upper, sole, lining, care, description, is_new, status, created_at)
    values (r.slug, r.name, (select id from public.categories where slug = r.cat), r.aud, r.price, r.was, r.up, r.sole, 'Textile', 'Wipe with a damp cloth. Dry in the shade.', r.d, r.age < 10, 'live', now() - make_interval(days => r.age)) returning id into pid;
    for c in select value v, ordinality o from jsonb_array_elements(r.cols) with ordinality loop
      insert into public.product_colours (product_id, name, hex, bg, sort) values (pid, c.v->>0, c.v->>1, c.v->>2, c.o) returning id into cid;
      insert into public.product_images (colour_id, url, sort) values (cid, '/shoes/' || (c.v->>3) || '.jpg', 1);
      for s in r.lo..r.hi loop insert into public.variants (colour_id, size, stock) values (cid, s, (s * 7 + c.o * 3 + r.age) % 6); end loop;
    end loop;
  end loop;
  update public.settings set hero_product_id = (select id from public.products where slug = 'aero-runner-01');
end $$;
