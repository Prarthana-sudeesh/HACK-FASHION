// Event Stylist: plan an outfit for a specific life event (Christmas dinner,
// a baptism, a wedding, a job interview…). The dress code is either taken from
// the invitation or inferred from the event, the venue and the time of day.
// Outfits come from the user's closet; when nothing fits we say so and build
// shopping searches (new and second-hand) for exactly the missing pieces.
// Pure and deterministic, so it is fully tested.

import { colourFamily, hexToHsl, isNeutral, nameColour, outfitHarmony, paletteFit } from "./colors";
import { outfitFromGarments, outfitWarmth, targetWarmth } from "./stylist";
import type { ShoppingQuery } from "./shopping";
import type { Category, Garment, Occasion, Outfit, Palette } from "./types";

// ---------- Dress codes ----------

/** Formality scale: 0 athletic · 1 casual · 2 smart casual · 3 business · 4 formal · 5 white tie. */
export const DRESS_CODE_IDS = ["white-tie", "black-tie", "formal", "cocktail", "semi-formal", "business", "smart-casual", "casual", "active"] as const;
export type DressCodeId = (typeof DRESS_CODE_IDS)[number];

type ShopSlot = "dress" | "top" | "bottom" | "shoes" | "outerwear";

export interface DressCode {
  id: DressCodeId;
  name: string;
  level: number;
  summary: string;
  denimOk: boolean;
  trainersOk: boolean;
  /** What to search for when a slot is missing. */
  shop: Record<ShopSlot, string>;
}

export const DRESS_CODES: DressCode[] = [
  {
    id: "white-tie",
    name: "White tie",
    level: 5,
    summary: "The most formal code: floor-length gowns, or a tailcoat with white bow tie.",
    denimOk: false,
    trainersOk: false,
    shop: { dress: "floor length evening gown", top: "formal dress shirt", bottom: "formal tailored trousers", shoes: "patent evening shoes", outerwear: "evening wrap" },
  },
  {
    id: "black-tie",
    name: "Black tie",
    level: 4.7,
    summary: "Evening formal: a long or elegant gown, or a tuxedo / dark tailored suit.",
    denimOk: false,
    trainersOk: false,
    shop: { dress: "long evening gown", top: "silk evening top", bottom: "tuxedo trousers", shoes: "evening heels", outerwear: "tuxedo jacket" },
  },
  {
    id: "formal",
    name: "Formal (black tie optional)",
    level: 4.2,
    summary: "Dressy and polished: a midi or long dress, or a dark suit. Rich fabrics welcome.",
    denimOk: false,
    trainersOk: false,
    shop: { dress: "formal midi dress", top: "satin blouse", bottom: "tailored wide leg trousers", shoes: "dressy heels", outerwear: "tailored blazer" },
  },
  {
    id: "cocktail",
    name: "Cocktail",
    level: 3.7,
    summary: "Knee to midi dresses, sharp separates or a suit without a tie. Fun with polish.",
    denimOk: false,
    trainersOk: false,
    shop: { dress: "cocktail dress", top: "satin top", bottom: "tailored trousers", shoes: "block heels", outerwear: "cropped blazer" },
  },
  {
    id: "semi-formal",
    name: "Semi-formal",
    level: 3.3,
    summary: "A step below cocktail: smart dresses, blouses with skirts or trousers, a blazer.",
    denimOk: false,
    trainersOk: false,
    shop: { dress: "midi dress", top: "silk blouse", bottom: "midi skirt", shoes: "smart flats", outerwear: "blazer" },
  },
  {
    id: "business",
    name: "Business / office smart",
    level: 3.0,
    summary: "Tailoring and clean lines: blazer, trousers or skirt, a simple top, smart shoes.",
    denimOk: false,
    trainersOk: false,
    shop: { dress: "shift dress", top: "button up shirt", bottom: "tailored trousers", shoes: "loafers", outerwear: "blazer" },
  },
  {
    id: "smart-casual",
    name: "Smart casual",
    level: 2.3,
    summary: "Relaxed but put-together: dark jeans or chinos, a nice top or knit, clean shoes.",
    denimOk: true,
    trainersOk: true,
    shop: { dress: "knit midi dress", top: "fine knit jumper", bottom: "dark straight jeans", shoes: "leather ankle boots", outerwear: "wool coat" },
  },
  {
    id: "casual",
    name: "Casual",
    level: 1.3,
    summary: "Comfort first: jeans, tees, knits and trainers are all fine.",
    denimOk: true,
    trainersOk: true,
    shop: { dress: "casual day dress", top: "cotton t-shirt", bottom: "straight jeans", shoes: "white trainers", outerwear: "denim jacket" },
  },
  {
    id: "active",
    name: "Active / outdoor",
    level: 0.5,
    summary: "Technical, comfortable layers and proper footwear for moving.",
    denimOk: false,
    trainersOk: true,
    shop: { dress: "sports dress", top: "breathable sports top", bottom: "leggings", shoes: "trail trainers", outerwear: "waterproof jacket" },
  },
];

export const dressCodeById = (id: DressCodeId): DressCode => DRESS_CODES.find((d) => d.id === id) ?? DRESS_CODES[6];

/** The nearest dress code to a formality level. White tie is never guessed: it has to be on the invite. */
export function codeForLevel(level: number, allowWhiteTie = false): DressCode {
  const pool = DRESS_CODES.filter((d) => d.id !== "white-tie" || allowWhiteTie);
  return pool.reduce((best, d) => (Math.abs(d.level - level) < Math.abs(best.level - level) ? d : best), pool[0]);
}

// ---------- Events ----------

export const EVENT_CATEGORIES = [
  "Holidays & seasonal",
  "Family & milestones",
  "Religious & ceremonies",
  "Weddings & romance",
  "Parties & nightlife",
  "Work & career",
  "Culture & going out",
  "Outdoors & active",
] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export type TimeOfDay = "daytime" | "evening";

export interface ColourNote {
  hex: string;
  name: string;
}

export interface EventType {
  id: string;
  name: string;
  category: EventCategory;
  /** Typical formality before venue and time are considered. */
  level: number;
  /** Words that identify the event in free text ("christening" → baptism). */
  keywords: string[];
  time: TimeOfDay;
  /** Colours that suit the event (festive, seasonal or traditional). */
  prefer?: ColourNote[];
  /** Colour rules to respect. */
  avoid?: "white" | "bright" | "all-black";
  /** Cover shoulders and knees (religious or traditional settings). */
  modest?: boolean;
  /** Prefer flat or block heels (grass, sand, lots of standing or walking). */
  flats?: boolean;
  tips: string[];
}

