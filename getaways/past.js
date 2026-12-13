/* =====================================================================
   Getaways: past trips from the old "Schedule / Budget" spreadsheet
   (tabs for 2020, 2022, 2023 and 2024), written once so the family can
   look back on old plans. Amounts are as the sheet had them; $0 or blank
   in the sheet is left blank here. The 2027 tab isn't imported: NZ 2027
   is being planned from scratch.
   ===================================================================== */
const D = (trip, date, f) => ({id: trip + '_' + date, trip, date, ...f});
const B = (trip, n, f) => ({id: trip + '-b' + n, trip, at: n, ...f});
const air = id => 'https://www.airbnb.com.au/rooms/' + id;
const SHEET = 'From the old spreadsheet.';

/* ---------- New Zealand 2020 (cancelled; refunds and credits) ---------- */
const T20 = 'past-nz-2020';
const nz2020 = {
  trip: {id:T20, name:'New Zealand 2020 (cancelled)', from:'2020-07-04', to:'2020-07-19', places:['Auckland','Christchurch','Tekapo','Wanaka','Queenstown'], cur2:'', rate:0, colour:'peri', createdAt:1, by:'Spreadsheet', past:true,
    note:'Cancelled before the trip. The sheet tracked refunds and credits for each booking (total listed: $2,415.74).'},
  days: [
    D(T20,'2020-07-04',{where:'Adelaide → Auckland', travel:'Flight', doing:'Dinner at the Sky Tower', cost:'250'}),
    D(T20,'2020-07-05',{where:'Auckland', doing:'Hobbiton'}),
    D(T20,'2020-07-06',{where:'Auckland → Christchurch', travel:'Flight'}),
    D(T20,'2020-07-07',{where:'Christchurch → Tekapo', travel:'Drive'}),
    D(T20,'2020-07-08',{where:'Tekapo', doing:'Mount Cook National Park'}),
    D(T20,'2020-07-09',{where:'Tekapo', doing:'Mount Cook National Park'}),
    D(T20,'2020-07-10',{where:'Tekapo → Wanaka', travel:'Drive'}),
    D(T20,'2020-07-11',{where:'Wanaka', doing:'Glaciers'}),
    D(T20,'2020-07-12',{where:'Wanaka', doing:'Chill day'}),
    D(T20,'2020-07-13',{where:'Wanaka', doing:'Roys Peak'}),
    D(T20,'2020-07-14',{where:'Wanaka → Queenstown', travel:'Drive'}),
    D(T20,'2020-07-15',{where:'Queenstown', doing:'Arrowtown'}),
    D(T20,'2020-07-16',{where:'Queenstown', doing:'Milford Sound'}),
    D(T20,'2020-07-17',{where:'Queenstown', doing:'Chill day'}),
    D(T20,'2020-07-18',{where:'Queenstown', doing:'Luge & dinner'}),
    D(T20,'2020-07-19',{where:'Queenstown → Adelaide', travel:'Flight'})
  ],
  bookings: [
    B(T20,1,{kind:'stay', name:'Hotel Grand Windsor', place:'Auckland', from:'2020-07-04', to:'2020-07-06', status:'cancelled', notes:'Refund unsure in the sheet (“?”).'}),
    B(T20,2,{kind:'stay', name:'Novotel Airport', place:'Christchurch', from:'2020-07-06', to:'2020-07-07', cost:'212.78', status:'cancelled', notes:'Non-refundable booking, but automatically refunded.'}),
    B(T20,3,{kind:'stay', name:'Skyrim Lodge', place:'Tekapo', from:'2020-07-07', to:'2020-07-10', cost:'569', status:'cancelled', notes:'Free cancellation before 6 June. Booking cancelled; hadn’t paid.'}),
    B(T20,4,{kind:'stay', name:'The Old Mill', place:'Wanaka', from:'2020-07-10', to:'2020-07-14', cost:'258', status:'cancelled', notes:'Free cancellation until 26 June. Cancelled; refund of $257.60.'}),
    B(T20,5,{kind:'stay', name:'Queenstown Airbnb', place:'Queenstown', from:'2020-07-14', to:'2020-07-19', cost:'458', status:'cancelled', notes:'Sheet listed $500. The host offered a full refund; cancelled and REFUNDED. (Part 2 payment had been due 29 June.)'}),
    B(T20,6,{kind:'flight', name:'Flights to NZ (Virgin, via Webjet)', from:'2020-07-04', status:'cancelled', notes:'Cancel or refund through Webjet; might come with a fee.'}),
    B(T20,7,{kind:'flight', name:'Flights between the islands', from:'2020-07-06', status:'cancelled', notes:'Not refundable; could be changed for a fee.'}),
    B(T20,8,{kind:'flight', name:'Flights home (Qantas)', from:'2020-07-19', cost:'943', status:'cancelled', notes:'Cancelled; Qantas offered a credit.'}),
    B(T20,9,{kind:'car', name:'Car rental', from:'2020-07-07', cost:'394.76', status:'cancelled', notes:'Free cancellation before pick-up (12 pm, 7 July). Cancelled.'}),
    B(T20,10,{kind:'car', name:'Car insurance', from:'2020-07-07', cost:'107.6', status:'cancelled', notes:'Cancelled.'})
  ],
  costs: [], credits: [], items: []
};

