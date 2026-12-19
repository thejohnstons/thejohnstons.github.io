/* =====================================================================
   Getaways · packing lists for any occasion
   A list is built from the answers (how many nights, how we're getting there,
   where, the weather and who's coming), then saved and ticked off together.
   Each library item says who it's for and when it applies:
     who:  'each' (one line per person coming), 'adults', 'kids', or a name
           ('Thea', 'Nathan', 'Thomas', 'Isabel', 'Everyone', 'Dog')
     on:   any of day | night | away (day = no nights, night = 1, away = 2+)
     tags: needs ALL of these (beach, pool, park, camping, city, family, snow,
           drive, fly, intl, hot, cold, wet, long)
     q:    quantity from the number of nights, shown as "× n"
   ===================================================================== */

export const OCCASIONS = [
  {id:'beach',   e:'🏖️', name:'Beach day',        nights:0, mode:'drive', where:['beach'], weather:'hot'},
  {id:'dayout',  e:'🌳', name:'Day out',          nights:0, mode:'drive', where:['park'],  weather:'mild'},
  {id:'pool',    e:'🏊', name:'Pool or swimming', nights:0, mode:'drive', where:['pool'],  weather:'hot'},
  {id:'night',   e:'🌙', name:'One night away',   nights:1, mode:'drive', where:['family'], weather:'mild'},
  {id:'weekend', e:'🏡', name:'Weekend away',     nights:2, mode:'drive', where:[],        weather:'mild'},
  {id:'week',    e:'🧳', name:'Week away',        nights:6, mode:'drive', where:[],        weather:'mild'},
  {id:'big',     e:'🌏', name:'Big trip (flying)', nights:10, mode:'fly', where:['city'],  weather:'mild'},
  {id:'camp',    e:'⛺', name:'Camping',          nights:2, mode:'drive', where:['camping'], weather:'mild'},
  {id:'cold',    e:'❄️', name:'Cold-weather trip', nights:4, mode:'drive', where:['snow'],  weather:'cold'},
];
export const WHERE = [['beach','🏖️','Beach'],['pool','🏊','Pool'],['park','🌳','Park / outdoors'],['camping','⛺','Camping'],['city','🏙️','City'],['family','🏠','Family or friends'],['snow','❄️','Snow / mountains']];
export const WEATHER = [['hot','☀️','Hot'],['mild','🌤️','Mild'],['cold','🧥','Cold'],['wet','🌧️','Rainy']];
export const MODES = [['drive','🚗','Drive'],['fly','✈️','Fly'],['none','🚶','Neither']];
export const WHO = [['Thea','👩'],['Nathan','👨'],['Thomas','👦'],['Isabel','👧'],['Dog','🐕']];
export const KIDS = ['Thomas', 'Isabel'];

export const CATS = [['clothes','👕','Clothes'],['sleep','😴','Sleep'],['toiletries','🧴','Toiletries'],['health','🩹','Health & first aid'],['kids','🧸','Kids'],
  ['swim','🏖️','Beach & swim'],['camp','⛺','Camping'],['food','🍎','Food & drinks'],['tech','🔌','Tech'],['docs','🪪','Documents & money'],
  ['car','🚗','In the car'],['flight','✈️','For the flight'],['faith','📖','Faith'],['dog','🐕','For the dog'],['home','🔒','Before we leave home']];