const RED = { hex: "#b3202a", name: "red" };
const GREEN = { hex: "#1f5a3d", name: "forest green" };
const GOLD = { hex: "#c9a13b", name: "gold" };
const BURGUNDY = { hex: "#6d1a2a", name: "burgundy" };
const SILVER = { hex: "#c0c0c8", name: "silver" };
const BLACK = { hex: "#151515", name: "black" };
const NAVY = { hex: "#1f2a44", name: "navy" };
const PASTEL_PINK = { hex: "#f2c4d0", name: "blush pink" };
const PASTEL_BLUE = { hex: "#bcd4ea", name: "powder blue" };
const SAGE = { hex: "#9caf88", name: "sage" };
const CREAM = { hex: "#efe3c8", name: "cream" };
const EMERALD = { hex: "#137a55", name: "emerald" };
const SAFFRON = { hex: "#e8a317", name: "saffron" };
const FUCHSIA = { hex: "#c2297a", name: "fuchsia" };
const GREY = { hex: "#6b6b6b", name: "charcoal" };
const ORANGE = { hex: "#d8662a", name: "pumpkin orange" };
const CAMEL = { hex: "#c19a6b", name: "camel" };
const CORAL = { hex: "#f08a6c", name: "coral" };

export const EVENTS: EventType[] = [
  // Holidays & seasonal
  { id: "christmas-dinner", name: "Christmas dinner", category: "Holidays & seasonal", level: 2.5, keywords: ["christmas dinner", "christmas lunch", "christmas day", "xmas dinner", "xmas"], time: "evening", prefer: [RED, GREEN, BURGUNDY, GOLD], tips: ["Festive but comfortable: you'll be sitting down for a long meal, so skip anything tight at the waist.", "Velvet, satin or a rich knit in red, green or burgundy feels instantly festive.", "One sparkly accessory is plenty."] },
  { id: "christmas-party", name: "Work Christmas party", category: "Holidays & seasonal", level: 3.3, keywords: ["office christmas", "work christmas", "christmas party", "xmas party", "holiday party"], time: "evening", prefer: [RED, GREEN, GOLD, BLACK], tips: ["Party-ready but still something you'd be happy for your manager to see.", "Add one statement piece (sequins, satin, metallic) to a smart base.", "Shoes you can stand and dance in."] },
  { id: "christmas-jumper", name: "Christmas jumper party", category: "Holidays & seasonal", level: 1.4, keywords: ["christmas jumper", "ugly sweater", "christmas sweater"], time: "evening", prefer: [RED, GREEN], tips: ["The jumper is the outfit: keep everything else simple.", "Jeans and boots or trainers are perfect."] },
  { id: "nye-party", name: "New Year's Eve party", category: "Holidays & seasonal", level: 3.8, keywords: ["new year", "new years eve", "nye", "hogmanay", "reveillon", "countdown"], time: "evening", prefer: [GOLD, SILVER, BLACK], tips: ["The night to shine: sequins, metallics, satin or velvet.", "A warm coat for the midnight fireworks.", "Comfortable shoes: it's a long night."] },
  { id: "easter-lunch", name: "Easter lunch", category: "Holidays & seasonal", level: 2.4, keywords: ["easter"], time: "daytime", prefer: [PASTEL_PINK, PASTEL_BLUE, SAGE, CREAM], tips: ["Spring pastels and florals are the classic choice.", "Bring a light layer: spring weather changes fast."] },
  { id: "thanksgiving", name: "Thanksgiving / harvest dinner", category: "Holidays & seasonal", level: 2.2, keywords: ["thanksgiving", "harvest", "friendsgiving"], time: "evening", prefer: [ORANGE, BURGUNDY, CAMEL], tips: ["Autumn tones and soft knits.", "Choose a comfortable waistband for a big meal."] },
  { id: "halloween", name: "Halloween party", category: "Holidays & seasonal", level: 1.8, keywords: ["halloween", "costume party", "fancy dress"], time: "evening", prefer: [BLACK, ORANGE], tips: ["Build a costume from your closet: all-black is a great base for a witch, cat or vampire.", "Check if the host wants full costume or just a nod to the theme."] },
  { id: "eid", name: "Eid celebration", category: "Holidays & seasonal", level: 3.2, keywords: ["eid", "eid al-fitr", "eid al-adha", "ramadan"], time: "daytime", prefer: [EMERALD, GOLD, CREAM], modest: true, tips: ["New or best clothes are traditional: modest, flowing cuts.", "Cover shoulders and knees; long sleeves and maxi lengths work well.", "Rich jewel tones or soft whites and golds."] },
  { id: "diwali", name: "Diwali party", category: "Holidays & seasonal", level: 3.3, keywords: ["diwali", "deepavali"], time: "evening", prefer: [SAFFRON, FUCHSIA, GOLD, EMERALD], avoid: "all-black", tips: ["Bright, joyful colours: saffron, fuchsia, emerald and gold.", "Many families avoid all-black for Diwali.", "Embellishment and shimmer are welcome."] },
  { id: "lunar-new-year", name: "Lunar New Year", category: "Holidays & seasonal", level: 2.7, keywords: ["lunar new year", "chinese new year", "tet", "seollal"], time: "evening", prefer: [RED, GOLD], avoid: "all-black", tips: ["Red and gold bring luck.", "Avoid all-black or all-white outfits, which are associated with mourning."] },

  // Family & milestones
  { id: "birthday-party", name: "Birthday party", category: "Family & milestones", level: 2.6, keywords: ["birthday", "bday", "b-day"], time: "evening", tips: ["Match the venue: a house party is relaxed, a restaurant or bar is a notch smarter.", "Let the birthday person be the star: no need to out-dress them."] },
  { id: "milestone-birthday", name: "Milestone birthday (18th, 21st, 30th, 50th…)", category: "Family & milestones", level: 3.3, keywords: ["18th", "21st", "30th", "40th", "50th", "60th", "milestone birthday", "quinceanera", "sweet 16"], time: "evening", tips: ["Milestone parties usually go dressier: think cocktail.", "Check the invite for a theme or colour."] },
  { id: "kids-birthday", name: "Kid's birthday party", category: "Family & milestones", level: 1.3, keywords: ["kids party", "child's birthday", "children's party", "soft play"], time: "daytime", flats: true, tips: ["Washable, comfortable and easy to move in.", "Flat shoes: you'll be on your feet."] },
  { id: "baby-shower", name: "Baby shower / gender reveal", category: "Family & milestones", level: 2.3, keywords: ["baby shower", "gender reveal", "sip and see"], time: "daytime", prefer: [PASTEL_PINK, PASTEL_BLUE, SAGE, CREAM], tips: ["Soft, pretty and daytime-appropriate.", "Pastels and florals suit the mood."] },
  { id: "graduation", name: "Graduation", category: "Family & milestones", level: 3.0, keywords: ["graduation", "commencement", "convocation", "graduate"], time: "daytime", flats: true, tips: ["Smart and photo-ready: you'll be in a lot of pictures.", "If you're graduating, wear something that sits well under a gown (avoid bulky collars).", "Comfortable shoes for walking across the stage and campus."] },
  { id: "anniversary", name: "Anniversary dinner", category: "Family & milestones", level: 3.3, keywords: ["anniversary"], time: "evening", tips: ["A special-occasion dinner look: a nice dress or sharp separates.", "Wear something that makes you feel great."] },
  { id: "family-gathering", name: "Family gathering / barbecue", category: "Family & milestones", level: 1.4, keywords: ["family gathering", "family reunion", "bbq", "barbecue", "cookout", "sunday lunch"], time: "daytime", tips: ["Relaxed and comfortable.", "A layer for when the sun goes down."] },
  { id: "housewarming", name: "Housewarming", category: "Family & milestones", level: 1.8, keywords: ["housewarming", "house warming"], time: "evening", tips: ["Casual and comfortable: you may end up on the floor or in the garden.", "Socks without holes, in case it's a shoes-off home."] },
  { id: "retirement", name: "Retirement / leaving party", category: "Family & milestones", level: 2.7, keywords: ["retirement", "leaving party", "leaving do", "farewell"], time: "evening", tips: ["Smart casual is usually right.", "Go a little smarter if it's in a restaurant."] },

  // Religious & ceremonies
  { id: "baptism", name: "Baptism / christening", category: "Religious & ceremonies", level: 2.9, keywords: ["baptism", "christening", "baptizado", "batizado", "naming ceremony", "dedication"], time: "daytime", prefer: [PASTEL_BLUE, PASTEL_PINK, SAGE, CREAM], avoid: "all-black", modest: true, tips: ["Church-appropriate: cover shoulders (bring a cardigan or blazer) and keep hemlines at the knee or longer.", "Soft, light colours suit a celebration of new life; skip head-to-toe black.", "Don't upstage the baby in white: leave pure white to them.", "Low or block heels: church floors and lawns."] },
  { id: "first-communion", name: "First communion / confirmation", category: "Religious & ceremonies", level: 2.9, keywords: ["communion", "confirmation"], time: "daytime", prefer: [PASTEL_BLUE, SAGE, CREAM], modest: true, tips: ["Modest, church-appropriate and light in colour.", "Cover shoulders inside the church."] },
  { id: "bar-mitzvah", name: "Bar / bat mitzvah", category: "Religious & ceremonies", level: 3.6, keywords: ["bar mitzvah", "bat mitzvah", "b'nai mitzvah"], time: "daytime", modest: true, tips: ["The service is modest (shoulders covered); the party afterwards is often cocktail.", "Bring a layer to switch from service to party."] },
  { id: "religious-service", name: "Religious service", category: "Religious & ceremonies", level: 2.8, keywords: ["church", "mass", "service", "mosque", "temple", "synagogue", "gurdwara", "worship"], time: "daytime", modest: true, tips: ["Modest and respectful: shoulders and knees covered.", "Some places of worship ask for a head covering or shoes off: check beforehand."] },
  { id: "funeral", name: "Funeral / memorial", category: "Religious & ceremonies", level: 3.1, keywords: ["funeral", "memorial", "wake", "celebration of life", "burial"], time: "daytime", prefer: [BLACK, NAVY, GREY], avoid: "bright", modest: true, tips: ["Dark, muted colours (black, navy, charcoal) unless the family asked for something else.", "Simple and respectful: no logos, sparkle or loud prints.", "If the family requests a colour or a 'celebration of life', follow their wishes."] },

  // Weddings & romance
  { id: "wedding-day", name: "Wedding (daytime)", category: "Weddings & romance", level: 3.4, keywords: ["wedding", "marriage", "nuptials", "wedding guest", "casamento", "boda"], time: "daytime", avoid: "white", tips: ["Never wear white, ivory or cream: that's the couple's colour.", "Florals, pastels and midi lengths are perfect for a day wedding.", "Bring a layer for the church and for the evening."] },
  { id: "wedding-evening", name: "Wedding (evening)", category: "Weddings & romance", level: 4.0, keywords: ["evening wedding", "wedding reception", "wedding party"], time: "evening", avoid: "white", tips: ["Dressier than a day wedding: longer hems, richer fabrics, darker or jewel tones.", "No white, ivory or cream.", "Shoes you can dance in."] },
  { id: "black-tie-wedding", name: "Black-tie wedding", category: "Weddings & romance", level: 4.7, keywords: ["black tie wedding", "formal wedding"], time: "evening", avoid: "white", tips: ["Floor-length gowns or a tuxedo / dark suit.", "No white, ivory or cream."] },
  { id: "beach-wedding", name: "Beach / destination wedding", category: "Weddings & romance", level: 2.8, keywords: ["beach wedding", "destination wedding"], time: "daytime", avoid: "white", flats: true, prefer: [PASTEL_BLUE, SAGE, CORAL], tips: ["Light, breathable fabrics (linen, cotton, chiffon).", "Flat sandals or wedges: heels sink in sand.", "Still no white."] },
  { id: "civil-ceremony", name: "Civil ceremony / registry office", category: "Weddings & romance", level: 3.1, keywords: ["registry office", "register office", "civil ceremony", "courthouse", "town hall wedding"], time: "daytime", avoid: "white", tips: ["Smart and simple; usually a short ceremony followed by a meal.", "No white."] },
  { id: "engagement-party", name: "Engagement party", category: "Weddings & romance", level: 3.2, keywords: ["engagement"], time: "evening", tips: ["Cocktail-ish: a nice dress or smart separates.", "Leave white for the couple."] },
  { id: "bridal-shower", name: "Bridal shower", category: "Weddings & romance", level: 2.4, keywords: ["bridal shower", "wedding shower"], time: "daytime", prefer: [PASTEL_PINK, SAGE, CREAM], tips: ["Pretty daytime look: florals, pastels, a sundress."] },
  { id: "hen-stag", name: "Hen / stag / bachelorette party", category: "Weddings & romance", level: 2.8, keywords: ["hen do", "hen party", "stag do", "stag party", "bachelorette", "bachelor party", "despedida"], time: "evening", tips: ["Check the group's theme or colour first.", "Comfortable shoes for a long day and night."] },
  { id: "date-night", name: "Date night", category: "Weddings & romance", level: 2.8, keywords: ["date night", "date", "romantic dinner"], time: "evening", tips: ["Something that feels like you, a little dressed up.", "Match the venue: a cocktail bar is smarter than a pub."] },

  // Parties & nightlife
  { id: "night-out", name: "Night out / club", category: "Parties & nightlife", level: 3.0, keywords: ["night out", "club", "clubbing", "going out", "disco"], time: "evening", tips: ["Some clubs turn away trainers and sportswear: check the door policy.", "Something you can dance in."] },
  { id: "house-party", name: "House party", category: "Parties & nightlife", level: 1.8, keywords: ["house party", "pre-drinks", "predrinks", "get together", "kickback"], time: "evening", tips: ["Casual with one fun piece.", "Comfy shoes: you'll be standing."] },
  { id: "cocktail-party", name: "Cocktail party", category: "Parties & nightlife", level: 3.7, keywords: ["cocktail party", "cocktails", "drinks reception"], time: "evening", tips: ["Knee to midi dress, or sharp tailoring.", "One statement accessory."] },
  { id: "gala", name: "Gala / charity ball", category: "Parties & nightlife", level: 4.7, keywords: ["gala", "ball", "charity ball", "black tie", "fundraiser"], time: "evening", tips: ["Usually black tie: floor-length or very elegant pieces.", "Check whether it's white tie, which is even more formal."] },
  { id: "prom", name: "Prom / formal dance", category: "Parties & nightlife", level: 4.4, keywords: ["prom", "formal dance", "school formal", "matric dance", "graduation ball"], time: "evening", tips: ["The dressiest night of the school year: a gown or a sharp suit.", "Break in your shoes before the night."] },
  { id: "festival", name: "Concert / music festival", category: "Parties & nightlife", level: 1.0, keywords: ["festival", "concert", "gig", "rave"], time: "daytime", flats: true, tips: ["Comfort and weather-proofing first: boots or trainers, a rain layer.", "A cross-body bag keeps your hands free."] },

  // Work & career
  { id: "job-interview", name: "Job interview", category: "Work & career", level: 3.0, keywords: ["interview", "job interview", "assessment centre"], time: "daytime", avoid: "bright", tips: ["Dress one step above the company's daily dress code.", "Neutral, well-fitting pieces; let your answers stand out.", "Make sure shoes are clean and comfortable to walk in."] },
  { id: "first-day", name: "First day at a new job", category: "Work & career", level: 2.9, keywords: ["first day", "new job", "onboarding"], time: "daytime", tips: ["Slightly smarter than you think you need; you can relax it from day two.", "Comfortable shoes for the office tour."] },
  { id: "client-meeting", name: "Client meeting / presentation", category: "Work & career", level: 3.2, keywords: ["client meeting", "presentation", "pitch", "board meeting"], time: "daytime", tips: ["Polished and confident: a blazer instantly helps.", "Avoid anything you'll fidget with."] },
  { id: "conference", name: "Conference / networking event", category: "Work & career", level: 2.7, keywords: ["conference", "networking", "summit", "expo", "career fair", "hackathon", "meetup"], time: "daytime", flats: true, tips: ["Smart casual with comfortable shoes: lots of walking and standing.", "Pockets or a small bag for business cards and a phone."] },
  { id: "work-dinner", name: "Work dinner / team event", category: "Work & career", level: 2.9, keywords: ["work dinner", "team dinner", "team building", "work drinks", "after work"], time: "evening", tips: ["Office-smart with a bit of evening polish."] },
  { id: "awards", name: "Awards ceremony", category: "Work & career", level: 4.2, keywords: ["awards", "award ceremony", "prize giving"], time: "evening", tips: ["Usually formal or black tie optional: check the invite.", "Photo-ready: you might be on stage."] },

  // Culture & going out
  { id: "theatre", name: "Theatre / opera / ballet", category: "Culture & going out", level: 2.9, keywords: ["theatre", "theater", "opera", "ballet", "musical", "show", "symphony"], time: "evening", tips: ["Smart casual for most shows; opening nights and the opera go dressier.", "Theatres can be warm, then cold outside: layer."] },
  { id: "fine-dining", name: "Fine-dining restaurant", category: "Culture & going out", level: 3.3, keywords: ["fine dining", "michelin", "tasting menu", "fancy dinner", "fancy restaurant"], time: "evening", tips: ["Some restaurants have a dress code: check before you go.", "No sportswear or trainers."] },
  { id: "brunch", name: "Brunch with friends", category: "Culture & going out", level: 1.9, keywords: ["brunch", "coffee", "lunch with friends"], time: "daytime", tips: ["Relaxed but cute: easy separates or a day dress."] },
  { id: "afternoon-tea", name: "Afternoon tea", category: "Culture & going out", level: 2.6, keywords: ["afternoon tea", "high tea", "tea party"], time: "daytime", prefer: [PASTEL_PINK, SAGE, CREAM], tips: ["Smart and pretty: hotel teas often ask for smart casual (no sportswear)."] },
  { id: "races", name: "Horse races / polo", category: "Culture & going out", level: 3.6, keywords: ["races", "racing", "ascot", "derby", "polo", "melbourne cup"], time: "daytime", flats: true, tips: ["Dressy daywear; hats or fascinators are traditional.", "Block heels or wedges: you'll be on grass.", "Some enclosures have strict dress codes: check before you go."] },
  { id: "museum", name: "Museum / gallery", category: "Culture & going out", level: 1.8, keywords: ["museum", "gallery", "exhibition", "art show"], time: "daytime", flats: true, tips: ["Comfortable shoes: museums are big.", "A layer you can carry: galleries can be chilly."] },
  { id: "sports-match", name: "Sports match (watching)", category: "Culture & going out", level: 1.1, keywords: ["match", "game", "football", "stadium", "rugby", "basketball game"], time: "daytime", flats: true, tips: ["Warm layers for a cold stadium; team colours if you have them.", "Check the stadium's bag policy."] },

  // Outdoors & active
  { id: "garden-party", name: "Garden party", category: "Outdoors & active", level: 2.7, keywords: ["garden party", "lawn party", "summer party"], time: "daytime", flats: true, prefer: [PASTEL_PINK, SAGE, CREAM, PASTEL_BLUE], tips: ["Floaty dresses and light colours.", "Block heels, wedges or flats: stilettos sink into grass.", "Sunglasses and a light layer."] },
  { id: "picnic", name: "Picnic / day at the park", category: "Outdoors & active", level: 1.1, keywords: ["picnic", "park"], time: "daytime", flats: true, tips: ["Something you can sit on the grass in.", "Flat shoes and a layer."] },
  { id: "beach-day", name: "Beach day / pool party", category: "Outdoors & active", level: 0.9, keywords: ["beach", "pool party", "pool"], time: "daytime", flats: true, tips: ["Light, breathable fabrics and sandals.", "Sun protection: hat and sunglasses."] },
  { id: "hike", name: "Hike / outdoor activity", category: "Outdoors & active", level: 0.5, keywords: ["hike", "hiking", "walk", "trek", "camping", "climbing"], time: "daytime", flats: true, tips: ["Layers, a waterproof and proper footwear.", "Avoid cotton next to skin if you'll sweat: it stays wet."] },
  { id: "ski-trip", name: "Ski trip / snow day", category: "Outdoors & active", level: 0.8, keywords: ["ski", "skiing", "snowboard", "snow", "apres"], time: "daytime", flats: true, tips: ["Thermal base, warm mid-layer and a waterproof shell.", "Après-ski: chunky knits and boots."] },
  { id: "gym-class", name: "Gym / sports class", category: "Outdoors & active", level: 0.4, keywords: ["gym", "yoga", "pilates", "spin", "workout", "run", "5k"], time: "daytime", flats: true, tips: ["Technical fabrics and supportive trainers."] },
];