/* ---------- New Zealand 2022 ---------- */
const T22 = 'past-nz-2022';
const nz2022 = {
  trip: {id:T22, name:'New Zealand 2022', from:'2022-07-27', to:'2022-08-11', places:['Auckland','Hokitika','Twizel','Te Anau','Queenstown'], cur2:'', rate:0, colour:'sky', createdAt:2, by:'Spreadsheet', past:true},
  days: [
    D(T22,'2022-07-27',{where:'Adelaide → Auckland', travel:'Qantas, leave Adelaide 6:05 am', cost:'352'}),
    D(T22,'2022-07-28',{where:'Auckland', doing:'Hobbiton'}),
    D(T22,'2022-07-29',{where:'Auckland → Christchurch → Hokitika', travel:'Air New Zealand, leave Auckland 7 am, arrive Christchurch 8:30 am', cost:'1450', notes:'$1,450 as listed in the sheet'}),
    D(T22,'2022-07-30',{where:'Hokitika', doing:'Franz Josef Glacier'}),
    D(T22,'2022-07-31',{where:'Hokitika → Twizel', travel:'Drive', food:'Fairlie Bakehouse'}),
    D(T22,'2022-08-01',{where:'Twizel', doing:'Dark Sky Project'}),
    D(T22,'2022-08-02',{where:'Twizel'}),
    D(T22,'2022-08-03',{where:'Twizel'}),
    D(T22,'2022-08-04',{where:'Twizel → Te Anau', travel:'Drive'}),
    D(T22,'2022-08-05',{where:'Te Anau', doing:'Milford Sound cruise'}),
    D(T22,'2022-08-06',{where:'Te Anau → Queenstown', travel:'Drive'}),
    D(T22,'2022-08-07',{where:'Queenstown'}),
    D(T22,'2022-08-08',{where:'Queenstown', doing:'Horse riding'}),
    D(T22,'2022-08-09',{where:'Queenstown'}),
    D(T22,'2022-08-10',{where:'Queenstown'}),
    D(T22,'2022-08-11',{where:'Queenstown → Adelaide', travel:'Qantas, leave Queenstown 1:30 pm (QF730)'})
  ],
  bookings: [
    B(T22,1,{kind:'stay', name:'Hotel Fitzroy (via LE)', place:'Auckland', from:'2022-07-27', to:'2022-07-29', status:'booked', notes:'Free cancellation before 25 July 2022.'}),
    B(T22,2,{kind:'stay', name:'Hokitika Airbnb', place:'Hokitika', from:'2022-07-29', to:'2022-07-31', status:'booked', notes:'Free cancellation before 24 July. Pay 50% now, 50% on 16 July 2022.'}),
    B(T22,3,{kind:'stay', name:'Twizel Airbnb', place:'Twizel', from:'2022-07-31', to:'2022-08-04', status:'booked', notes:'Free cancellation before 26 July. Pay 50% now, 50% on 18 July 2022.'}),
    B(T22,4,{kind:'stay', name:'Te Anau Airbnb', place:'Te Anau', from:'2022-08-04', to:'2022-08-06', status:'booked', notes:'Free cancellation before 30 July. Pay 50% now, 50% on 22 July 2022.'}),
    B(T22,5,{kind:'stay', name:'Queenstown Airbnb', place:'Queenstown', from:'2022-08-06', to:'2022-08-11', status:'booked', notes:'Free cancellation before 1 August. Pay 50% now, 50% on 24 July 2022.'})
  ],
  costs: [{id:T22 + '-c1', trip:T22, name:'Travel insurance', cat:'insurance', amount:'246.6', cur:'AUD', paid:true, at:1}],
  credits: [
    {id:T22 + '-r1', trip:T22, what:'Qantas (Webjet)', credit:'', used:'', validUntil:'', ref:'BRHGSI', note:'Sheet: $445.64 per person · Credit: Yes · 1:30 pm leave'},
    {id:T22 + '-r2', trip:T22, what:'Virgin (Webjet)', credit:'', used:'', validUntil:'2023-07-31', ref:'15439616 or BQK9Q0', note:'Sheet: $391.99 per person · Credit: No · Book until 31 July 2022 but travel until 31 July 2023'},
    {id:T22 + '-r3', trip:T22, what:'Air New Zealand', credit:'', used:'', validUntil:'', ref:'S386FH', note:'Sheet: $156 · Credit: Yes · 7 am – 8:25 am'}
  ],
  items: []
};