const days = n => n + 1;
const outfits = n => Math.min(n, 7) + 1;
export const LIB = [
  // ---------- Clothes (scales with nights; washing after a week) ----------
  {t:'Outfits', who:'each', cat:'clothes', on:['night','away'], q:outfits},
  {t:'Undies', who:'each', cat:'clothes', on:['night','away'], q:n => outfits(n) + 1},
  {t:'Socks', who:'each', cat:'clothes', on:['night','away'], q:outfits},
  {t:'Spare change of clothes', who:'kids', cat:'clothes', on:['day']},
  {t:'Jumper or jacket', who:'each', cat:'clothes', on:['day','night','away']},
  {t:'Shoes for walking', who:'each', cat:'clothes', on:['night','away']},
  {t:'Thongs or sandals', who:'each', cat:'clothes', on:['day','night','away'], any:['beach','pool','hot']},
  {t:'Sun hat', who:'each', cat:'clothes', on:['day','night','away'], any:['beach','pool','park','hot','camping']},
  {t:'Something nice for church or dinner', who:'each', cat:'clothes', on:['away']},
  {t:'Rain jackets', who:'each', cat:'clothes', on:['day','night','away'], any:['wet']},
  {t:'Gumboots', who:'kids', cat:'clothes', on:['day','night','away'], any:['wet','camping']},
  {t:'Warm layers (thermals, fleece)', who:'each', cat:'clothes', on:['night','away'], any:['cold','snow','camping']},
  {t:'Beanie, gloves and scarf', who:'each', cat:'clothes', on:['day','night','away'], any:['cold','snow']},
  {t:'Snow gear (waterproof pants, boots)', who:'each', cat:'clothes', on:['day','night','away'], any:['snow']},
  {t:'Plan a wash day (pack for 7 days, not the whole trip)', who:'Everyone', cat:'clothes', on:['away'], any:['long']},
  {t:'Laundry bag for dirty clothes', who:'Everyone', cat:'clothes', on:['away']},

  // ---------- Sleep ----------
  {t:'PJs', who:'each', cat:'sleep', on:['night','away'], q:n => Math.max(1, Math.ceil(n / 3))},
  {t:'Comforter or teddy', who:'kids', cat:'sleep', on:['night','away']},
  {t:'Sleeping bag (kids)', who:'kids', cat:'sleep', on:['night','away']},
  {t:'Portable white noise', who:'Everyone', cat:'sleep', on:['night','away']},
  {t:'Portable blackout blind', who:'Everyone', cat:'sleep', on:['night','away']},
  {t:'Night light', who:'Everyone', cat:'sleep', on:['night','away']},
  {t:'Portacot and sheets (if the place doesn’t have one)', who:'Isabel', cat:'sleep', on:['night','away']},
  {t:'Pillows', who:'Everyone', cat:'sleep', on:['night','away'], any:['camping','drive']},

  // ---------- Toiletries ----------
  {t:'Toothbrushes and toothpaste', who:'Everyone', cat:'toiletries', on:['night','away']},
  {t:'Hairbrush and hair ties', who:'Everyone', cat:'toiletries', on:['night','away']},
  {t:'Shampoo, conditioner and body wash', who:'Everyone', cat:'toiletries', on:['night','away']},
  {t:'Kids’ bath wash', who:'kids', cat:'toiletries', on:['night','away']},
  {t:'Deodorant', who:'adults', cat:'toiletries', on:['night','away']},
  {t:'Skincare and makeup', who:'Thea', cat:'toiletries', on:['night','away']},
  {t:'Razor', who:'adults', cat:'toiletries', on:['away']},
  {t:'Period things', who:'Thea', cat:'toiletries', on:['night','away']},
  {t:'Moisturiser and lip balm', who:'Everyone', cat:'toiletries', on:['day','night','away'], any:['cold','snow','beach']},
  {t:'Towels (if not supplied)', who:'Everyone', cat:'toiletries', on:['night','away']},

  // ---------- Health ----------
  {t:'Sunscreen (SPF 50+)', who:'Everyone', cat:'health', on:['day','night','away'], any:['beach','pool','park','hot','camping','snow']},
  {t:'Insect repellent', who:'Everyone', cat:'health', on:['day','night','away'], any:['park','camping','hot','beach']},
  {t:'First aid kit (band-aids, antiseptic, tweezers)', who:'Everyone', cat:'health', on:['day','night','away']},
  {t:'Kids’ pain and fever relief + syringe', who:'kids', cat:'health', on:['night','away']},
  {t:'Adult pain relief', who:'adults', cat:'health', on:['night','away']},
  {t:'Rehydration sachets', who:'Everyone', cat:'health', on:['away']},
  {t:'Antihistamine', who:'Everyone', cat:'health', on:['away']},
  {t:'Thermometer', who:'Everyone', cat:'health', on:['away']},
  {t:'Any regular medicines', who:'Everyone', cat:'health', on:['night','away']},
  {t:'Hand sanitiser and tissues', who:'Everyone', cat:'health', on:['day','night','away']},

  // ---------- Kids ----------
  {t:'Nappies or pull-ups', who:'Isabel', cat:'kids', on:['day','night','away'], q:n => n ? days(n) * 6 : 4},
  {t:'Wipes', who:'Everyone', cat:'kids', on:['day','night','away']},
  {t:'Nappy bags or a wet bag', who:'Isabel', cat:'kids', on:['day','night','away']},
  {t:'Change mat', who:'Isabel', cat:'kids', on:['day','night','away']},
  {t:'Snacks', who:'kids', cat:'kids', on:['day','night','away']},
  {t:'Sippy cup or drink bottle', who:'kids', cat:'kids', on:['day','night','away']},
  {t:'Pram or carrier', who:'Isabel', cat:'kids', on:['day','night','away']},
  {t:'Toys and books for downtime', who:'kids', cat:'kids', on:['night','away']},
  {t:'Yoto and cards', who:'kids', cat:'kids', on:['night','away']},
  {t:'Colouring and stickers', who:'kids', cat:'kids', on:['day','night','away'], any:['drive','fly','family','city']},
  {t:'Ball or outdoor toy', who:'kids', cat:'kids', on:['day'], any:['park']},
  {t:'Bikes or scooters (and helmets)', who:'kids', cat:'kids', on:['day','away'], any:['park','camping']},
  {t:'High chair or booster seat', who:'Isabel', cat:'kids', on:['night','away']},
  {t:'Potty or toilet seat', who:'kids', cat:'kids', on:['night','away']},
  {t:'Bowls, spoons and bibs', who:'kids', cat:'kids', on:['night','away']},

  // ---------- Beach & swim ----------
  {t:'Bathers and rashie', who:'each', cat:'swim', on:['day','night','away'], any:['beach','pool']},
  {t:'Swim nappies', who:'Isabel', cat:'swim', on:['day','night','away'], any:['beach','pool'], q:n => Math.max(3, n * 2)},
  {t:'Beach towels', who:'Everyone', cat:'swim', on:['day','night','away'], any:['beach','pool']},
  {t:'Beach tent or umbrella', who:'Everyone', cat:'swim', on:['day','night','away'], any:['beach']},
  {t:'Sand toys and buckets', who:'kids', cat:'swim', on:['day','night','away'], any:['beach']},
  {t:'Floaties or swim vests', who:'kids', cat:'swim', on:['day','night','away'], any:['beach','pool']},
  {t:'Goggles', who:'Thomas', cat:'swim', on:['day','night','away'], any:['beach','pool']},
  {t:'Wet bag for swimmers', who:'Everyone', cat:'swim', on:['day','night','away'], any:['beach','pool']},
  {t:'Beach mat or blanket', who:'Everyone', cat:'swim', on:['day','night','away'], any:['beach','park']},
  {t:'Talc or a brush for sandy feet', who:'Everyone', cat:'swim', on:['day','night','away'], any:['beach']},
  {t:'Beach trolley or wagon', who:'Everyone', cat:'swim', on:['day'], any:['beach']},

  // ---------- Camping ----------
  {t:'Tent, pegs and mallet', who:'Everyone', cat:'camp', on:['night','away'], any:['camping']},
  {t:'Mattresses or swags and a pump', who:'Everyone', cat:'camp', on:['night','away'], any:['camping']},
  {t:'Sleeping bags', who:'Everyone', cat:'camp', on:['night','away'], any:['camping']},
  {t:'Camping chairs and table', who:'Everyone', cat:'camp', on:['night','away'], any:['camping']},
  {t:'Camp stove, gas and lighter', who:'Everyone', cat:'camp', on:['night','away'], any:['camping']},
  {t:'Pots, plates, cups and cutlery', who:'Everyone', cat:'camp', on:['night','away'], any:['camping']},
  {t:'Washing-up tub, sponge and tea towel', who:'Everyone', cat:'camp', on:['night','away'], any:['camping']},
  {t:'Head torches and lanterns (+ batteries)', who:'Everyone', cat:'camp', on:['night','away'], any:['camping']},
  {t:'Water container', who:'Everyone', cat:'camp', on:['night','away'], any:['camping']},
  {t:'Rubbish bags', who:'Everyone', cat:'camp', on:['night','away'], any:['camping']},
  {t:'Tarp and rope', who:'Everyone', cat:'camp', on:['night','away'], any:['camping']},

  // ---------- Food & drinks ----------
  {t:'Water bottles', who:'each', cat:'food', on:['day','night','away']},
  {t:'Esky and ice bricks', who:'Everyone', cat:'food', on:['day','night','away'], any:['beach','park','camping','pool','drive']},
  {t:'Lunch or a picnic', who:'Everyone', cat:'food', on:['day']},
  {t:'Breakfast things for the first morning', who:'Everyone', cat:'food', on:['night','away'], any:['drive','camping']},
  {t:'Food for the first night', who:'Everyone', cat:'food', on:['away'], any:['drive','camping']},
  {t:'Coffee and tea', who:'adults', cat:'food', on:['night','away'], any:['camping','drive']},
  {t:'Reusable shopping bag', who:'Everyone', cat:'food', on:['away']},

  // ---------- Tech ----------
  {t:'Phone chargers and a power bank', who:'Everyone', cat:'tech', on:['day','night','away']},
  {t:'iPad and headphones for the kids', who:'kids', cat:'tech', on:['night','away'], any:['drive','fly']},
  {t:'Camera, batteries and cards', who:'Everyone', cat:'tech', on:['away']},
  {t:'Power board', who:'Everyone', cat:'tech', on:['away']},
  {t:'Travel adapters', who:'Everyone', cat:'tech', on:['night','away'], any:['intl']},
  {t:'Baby monitor', who:'Isabel', cat:'tech', on:['night','away']},

  // ---------- Documents & money ----------
  {t:'Wallets, cards and some cash', who:'adults', cat:'docs', on:['day','night','away']},
  {t:'Driver’s licences', who:'adults', cat:'docs', on:['day','night','away'], any:['drive','fly']},
  {t:'Medicare card and private health card', who:'Everyone', cat:'docs', on:['night','away']},
  {t:'Booking confirmations (saved in Getaways)', who:'Everyone', cat:'docs', on:['night','away']},
  {t:'Passports (check expiry: 6+ months)', who:'each', cat:'docs', on:['night','away'], any:['intl']},
  {t:'Travel insurance details', who:'Everyone', cat:'docs', on:['away'], any:['fly']},
  {t:'Travel card or a little foreign cash', who:'adults', cat:'docs', on:['night','away'], any:['intl']},
  {t:'Entry forms or visas sorted (e.g. NZeTA)', who:'Everyone', cat:'docs', on:['night','away'], any:['intl']},
  {t:'Zoo or attraction passes', who:'Everyone', cat:'docs', on:['day'], any:['park','city']},

  // ---------- Car ----------
  {t:'Car seats in and checked', who:'kids', cat:'car', on:['day','night','away'], any:['drive']},
  {t:'Car snacks and drinks within reach', who:'Everyone', cat:'car', on:['day','night','away'], any:['drive']},
  {t:'Spare clothes within reach', who:'kids', cat:'car', on:['night','away'], any:['drive']},
  {t:'Sick bags and an old towel', who:'kids', cat:'car', on:['night','away'], any:['drive']},
  {t:'Car phone charger and playlists or audiobooks', who:'Everyone', cat:'car', on:['night','away'], any:['drive']},
  {t:'Rubbish bag for the car', who:'Everyone', cat:'car', on:['day','night','away'], any:['drive']},
  {t:'Sunshades for the windows', who:'kids', cat:'car', on:['day','night','away'], any:['drive']},
  {t:'Fuel up and check tyres', who:'adults', cat:'car', on:['away'], any:['drive']},
  {t:'Plan rest stops (every 2 hours)', who:'adults', cat:'car', on:['away'], any:['drive','long']},

  // ---------- Flight ----------
  {t:'Boarding passes in the wallet app', who:'Everyone', cat:'flight', on:['night','away'], any:['fly']},
  {t:'Carry-on: change of clothes for everyone', who:'Everyone', cat:'flight', on:['night','away'], any:['fly']},
  {t:'Liquids in a clear bag (100 ml each)', who:'Everyone', cat:'flight', on:['night','away'], any:['fly']},
  {t:'Plane snacks and empty drink bottles', who:'Everyone', cat:'flight', on:['night','away'], any:['fly']},
  {t:'Something to suck or drink on take-off (ears)', who:'kids', cat:'flight', on:['night','away'], any:['fly']},
  {t:'New little activities to unwrap on the plane', who:'kids', cat:'flight', on:['night','away'], any:['fly']},
  {t:'Kids’ headphones', who:'kids', cat:'flight', on:['night','away'], any:['fly']},
  {t:'Pram bag or gate-check tag', who:'Isabel', cat:'flight', on:['night','away'], any:['fly']},
  {t:'Car seats (or book them with the hire car)', who:'kids', cat:'flight', on:['night','away'], any:['fly']},
  {t:'Neck pillow', who:'adults', cat:'flight', on:['away'], any:['fly','long']},
  {t:'Luggage tags and weigh the bags', who:'Everyone', cat:'flight', on:['night','away'], any:['fly']},
  {t:'Book parking or a lift to the airport', who:'adults', cat:'flight', on:['night','away'], any:['fly']},

  // ---------- Faith ----------
  {t:'Bibles or the kids’ Bible', who:'Everyone', cat:'faith', on:['away']},
  {t:'Find a church to visit on Sunday', who:'adults', cat:'faith', on:['away'], any:['long']},

  // ---------- Dog ----------
  {t:'Dog food', who:'Dog', cat:'dog', on:['day','night','away'], q:n => n ? `${days(n)} days’` : ''},
  {t:'Bowls and water', who:'Dog', cat:'dog', on:['day','night','away']},
  {t:'Lead, collar and tag', who:'Dog', cat:'dog', on:['day','night','away']},
  {t:'Poo bags', who:'Dog', cat:'dog', on:['day','night','away']},
  {t:'Bed or blanket', who:'Dog', cat:'dog', on:['night','away']},
  {t:'Medication and flea treatment', who:'Dog', cat:'dog', on:['away']},
  {t:'Towel for wet or sandy paws', who:'Dog', cat:'dog', on:['day','night','away'], any:['beach','wet','camping']},
  {t:'Check the place is dog friendly', who:'Dog', cat:'dog', on:['night','away']},

  // ---------- Before we leave home ----------
  {t:'Book dog boarding or a sitter', who:'adults', cat:'home', on:['night','away'], notDog:1},
  {t:'Empty the fridge and take the bins out', who:'adults', cat:'home', on:['away']},
  {t:'Water the garden and pot plants (or set up the timer)', who:'adults', cat:'home', on:['night','away']},
  {t:'Lock windows and doors, set lights on a timer', who:'adults', cat:'home', on:['night','away']},
  {t:'Pause any deliveries and ask someone to grab the mail', who:'adults', cat:'home', on:['away'], any:['long']},
  {t:'Charge everything the night before', who:'Everyone', cat:'home', on:['night','away']},
  {t:'Check the weather and fire danger rating', who:'adults', cat:'home', on:['day','night','away'], any:['camping','park','hot']},
];