export const eventById = (id: string): EventType | undefined => EVENTS.find((e) => e.id === id);

/** Find the event a free-text description refers to ("my cousin's christening" → baptism). */
export function matchEvent(text: string): EventType | null {
  const t = ` ${text.toLowerCase().replace(/[^a-z0-9'\s-]/g, " ").replace(/\s+/g, " ")} `;
  let best: { e: EventType; len: number } | null = null;
  for (const e of EVENTS) {
    for (const k of e.keywords) {
      // Whole words only, so "ball" doesn't match "football".
      if (t.includes(` ${k} `) || t.includes(` ${k}s `)) {
        if (!best || k.length > best.len) best = { e, len: k.length };
      }
    }
  }
  return best?.e ?? null;
}

// ---------- Venues ----------

export interface Venue {
  id: string;
  name: string;
  /** Formality shift relative to the event's usual level. */
  shift: number;
  outdoor: boolean;
  flats?: boolean;
  modest?: boolean;
  note?: string;
}

export const VENUES: Venue[] = [
  { id: "unknown", name: "Not sure yet", shift: 0, outdoor: false },
  { id: "home", name: "Someone's home", shift: -0.5, outdoor: false, note: "At home things are more relaxed; you may take your shoes off." },
  { id: "casual-restaurant", name: "Casual restaurant / café", shift: -0.2, outdoor: false },
  { id: "fine-restaurant", name: "Upscale restaurant", shift: 0.5, outdoor: false, note: "Upscale restaurants may refuse sportswear and trainers." },
  { id: "pub", name: "Pub / casual bar", shift: -0.5, outdoor: false },
  { id: "cocktail-bar", name: "Cocktail bar / rooftop", shift: 0.3, outdoor: false, note: "Rooftops get cold and windy after dark: bring a layer." },
  { id: "club", name: "Nightclub", shift: 0.2, outdoor: false, note: "Many clubs turn away trainers and sportswear." },
  { id: "hotel", name: "Hotel / ballroom", shift: 0.6, outdoor: false },
  { id: "function-hall", name: "Function room / banquet hall", shift: 0.2, outdoor: false },
  { id: "community-hall", name: "Community / village hall", shift: -0.3, outdoor: false },
  { id: "worship", name: "Church / place of worship", shift: 0.2, outdoor: false, modest: true, note: "Cover shoulders and knees; some places ask for a head covering." },
  { id: "registry", name: "Registry office / town hall", shift: 0.1, outdoor: false },
  { id: "country-house", name: "Country house / vineyard / estate", shift: 0.3, outdoor: true, flats: true, note: "Gravel and lawns: block heels or flats." },
  { id: "garden", name: "Garden / backyard", shift: -0.2, outdoor: true, flats: true, note: "Grass: skip stilettos." },
  { id: "beach", name: "Beach", shift: -0.6, outdoor: true, flats: true, note: "Sand: flat sandals or bare feet." },
  { id: "park", name: "Park / outdoors", shift: -0.6, outdoor: true, flats: true },
  { id: "office", name: "Office / workplace", shift: 0, outdoor: false },
  { id: "conference-centre", name: "Conference centre", shift: 0, outdoor: false, flats: true },
  { id: "theatre-venue", name: "Theatre / concert hall", shift: 0.2, outdoor: false },
  { id: "stadium", name: "Stadium / arena", shift: -0.6, outdoor: true, flats: true },
  { id: "mountain", name: "Mountains / snow", shift: -0.5, outdoor: true, flats: true },
];

