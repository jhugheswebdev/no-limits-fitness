// The preview uses temporary photographs. Replace like-named files in public/media
// or change the filenames below. Keep the three pillar images static.
const media = (file) => import.meta.env.BASE_URL + "media/" + file;

export const hero = {
  image: media("hero.webp?v=3"),
  smallImage: media("hero-small.webp?v=3"),
  video: media("preview.mp4?v=3"), // Use null for the poster alone.
  alt: "Three friends laughing together after a group workout",
};

export const skyline = media("austin.webp");
export const instagram = "https://www.instagram.com/nolimits_atx/";
const intake = "https://ltrainlitfitness.typeform.com/to/grrqcRxH";
export const questionnaires = {
  workout: intake,
  community: intake,
};

const trainingPhoto = media("train.webp?v=3");
export const eventCover = media("field-day.webp?v=3");

export const pillars = [
  {
    id: "training",
    title: "Train",
    image: trainingPhoto,
    alt: "Lifting dumbbells during a strength session",
    text: "We lift together and make time for mobility and recovery. Those count, too.",
  },
  {
    id: "community",
    title: "Connect",
    image: media("connect.webp"),
    alt: "Friends laughing together at sunset",
    text: "It starts with a high five between sets. Pretty soon you’re making weekend plans.",
  },
  {
    id: "lifestyle",
    title: "Live",
    image: media("live.webp"),
    alt: "A crowd dancing under a disco ball",
    text: "Pick a side for tug-of-war at field day or meet us on the dance floor.",
  },
];

// Keep unconfirmed dates null. The calendar preview supplies illustrative dates separately.
const examples = [
  {
    title: "Trail run & coffee",
    category: "Outdoors",
    image: media("trail.webp"),
    description: "Start the morning with a walk or run along the water. Pick your pace, then meet back up for coffee and a chance to get to know the crew.",
    date: null, location: null, url: null,
  },
  {
    title: "Cold plunge social",
    category: "Recovery",
    image: media("recovery.webp"),
    description: "Take a breather between workouts. Join the group for a cold plunge or come hang out by the water and catch up with friends.",
    date: null, location: null, url: null,
  },
  {
    title: "No Limits field day",
    category: "Community",
    image: eventCover,
    description: "Grab a spot on a team for relay races, tug-of-war and a little friendly competition. Come solo or bring a friend. We’ll sort out teams when you arrive.",
    date: null, location: null, url: null,
  },
];

// Once connected, an empty calendar must stay empty, even in development.
export const events = __CALENDAR_EVENTS__ ?? (import.meta.env.DEV ? examples : []);