/* ---------- New Zealand 2023 ---------- */
const T23 = 'past-nz-2023';
const nz2023 = {
  trip: {id:T23, name:'New Zealand 2023', from:'2023-05-26', to:'2023-06-11', places:['Christchurch','Greymouth','Franz Josef','Twizel','Wanaka','Queenstown'], cur2:'', rate:0, colour:'butter', createdAt:3, by:'Spreadsheet', past:true},
  days: [
    D(T23,'2023-05-26',{where:'Christchurch', food:'Black Burger'}),
    D(T23,'2023-05-27',{where:'Christchurch → Greymouth', travel:'Drive', doing:'Akaroa'}),
    D(T23,'2023-05-28',{where:'Greymouth → Franz Josef', travel:'Drive', doing:'Hokitika Gorge, Franz Josef hike'}),
    D(T23,'2023-05-29',{where:'Franz Josef → Twizel', travel:'Drive'}),
    D(T23,'2023-05-30',{where:'Twizel', doing:'Fairlie Bakery, salmon cook'}),
    D(T23,'2023-05-31',{where:'Twizel', doing:'Lake Tekapo, Hydro Cafe'}),
    D(T23,'2023-06-01',{where:'Twizel', doing:'Mount Cook, Lake Ohau'}),
    D(T23,'2023-06-02',{where:'Twizel → Wanaka', travel:'Drive', doing:'Scroggin'}),
    D(T23,'2023-06-03',{where:'Wanaka', doing:'Roys Peak hike'}),
    D(T23,'2023-06-04',{where:'Wanaka', doing:'Mount Aspiring National Park'}),
    D(T23,'2023-06-05',{where:'Wanaka'}),
    D(T23,'2023-06-06',{where:'Wanaka → Queenstown', travel:'Drive'}),
    D(T23,'2023-06-07',{where:'Queenstown', food:'Flame'}),
    D(T23,'2023-06-08',{where:'Queenstown', doing:'Glenorchy'}),
    D(T23,'2023-06-09',{where:'Queenstown', doing:'Queenstown Hill'}),
    D(T23,'2023-06-10',{where:'Queenstown', food:'Ferg'}),
    D(T23,'2023-06-11',{where:'Queenstown → Adelaide', travel:'Flight'})
  ],
  bookings: [
    B(T23,1,{kind:'stay', name:'Christchurch Airbnb', place:'Christchurch', from:'2023-05-26', to:'2023-05-27', status:'booked', notes:'Second half paid on 11 May 2023.'}),
    B(T23,2,{kind:'stay', name:'Greymouth Airbnb', place:'Greymouth', from:'2023-05-27', to:'2023-05-28', status:'booked', notes:'Second half paid on 18 May 2023.'}),
    B(T23,3,{kind:'stay', name:'Franz Josef Hotel', place:'Franz Josef', from:'2023-05-28', to:'2023-05-29', status:'booked', notes:'Pay at the venue. Breakfast included.'}),
    B(T23,4,{kind:'stay', name:'Twizel Airbnb', place:'Twizel', from:'2023-05-29', to:'2023-06-02', status:'booked', notes:'Second half paid on 20 May 2023.'}),
    B(T23,5,{kind:'stay', name:'Wanaka Airbnb', place:'Wanaka', from:'2023-06-02', to:'2023-06-06', status:'booked', notes:'Second half paid on 24 May 2023.'}),
    B(T23,6,{kind:'stay', name:'Queenstown Airbnb', place:'Queenstown', from:'2023-06-06', to:'2023-06-11', status:'booked', notes:'Second half paid on 24 May 2023.'})
  ],
  costs: [], credits: [], items: []
};