export const venueById = (id: string): Venue => VENUES.find((v) => v.id === id) ?? VENUES[0];

// ---------- Dress code inference ----------

export interface EventRequest {
  eventId: string;
  venueId: string;
  time?: TimeOfDay;
  /** The dress code on the invitation, if there is one. */
  dressCode?: DressCodeId | null;
  tempC: number;
  palette?: Palette;
}

export interface DressCodeDecision {
  code: DressCode;
  level: number;
  inferred: boolean;
  reasons: string[];
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function inferDressCode(req: Pick<EventRequest, "eventId" | "venueId" | "time" | "dressCode">): DressCodeDecision {
  const event = eventById(req.eventId) ?? EVENTS[0];
  if (req.dressCode) {
    const code = dressCodeById(req.dressCode);
    return { code, level: code.level, inferred: false, reasons: [`The invitation says ${code.name.toLowerCase()}.`] };
  }
  const venue = venueById(req.venueId);
  const time = req.time ?? event.time;
  const reasons = [`A ${event.name.toLowerCase()} is usually ${codeForLevel(event.level).name.toLowerCase()}.`];
  let level = event.level;
  if (venue.shift !== 0) {
    level += venue.shift;
    reasons.push(`${venue.name} ${venue.shift > 0 ? "dresses it up" : "makes it more relaxed"}.`);
  }
  if (time === "evening" && event.time === "daytime") {
    level += 0.3;
    reasons.push("Evening events go a little dressier.");
  } else if (time === "daytime" && event.time === "evening") {
    level -= 0.3;
    reasons.push("Daytime keeps it a little lighter.");
  }
  // The venue nudges the code; it doesn't turn a gala into a barbecue.
  level = clamp(level, event.level - 0.7, event.level + 0.7);
  level = clamp(level, 0, 5);
  const code = codeForLevel(level);
  return { code, level, inferred: true, reasons };
}

// ---------- Garment formality ----------

const OCC_LEVEL: Record<Occasion, number> = { sport: 0.5, casual: 1.3, university: 1.6, work: 3.0, party: 3.5, formal: 4.5 };
const DENIM = /\b(jean|jeans|denim)\b/i;
const TRAINERS = /\b(trainer|trainers|sneaker|sneakers|running shoe|flip[- ]?flops?|slides)\b/i;
const VERY_CASUAL = /\b(tee|t-shirt|hoodie|sweatshirt|jogger|joggers|leggings|shorts|tank|vest top|cargo)\b/i;
const DRESSY = /\b(gown|tux|tuxedo|evening|sequin|sequins|velvet|satin|silk|tailored|blazer|heels|loafers|oxfords?)\b/i;
const HEELS = /\b(heel|heels|stiletto|stilettos|pumps)\b/i;

export const isDenim = (g: Garment) => DENIM.test(g.name);
export const isTrainers = (g: Garment) => g.category === "shoes" && (TRAINERS.test(g.name) || (g.occasions.includes("sport") && !g.occasions.some((o) => o === "work" || o === "party" || o === "formal")));
export const isHeels = (g: Garment) => g.category === "shoes" && HEELS.test(g.name);

/** The range of formality a piece can cover, from its occasion tags and its name. */
export function garmentFormality(g: Garment): { lo: number; hi: number } {
  const levels = g.occasions.map((o) => OCC_LEVEL[o]);
  let lo = levels.length ? Math.min(...levels) : 1.3;
  let hi = levels.length ? Math.max(...levels) : 1.3;
  if (DRESSY.test(g.name)) hi = Math.min(5, hi + 0.4);
  if (DENIM.test(g.name)) hi = Math.min(hi, 2.4);
  if (VERY_CASUAL.test(g.name)) hi = Math.min(hi, 2.0);
  if (isTrainers(g)) hi = Math.min(hi, 2.3);
  if (g.pattern === "graphic") hi = Math.min(hi, 2.2);
  lo = Math.min(lo, hi);
  return { lo, hi };
}

/** 0..1: how well a piece sits at the target formality. */
export function formalityFit(g: Garment, level: number): number {
  const { lo, hi } = garmentFormality(g);
  const gap = level < lo ? lo - level : level > hi ? level - hi : 0;
  return Math.max(0, 1 - gap / 1.2);
}

// ---------- Colour rules ----------

const isWhiteish = (hex: string) => {
  const { s, l } = hexToHsl(hex);
  return l > 0.82 && s < 0.55;
};
const isBright = (hex: string) => {
  if (isNeutral(hex)) return false;
  const { s, l } = hexToHsl(hex);
  return s > 0.45 && l > 0.35;
};
const isBlack = (hex: string) => hexToHsl(hex).l < 0.14;

export interface Exclusion {
  garment: Garment;
  reason: string;
}

/** Hard rules: pieces that don't belong at this event whatever else is worn. */
export function excludedReason(g: Garment, event: EventType, code: DressCode, level: number, venue: Venue): string | null {
  if (g.category === "accessory") return null;
  if (!code.denimOk && isDenim(g)) return `denim is too casual for ${code.name.toLowerCase()}`;
  if (!code.trainersOk && isTrainers(g)) return `trainers are too casual for ${code.name.toLowerCase()}`;
  if (event.avoid === "white" && (g.category === "dress" || g.category === "outerwear" || g.category === "bottom") && isWhiteish(g.colorHex)) {
    return `${nameColour(g.colorHex)} reads as white: leave white to the couple`;
  }
  if (event.avoid === "bright" && g.category === "dress" && isBright(g.colorHex)) return `${nameColour(g.colorHex)} is too bright for a ${event.name.toLowerCase()}`;
  if ((event.flats || venue.flats) && isHeels(g) && /stiletto/i.test(g.name)) return "stilettos sink into grass and sand";
  if (code.id === "white-tie" && (g.category === "top" || g.category === "bottom")) return "white tie calls for a floor-length gown or a tailcoat, not separates";
  const tolerance = g.category === "outerwear" ? 0.35 : level >= 4.9 ? 0.25 : 0.6;
  if (formalityFit(g, level) < 1 - tolerance) {
    const { hi } = garmentFormality(g);
    return hi < level ? `too casual for ${code.name.toLowerCase()}` : `too dressy for ${code.name.toLowerCase()}`;
  }
  return null;
}

// ---------- Planning ----------

export interface EventFactor {
  key: "dresscode" | "colours" | "weather" | "harmony" | "practical" | "palette";
  label: string;
  score: number;
  weight: number;
  reason: string;
}

export interface EventOutfit {
  outfit: Outfit;
  garments: Garment[];
  total: number;
  factors: EventFactor[];
}

export interface MissingPiece {
  slot: ShopSlot;
  label: string;
  why: string;
  /** Required for a complete look, or just a recommended extra. */
  required: boolean;
  query: ShoppingQuery;
  /** A second option, e.g. "or a top and a bottom" when a dress is missing. */
  alternative?: string;
}

export interface EventPlan {
  event: EventType;
  venue: Venue;
  decision: DressCodeDecision;
  status: "ready" | "close" | "none";
  headline: string;
  picks: EventOutfit[];
  missing: MissingPiece[];
  excluded: Exclusion[];
  tips: string[];
  colours: { prefer: ColourNote[]; avoidNote?: string };
}

const AVOID_NOTE: Record<NonNullable<EventType["avoid"]>, string> = {
  white: "No white, ivory or cream.",
  bright: "Keep colours dark and muted.",
  "all-black": "Skip head-to-toe black.",
};

function colourScore(garments: Garment[], event: EventType): { score: number; reason: string } {
  const visible = garments.filter((g) => g.category !== "shoes" && g.category !== "accessory");
  const hexes = visible.map((g) => g.colorHex);
  let score = 0.75;
  let reason = "colours suit the occasion";
  if (event.prefer?.length) {
    const hits = visible.filter((g) => event.prefer?.some((p) => colourFamily(p.hex) === colourFamily(g.colorHex) && !isNeutral(g.colorHex)));
    if (hits.length) {
      score = 1;
      reason = `the ${hits[0].name.toLowerCase()} fits the ${event.name.toLowerCase()} mood`;
    } else if (hexes.every(isNeutral)) {
      score = 0.7;
      reason = `neutral base: add a ${event.prefer[0].name} accessory to make it feel ${event.category === "Holidays & seasonal" ? "festive" : "on theme"}`;
    } else {
      score = 0.6;
      reason = `try ${event.prefer.slice(0, 2).map((p) => p.name).join(" or ")} for this event`;
    }
  }
  if (event.avoid === "white" && visible.some((g) => isWhiteish(g.colorHex))) {
    score -= 0.35;
    reason = "there's a lot of white: switch a piece so you don't clash with the couple";
  }
  if (event.avoid === "bright") {
    const loud = visible.filter((g) => isBright(g.colorHex));
    if (loud.length) {
      score -= 0.3 * loud.length;
      reason = `${loud[0].name} is bright for a ${event.name.toLowerCase()}`;
    } else if (!event.prefer?.length || score < 1) {
      score = Math.max(score, 0.9);
      reason = "calm, muted colours";
    }
  }
  if (event.avoid === "bright") {
    const loudPrint = visible.find((g) => g.pattern === "floral" || g.pattern === "animal" || g.pattern === "graphic" || g.pattern === "print");
    if (loudPrint) {
      score -= 0.35;
      reason = `${loudPrint.name} is a loud print for a ${event.name.toLowerCase()}: plain is more respectful`;
    }
  }
  if (event.avoid === "all-black" && hexes.length && hexes.every(isBlack)) {
    score -= 0.4;
    reason = "head-to-toe black: add a colour";
  }
  return { score: clamp(score, 0, 1), reason };
}

function practicalScore(garments: Garment[], event: EventType, venue: Venue, modest: boolean): { score: number; reason: string } {
  const shoes = garments.find((g) => g.category === "shoes");
  let score = 1;
  const notes: string[] = [];
  if ((event.flats || venue.flats) && shoes && isHeels(shoes)) {
    score -= 0.4;
    notes.push(`${shoes.name} may be hard on ${venue.outdoor ? "grass or sand" : "a long day on your feet"}`);
  }
  if (modest) {
    const cover = garments.some((g) => g.category === "outerwear" || (g.category === "top" && g.warmth >= 3));
    const bare = garments.some((g) => (g.category === "dress" || g.category === "top") && g.warmth <= 1);
    if (bare && !cover) {
      score -= 0.35;
      notes.push("add a cover-up for the ceremony (shoulders covered)");
    }
  }
  return { score: clamp(score, 0, 1), reason: notes[0] ?? "practical for the venue" };
}

function scoreEventOutfit(garments: Garment[], ctx: { event: EventType; venue: Venue; level: number; code: DressCode; tempC: number; palette?: Palette; modest: boolean }): EventOutfit {
  const core = garments.filter((g) => g.category !== "accessory");
  const fits = core.map((g) => formalityFit(g, ctx.level));
  const dcScore = fits.reduce((a, b) => a + b, 0) / Math.max(1, fits.length);
  const weakest = core[fits.indexOf(Math.min(...fits))];
  const factors: EventFactor[] = [
    {
      key: "dresscode",
      label: "Dress code",
      score: dcScore,
      weight: 0.35,
      reason: dcScore > 0.92 ? `spot on for ${ctx.code.name.toLowerCase()}` : `${weakest?.name ?? "one piece"} is a little ${weakest && garmentFormality(weakest).hi < ctx.level ? "casual" : "dressy"} for ${ctx.code.name.toLowerCase()}`,
    },
  ];
  const c = colourScore(garments, ctx.event);
  factors.push({ key: "colours", label: "Occasion colours", score: c.score, weight: 0.2, reason: c.reason });

  const target = targetWarmth(ctx.tempC) - (ctx.venue.outdoor ? 0 : 0.6);
  const diff = outfitWarmth(garments) - target;
  factors.push({
    key: "weather",
    label: "Weather",
    score: Math.max(0, 1 - Math.abs(diff) / 3),
    weight: 0.15,
    reason: Math.abs(diff) < 0.75 ? `right for ${ctx.tempC}°C${ctx.venue.outdoor ? " outdoors" : ""}` : diff < 0 ? `may be chilly at ${ctx.tempC}°C: bring a layer` : `may be warm at ${ctx.tempC}°C`,
  });

  const h = outfitHarmony(garments.map((g) => g.colorHex));
  factors.push({ key: "harmony", label: "Colour harmony", score: h.score, weight: 0.2, reason: h.reason });

  const p = practicalScore(garments, ctx.event, ctx.venue, ctx.modest);
  factors.push({ key: "practical", label: "Practical", score: p.score, weight: 0.1, reason: p.reason });

  if (ctx.palette) {
    const pal = ctx.palette;
    const near = garments.filter((g) => g.category !== "shoes").map((g) => paletteFit(g.colorHex, pal).score);
    const s = near.reduce((a, b) => a + b, 0) / Math.max(1, near.length);
    factors.push({ key: "palette", label: "Your palette", score: s, weight: 0.15, reason: s >= 0.7 ? `sits well in ${pal.name}` : `some colours are outside ${pal.name}` });
  }
  const wsum = factors.reduce((a, f) => a + f.weight, 0);
  const total = factors.reduce((a, f) => a + f.score * f.weight, 0) / wsum;
  return { outfit: outfitFromGarments(garments), garments, total, factors };
}

function shopQuery(slot: ShopSlot, code: DressCode, event: EventType, palette?: Palette): ShoppingQuery {
  const base = code.shop[slot];
  // Colour: the event's own colour if it has one, else the first palette colour, else none.
  const colour = event.avoid === "bright" ? NAVY : event.prefer?.[0] ?? (palette?.colors[0] ? { hex: palette.colors[0].hex, name: palette.colors[0].name } : undefined);
  const flatShoes = slot === "shoes" && event.flats ? base.replace(/(evening |dressy )?heels/, "block heel shoes") : base;
  const category: Category = slot;
  return { description: flatShoes, category, colorHex: colour?.hex, kind: "budget" };
}

const SLOT_LABEL: Record<ShopSlot, string> = { dress: "Dress", top: "Top", bottom: "Bottom", shoes: "Shoes", outerwear: "Layer / outerwear" };

export function planEvent(closet: Garment[], req: EventRequest, n = 3): EventPlan {
  const event = eventById(req.eventId) ?? EVENTS[0];
  const venue = venueById(req.venueId);
  const decision = inferDressCode(req);
  const { code, level } = decision;
  const modest = Boolean(event.modest || venue.modest);

  const excluded: Exclusion[] = [];
  const ok: Garment[] = [];
  for (const g of closet) {
    const why = excludedReason(g, event, code, level, venue);
    if (why) excluded.push({ garment: g, reason: why });
    else ok.push(g);
  }
  const by = (c: Category) => ok.filter((g) => g.category === c);
  const dresses = by("dress");
  const tops = by("top");
  const bottoms = by("bottom");
  const shoes = by("shoes");
  const outer = by("outerwear");
  const closetHasShoes = closet.some((g) => g.category === "shoes");

  const bases: Garment[][] = [...dresses.map((d) => [d]), ...tops.flatMap((t) => bottoms.map((b) => [t, b]))];
  const shoeOpts: (Garment | null)[] = shoes.length ? shoes : closetHasShoes ? [] : [null];
  const cold = req.tempC < 12 || modest;
  const outerOpts: (Garment | null)[] = [null, ...outer];

  const ctx = { event, venue, level, code, tempC: req.tempC, palette: req.palette, modest };
  const scored: EventOutfit[] = [];
  for (const base of bases) {
    for (const s of shoeOpts) {
      for (const o of outerOpts) {
        const combo = [...base, ...(s ? [s] : []), ...(o ? [o] : [])];
        if (outfitHarmony(combo.map((g) => g.colorHex)).score < 0.45) continue;
        scored.push(scoreEventOutfit(combo, ctx));
      }
    }
  }
  scored.sort((a, b) => b.total - a.total);
  const picks: EventOutfit[] = [];
  const usedHero = new Set<string>();
  for (const s of scored) {
    const hero = s.outfit.dress ?? s.outfit.top ?? "";
    if (usedHero.has(hero)) continue;
    usedHero.add(hero);
    picks.push(s);
    if (picks.length >= n) break;
  }

  // What's missing for a complete look?
  const missing: MissingPiece[] = [];
  const need = (slot: ShopSlot, why: string, required: boolean, alternative?: string) =>
    missing.push({ slot, label: SLOT_LABEL[slot], why, required, query: shopQuery(slot, code, event, req.palette), alternative });
  const codeName = code.name.toLowerCase();
  if (bases.length === 0) {
    if (tops.length && !bottoms.length) need("bottom", `none of your bottoms work for ${codeName}`, true, "or a dress");
    else if (bottoms.length && !tops.length) need("top", `none of your tops work for ${codeName}`, true, "or a dress");
    else if (level < 2.6) {
      // Casual and active looks are separates first.
      need("top", `none of your tops work for ${codeName}`, true);
      need("bottom", `none of your bottoms work for ${codeName}`, true);
    } else if (code.id === "white-tie") need("dress", `nothing in your closet is formal enough for ${codeName}`, true, "or a tailcoat suit");
    else need("dress", `no dress, or top and bottom, in your closet suits ${codeName}`, true, "or a top and a bottom");
  }
  if (closetHasShoes && shoes.length === 0) need("shoes", `none of your shoes work for ${codeName}${event.flats || venue.flats ? " and the venue" : ""}`, true);
  if (!closetHasShoes) need("shoes", "there are no shoes in your closet yet", true);
  if (cold && outer.length === 0) need("outerwear", modest ? "a layer to cover your shoulders during the ceremony" : `it'll be ${req.tempC}°C: you'll want a layer`, false);

  let status: EventPlan["status"];
  if (picks.length === 0) status = "none";
  else if (picks[0].total >= 0.72) status = "ready";
  else status = "close";

  // A weak best pick gets an upgrade suggestion for its weakest piece.
  if (status === "close" && !missing.some((m) => m.required)) {
    const best = picks[0];
    const fits = best.garments.filter((g) => g.category !== "accessory").map((g) => ({ g, f: formalityFit(g, level) }));
    const weak = fits.sort((a, b) => a.f - b.f)[0];
    if (weak && weak.f < 0.95 && weak.g.category !== "accessory") {
      need(weak.g.category as ShopSlot, `${weak.g.name} is the weakest link for ${codeName}`, false);
    }
  }

  const headline =
    status === "ready"
      ? `You're sorted: ${picks.length} outfit${picks.length > 1 ? "s" : ""} from your closet work for this ${event.name.toLowerCase()}.`
      : status === "close"
        ? `This is the closest we can get from your closet. It works, but one new piece would make it right.`
        : `Sorry, we couldn't find anything in your wardrobe that matches this ${event.name.toLowerCase()} (${codeName}). Here's what's missing and where to find it, new or second-hand.`;

  const tips = [...event.tips];
  if (venue.note) tips.push(venue.note);
  if (modest && !event.modest && !venue.modest) tips.push("Cover shoulders and knees at this venue.");
  if (decision.inferred) tips.push("No dress code on the invite? When in doubt, it's better to be slightly overdressed than underdressed.");

  return {
    event,
    venue,
    decision,
    status,
    headline,
    picks,
    missing,
    excluded,
    tips,
    colours: { prefer: event.prefer ?? [], avoidNote: event.avoid ? AVOID_NOTE[event.avoid] : undefined },
  };
}

// ---------- Saved events ----------

export interface SavedEvent {
  id: string;
  title: string;
  eventId: string;
  venueId: string;
  time: TimeOfDay;
  dressCode: DressCodeId | null;
  /** ISO date (yyyy-mm-dd), optional. */
  date?: string;
  tempC: number;
  createdAt: string;
}

export function daysUntil(date: string | undefined, now = new Date()): number | null {
  if (!date) return null;
  const d = new Date(`${date}T00:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((d.getTime() - today.getTime()) / 86_400_000);
}
