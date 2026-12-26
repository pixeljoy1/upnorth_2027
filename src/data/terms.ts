/**
 * Terms and policies: the full text of "House Rules" and "Disclaimer & Policies" on the current website, brought over on
 * 26 December 2026 because UpNorth asked for it. Meaning, figures and conditions are theirs: only spelling, plain slips and
 * layout were touched, and the booking and cancelling terms, printed on both pages, appear once. Change a condition here only when UpNorth says so.
 */
type Rule = { name: string; text: string | string[] };
export const booking = [
  'Your reservation is confirmed only after we receive a 50% advance payment for the duration of the stay, by bank transfer or cash deposit. Kindly check availability with us before making any advance payment.',
];
export const times = [
  { name: 'Check-in', time: '1:00 PM', text: 'Any time after 1:00 PM on the day the reservation starts. No early check-in without prior consent.' },
  { name: 'Check-out', time: '11:00 AM', text: 'Any time before 11:00 AM on the day the reservation ends. No late check-out without prior consent.' },
];
export const cancelling = {
  lead: 'Cancellations are not accepted over the phone. All cancellations must be made in writing.',
  bands: [
    { when: 'Request received 30 clear days or more before the scheduled date of check-in', back: '80% of the advance is refunded' },
    { when: 'Request received 15 to 29 days before', back: '50% of the advance is refunded' },
    { when: 'Request received less than 15 days before the date of arrival', back: 'No refund' },
  ],
  rest: [
    'Reducing the length of stay on arrival will attract retention or penalty charges for the full length of stay.',
    'Cancellation upon arrival, no-show, early departure, change of dates and partial cancellation are all treated as cancellation. No refund will be given and 100% retention will be charged.',
    'All disputes are subject to Kullu jurisdiction.',
  ],
};
export const refunds = [
  'When you cancel a booking and are entitled to a refund, we will instruct the refund right away. The processing will take 2 to 4 weeks until the whole amount shows on your credit card statement. Reasons for this are the billing cycle of your credit card company and the processing time of the bank. The refund amount depends on numerous factors, such as the hotel’s cancellation policy, the time of cancellation and processing fees. For more details see the cancellation policy above.',
  'If a reservation that you make is not confirmed, we will not charge you anything on your credit card, and we will release the whole amount that was held on it immediately. After we do this, it will still take a maximum of 2 to 4 weeks for the bank to process it and for the money to show on your credit card.',
];
export const houseLead = 'We do not run a hotel. Instead we offer you a place with a quiet, peaceful and rustic environment. To make everyone’s stay comfortable we have some house rules. Please make sure you read and fully understand them before you make any reservation. If anything is unclear, contact us and we will explain in further detail.';
export const house: Rule[] = [
  { name: 'Food and beverages', text: ['Food and beverages are served only in the dining area and gazebo. There is no room service, and eatables will not be served in huts or tents.', 'Breakfast 7:30 to 10:30 AM. Lunch 1:30 to 3:00 PM. Dinner 7:30 to 10:00 PM.', 'Freshly prepared meals from our kitchen are provided. We are unable to provide any service after 10:00 PM.'] },
  { name: 'Smoking', text: 'Smoking is allowed only outdoors, in designated areas.' },
  { name: 'Pets', text: 'Pets are not allowed.' },
  { name: 'Occupancy', text: 'The number of guests cannot exceed the count mentioned at the time of booking.' },
  { name: 'Heating', text: ['We do not have air conditioning in our huts or tents. Fans are installed in the huts and the dining area only.', 'For heating in winter, electric room heaters can be provided on request at an extra cost. For safety, guests are advised to use the heaters only while they are awake and to switch them off before going to sleep.'] },
  { name: 'Bonfire', text: 'A bonfire is permitted only in the garden area and is chargeable. We cannot offer it in snow or rain.' },
  { name: 'Illegal activities', text: 'Any illegal activity, including the use of narcotics, prostitution and so on, is strictly prohibited.' },
  { name: 'Waste', text: 'Please do not dump waste, tissue paper or anything that may block the toilets or water channel. Please turn off lights and taps when they are not in use.' },
  { name: 'Laundry', text: 'Washing clothes inside the bathrooms is strictly not allowed. We have an in-house laundry service, which is chargeable.' },
  { name: 'Linens', text: 'Linens are changed on alternate days. You can ask for fresh bath towels daily.' },
  { name: 'Housekeeping', text: 'Housekeeping is provided once a day only.' },
  { name: 'Power backup', text: 'Power cuts are rare. When they happen, the generator runs only during the night, up to 12, and in the morning from 7 to 11 AM.' },
  { name: 'ID proof', text: 'A valid photo ID is mandatory for each individual guest upon arrival.' },
  { name: 'Damage', text: 'Any breakage or damage by guests to any items in the house will be charged at actual cost.' },
  { name: 'Valuables', text: 'We are not responsible for any loss or theft of valuables left open and unsecured.' },
  { name: 'Candles and fire', text: 'Lighting candles or any fire items inside huts or tents is not allowed.' },
  { name: 'Garden', text: 'Please do not pluck fruits and flowers.' },
  { name: 'Other guests', text: 'Guests are expected to maintain decorum during their stay. Every other in-house guest needs their privacy and wishes to enjoy their stay.' },
  { name: 'Drivers', text: 'We can provide meals to drivers, which are chargeable, but we do not have accommodation for drivers.' },
  { name: 'Care of the huts and tents', text: 'Guests are earnestly requested to treat the huts and tents with care. It is our utmost priority to maintain the property. Please notify the owner immediately of any maintenance problem, so that it can be remedied as soon as possible.' },
];
export const privacy = [
  'This privacy policy sets out the data processing practices carried out through the use of the Internet and the World Wide Web by all companies of UpNorth, Naggar.',
  'UpNorth, Naggar collects personal information from visitors to this website through the use of enquiry and reservation forms, and every time you email us your details. We also collect information automatically about your visit to our website. You may also give UpNorth, Naggar personal information using the Internet. UpNorth, Naggar may use this information to contact you, by email or other methods. This information may be used, for example, to inform you of special promotions, price offers and so on.',
  'UpNorth, Naggar respects your right of privacy. If you tell us that you do not wish to have this information used, we will respect your wishes. If you have any requests concerning your personal information, or any queries about the capture, storage and use of personal information, please contact the Marketing Department.',
  'UpNorth websites may contain links to other websites. UpNorth, Naggar is not responsible for the privacy practices or content of these websites. A link to another website does not mean that UpNorth endorses or accepts any responsibility for that site. Please be aware when visiting other sites that UpNorth has no control over their content. Please also make sure that you have taken precautions so that any downloads from these sites are free of any virus or any other items that may cause destruction.',
  'The Internet is a global environment, and using it to collect and process personal data necessarily involves the transmission of data on an international basis. Therefore, by browsing this website and communicating electronically with us, you acknowledge and agree to our processing of personal data in this way.',
];
