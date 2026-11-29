/*
  Top 5 Google reviews ("Most relevant" order) for Hojra Restaurant,
  collected 29 November 2026 from the Google Maps listing.
  Review text is verbatim (whitespace tidied, emoji removed). Relative dates
  ("2 months ago") were converted to the month they refer to, and surnames
  shortened to an initial. Photos are the reviewers' own,
  saved in public/images/reviews/.
*/

export interface Review {
  name: string;
  localGuide: string;
  rating: number;
  month: string;
  text: string;
  photos: { src: string; alt: string }[];
}

export const reviewSummary = {
  rating: 4.6,
  count: 190,
  source: "Google",
  url: "https://www.google.com/maps/place/Hojra+Restaurant/@52.4218291,-1.8371591,17z/data=!4m8!3m7!1s0x4870b9afc83cda77:0x2791f452694820a8!8m2!3d52.4218291!4d-1.8371591!9m1!1b1",
};

export const reviews: Review[] = [
  {
    name: "S. L.",
    localGuide: "Local Guide · 50 reviews",
    rating: 5,
    month: "September 2026",
    text:
      "First time trying this restaurant. It didn't disappoint. Service was with a smile from the off. Courteous and helpful staff. Really lovely food. Fresh and good price point. The rice and grilled meats were very tasty. Salad naan and sauces very nice too. The chappli kebab was my favourite. Good portion sizes I thought.\nWould definitely revist. Had a lovely time.",
    photos: [
      { src: "/images/reviews/sl-1.jpg", alt: "Mixed grill platter with chapli kebab, chicken tikka and saffron rice" },
      { src: "/images/reviews/sl-2.jpg", alt: "Kebab platter with naan and grilled peppers" },
    ],
  },
  {
    name: "Hamza K.",
    localGuide: "Local Guide · 19 reviews",
    rating: 5,
    month: "November 2026",
    text:
      "I visited Hojra Restaurant and ordered chicken karahi, Afghan rice pulao, garlic naan and salad. Everything was delicious, and I really enjoyed the food. The restaurant has a nice, quiet and relaxing environment. I will definitely visit again. Highly recommended!",
    photos: [{ src: "/images/reviews/hamza-1.jpg", alt: "Afghan rice pulao, naan and sauces on a table" }],
  },
  {
    name: "Zakiyyah A.",
    localGuide: "Local Guide · 101 reviews",
    rating: 5,
    month: "November 2026",
    text:
      "Excellent customer service. Wanted to have a try of everything as we love afghani food. We ordered this curry which came in a teapot. The lamb was soooo soft. I loved it. The mixed platter for 2. Mango lassi was really good.\nPrices are reasonable for the area. Portion sizes were good.\nThe restaurant for a Tuesday evening had several tables occupied which was nice to see. It's clean. I love the set up.\nThere's parking for about 4 cars at the back and then road parking at the front.",
    photos: [
      { src: "/images/reviews/zakiyyah-1.jpg", alt: "Lamb curry served in a ceramic teapot" },
      { src: "/images/reviews/zakiyyah-2.jpg", alt: "Mixed kebab platter with rice" },
    ],
  },
  {
    name: "Sabrina K.",
    localGuide: "Local Guide · 29 reviews",
    rating: 5,
    month: "August 2026",
    text:
      "Thank you so much for the wonderful hospitality! The staff were incredibly professional, warm, and welcoming, and the food was honestly 10/10. The chapli kebabs were absolutely the best we've had in Birmingham!\nWe're so lucky to have such a fantastic restaurant right on our doorstep. We'll definitely be back with the whole family. Highly recommended ..thank you for a lovely experience!",
    photos: [
      { src: "/images/reviews/sabrina-1.jpg", alt: "Chapli kebabs with lemon and onion in a takeaway tray" },
      { src: "/images/reviews/sabrina-2.jpg", alt: "Saffron rice and lamb in takeaway trays" },
    ],
  },
  {
    name: "Mike L.",
    localGuide: "Local Guide · 15 reviews",
    rating: 5,
    month: "November 2026",
    text:
      "Top find! We were staying at the Premier Inn nearby and found this on Google Reviews - not disappointed!! The place was packed but the staff were really friendly and looked after us - food was very good and reasonably priced too - recommended if you are in the area.",
    photos: [{ src: "/images/reviews/mike-1.jpg", alt: "Kebab platter with naan, grilled tomato and salad" }],
  },
];