/* Build a list from the answers. Returns items [{id, t, who, cat, q}] */
export function buildList(o){
  const nights = Math.max(0, +o.nights || 0), on = nights === 0 ? 'day' : nights === 1 ? 'night' : 'away';
  const people = (o.who || []).filter(p => p !== 'Dog'), kids = people.filter(p => KIDS.includes(p)), adults = people.filter(p => !KIDS.includes(p));
  const tags = new Set([...(o.where || []), o.weather, o.mode, o.intl && o.mode === 'fly' ? 'intl' : null, nights >= 7 ? 'long' : null].filter(Boolean));
  const hasDog = (o.who || []).includes('Dog');
  const out = [];
  let n = 0;
  for(const it of LIB){
    if(!it.on.includes(on)) continue;
    if(it.any && !it.any.some(t => tags.has(t))) continue;
    if(it.who === 'Dog' && !hasDog) continue;
    if(it.notDog && hasDog) continue;
    if(it.cat === 'kids' && !kids.length || it.who === 'kids' && !kids.length) continue;
    if(KIDS.includes(it.who) && !people.includes(it.who)) continue;
    if((it.who === 'Thea' || it.who === 'Nathan') && !people.includes(it.who)) continue;
    const qv = it.q ? it.q(nights) : null, q = qv ? (typeof qv === 'number' ? '× ' + qv : qv) : '';
    const add = who => out.push({id:'p' + (++n), t:it.t, who, cat:it.cat, q, done:false});
    if(it.who === 'each') people.forEach(add);
    else if(it.who === 'kids') kids.length > 1 ? add('Kids') : kids.forEach(add);
    else if(it.who === 'adults') adults.length > 1 ? add('Adults') : adults.forEach(add);
    else add(it.who);
  }
  return out;
}
export const nightsLabel = n => n == 0 ? 'Day trip' : n == 1 ? '1 night' : `${n} nights`;