/* ---------- Great Ocean Road 2024 ---------- */
const T24 = 'past-gor-2024';
const gor2024 = {
  trip: {id:T24, name:'Great Ocean Road 2024', from:'2024-12-15', to:'2024-12-23', places:['Bordertown','Lorne','Port Fairy','Nhill'], cur2:'', rate:0, colour:'blush', createdAt:4, by:'Spreadsheet', past:true},
  days: [
    D(T24,'2024-12-15',{where:'Adelaide → Bordertown', travel:'Drive'}),
    D(T24,'2024-12-16',{where:'Bordertown → Lorne', travel:'Drive'}),
    D(T24,'2024-12-17',{where:'Lorne', doing:'Bells Beach & Torquay'}),
    D(T24,'2024-12-18',{where:'Lorne'}),
    D(T24,'2024-12-19',{where:'Lorne', doing:'Apollo Bay & Cape Otway'}),
    D(T24,'2024-12-20',{where:'Lorne → Port Fairy', travel:'Drive'}),
    D(T24,'2024-12-21',{where:'Port Fairy'}),
    D(T24,'2024-12-22',{where:'Port Fairy → Nhill', travel:'Drive'}),
    D(T24,'2024-12-23',{where:'Nhill → Mount Barker', travel:'Drive home'})
  ],
  bookings: [
    B(T24,1,{kind:'stay', name:'Karnak', place:'Bordertown', from:'2024-12-15', to:'2024-12-16', link:air('1165530520358503982'), status:'booked'}),
    B(T24,2,{kind:'stay', name:'Honeysuckle', place:'Lorne', from:'2024-12-16', to:'2024-12-20', link:air('11591528'), status:'booked'}),
    B(T24,3,{kind:'stay', name:'Killylea', place:'Port Fairy', from:'2024-12-20', to:'2024-12-22', link:air('48889689'), cost:'320', status:'booked'}),
    B(T24,4,{kind:'stay', name:'Country Unit', place:'Nhill', from:'2024-12-22', to:'2024-12-23', link:air('1228013034312822615'), status:'booked'})
  ],
  costs: [
    {id:T24 + '-c1', trip:T24, name:'Food', cat:'food', amount:'400', cur:'AUD', paid:false, at:1},
    {id:T24 + '-c2', trip:T24, name:'Activities / petrol (second total in the sheet)', cat:'car', amount:'400', cur:'AUD', paid:false, at:2}
  ],
  credits: [], items: []
};

const ALL = [nz2020, nz2022, nz2023, gor2024];
export const PAST_WRITES = [
  ['trip_trips', ALL.map(x => x.trip)],
  ['trip_days', ALL.flatMap(x => x.days)],
  ['trip_bookings', ALL.flatMap(x => x.bookings)],
  ['trip_costs', ALL.flatMap(x => x.costs)],
  ['trip_credits', ALL.flatMap(x => x.credits)],
  ['trip_log', ALL.map((x, i) => ({id:x.trip.id + '-log', trip:x.trip.id, who:'Getaways', text:'brought this trip in from the old spreadsheet', at:Date.UTC(2026, 11, 13) + i}))]
];
export const SHEET_NOTE = SHEET;
