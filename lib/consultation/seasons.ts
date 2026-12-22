// The 12-season framework used by the colour consultation. A styling
// convention, not a science: the palettes are curated editorial choices.

export type Family = "spring" | "summer" | "autumn" | "winter";
export type SeasonId =
  | "light-spring" | "true-spring" | "bright-spring"
  | "light-summer" | "true-summer" | "soft-summer"
  | "soft-autumn" | "true-autumn" | "deep-autumn"
  | "deep-winter" | "true-winter" | "bright-winter";

export type Shade = { name: string; hex: string };

/** Position on the four axes. temperature, value, chroma: -1..1. contrast: 0..1. */
export interface Axes {
  temperature: number; // cool → warm
  value: number; // deep → light
  chroma: number; // muted → clear
  contrast: number; // low → high
}

export type Metal = "gold" | "silver" | "rose gold" | "mixed metals";

export interface Season {
  id: SeasonId;
  name: string;
  family: Family;
  /** Where it sits, in three words. */
  keywords: string;
  portrait: string;
  axes: Axes;
  best: Shade[];
  neutrals: Shade[];
  caution: Shade[];
  metals: { first: Metal; also: Metal[]; why: string };
  makeup: { lips: Shade[]; blush: Shade[]; eyes: Shade[]; foundation: string };
  /** Indexes into best/neutrals are avoided on purpose: each colour is named. */
  outfits: { occasion: "Everyday" | "Work" | "Evening" | "Celebration"; title: string; pieces: string; colours: Shade[] }[];
  shopping: string[];
}

const s = (name: string, hex: string): Shade => ({ name, hex });
const list = (spec: string): Shade[] =>
  spec.split(",").map((item) => {
    const [name, hex] = item.trim().split("#");
    return s(name.trim(), `#${hex.trim()}`);
  });

type Look = [title: string, pieces: string, colours: string];
const looks = (everyday: Look, work: Look, evening: Look, celebration: Look): Season["outfits"] =>
  (
    [["Everyday", everyday], ["Work", work], ["Evening", evening], ["Celebration", celebration]] as const
  ).map(([occasion, [title, pieces, colours]]) => ({ occasion, title, pieces, colours: list(colours) }));

export const SEASONS: Season[] = [
  {
    id: "light-spring", name: "Light Spring", family: "spring", keywords: "Light · warm · fresh",
    portrait: "Your colouring reads light and gently warm. Sunlit, airy colours keep your face clear; heavy darks can overpower it.",
    axes: { temperature: 0.45, value: 0.85, chroma: 0.35, contrast: 0.3 },
    best: list("peach #f8c3a3, light coral #f59a86, butter #f6e3a1, apple mint #bfe3b4, clear aqua #8fd6cf, periwinkle #a9b8ea, warm pink #f4a7b3, apricot #f5b272, light turquoise #6fc9d0, young leaf #a8cf6f, poppy #ee6f5c, sky #9fcbee"),
    neutrals: list("ivory #f6efdc, oat #e6d5b8, light camel #d2ae7e, warm dove #c9bfb2, stone #b7a68f, clear navy #3d5a85"),
    caution: list("black #111111, burgundy #5e1a2b, charcoal #33363b, olive drab #5c5a2e, deep plum #4a2142"),
    metals: { first: "gold", also: ["rose gold"], why: "Light, polished yellow gold echoes your warmth without weighing it down." },
    makeup: {
      lips: list("peach nude #e59a80, coral gloss #ee7b6c, warm rose #d97a7a"),
      blush: list("apricot #f4a582, light coral #f28e80"),
      eyes: list("champagne #e9d3ab, soft bronze #b98d63, peach shimmer #efb996, fresh taupe #a8917a"),
      foundation: "Look for warm or neutral-warm (peach to golden) undertones. Sheer, luminous textures suit you better than heavy matte.",
    },
    outfits: looks(
      ["Morning light", "Ivory tee, light denim, apricot cardigan", "ivory #f6efdc, apricot #f5b272, sky #9fcbee"],
      ["Soft tailoring", "Oat blazer, aqua blouse, stone trousers", "oat #e6d5b8, clear aqua #8fd6cf, stone #b7a68f"],
      ["Coral hour", "Light coral slip dress, camel sandals", "light coral #f59a86, light camel #d2ae7e"],
      ["Garden party", "Periwinkle midi dress, butter wrap, gold hoops", "periwinkle #a9b8ea, butter #f6e3a1, ivory #f6efdc"],
    ),
    shopping: ["Choose ivory over stark white.", "Swap black basics for clear navy or warm dove.", "Hold the fabric to your face in daylight: it should look sunny, not dusty."],
  },
  {
    id: "true-spring", name: "True Spring", family: "spring", keywords: "Warm · clear · lively",
    portrait: "Golden warmth leads your colouring, with a clear, lively quality. Bright, sun-warmed colours make your skin look rested.",
    axes: { temperature: 1, value: 0.35, chroma: 0.5, contrast: 0.45 },
    best: list("coral #f4735e, marigold #f4b02a, tomato #e8503a, grass green #6fae45, turquoise #1fb5ad, apricot #f59a4a, golden yellow #f6cf3c, salmon #f78f7a, leaf #9cc04a, warm teal #12908e, mandarin #f07a27, bluebell #5a7fd0"),
    neutrals: list("cream #f4e8c9, camel #c7995f, honey tan #b47f45, warm brown #7d5330, khaki sand #c2ab72, marine #2f4f7c"),
    caution: list("black #111111, icy pink #f1dbe8, cool grey #8d929c, plum #5a2a4a, fuchsia #c2187a"),
    metals: { first: "gold", also: ["rose gold", "mixed metals"], why: "Rich yellow gold is the clearest match for a fully warm undertone." },
    makeup: {
      lips: list("warm coral #e96552, poppy #e2493b, caramel nude #c87d5c"),
      blush: list("peach #f39a6e, coral #ef7f6a"),
      eyes: list("gold #c9a24b, copper #b86f3c, warm brown #7d5330, moss #8a9a4a"),
      foundation: "Choose clearly warm (yellow, golden or peach) undertones. Pink-based shades can look ashy or mask-like.",
    },
    outfits: looks(
      ["Market day", "Cream knit, turquoise skirt, tan loafers", "cream #f4e8c9, turquoise #1fb5ad, honey tan #b47f45"],
      ["Golden meeting", "Camel blazer, cream shirt, marine trousers", "camel #c7995f, cream #f4e8c9, marine #2f4f7c"],
      ["Sunset supper", "Tomato red dress, gold cuff", "tomato #e8503a, golden yellow #f6cf3c"],
      ["Bright occasion", "Grass-green suit, coral lip, cream bag", "grass green #6fae45, coral #f4735e, cream #f4e8c9"],
    ),
    shopping: ["Pick warm reds (tomato, poppy) over blue-reds.", "Camel and cream are your everyday base.", "Skip greyed or dusty versions of colours."],
  },
  {
    id: "bright-spring", name: "Bright Spring", family: "spring", keywords: "Bright · warm-leaning · crisp",
    portrait: "Clarity is your signature. There is a sparkle and contrast in your colouring that asks for saturated colour with a warm lean.",
    axes: { temperature: 0.35, value: 0.1, chroma: 0.95, contrast: 0.75 },
    best: list("flame coral #ff5a4e, clear red #e0262f, hot pink #ef3f83, emerald #009e6d, bright turquoise #00b7c2, lemon gold #ffd21f, lime leaf #8cc63f, cobalt #2457c5, tangerine #ff7f11, violet #7b4bb7, watermelon #f8546b, kingfisher #0083a8"),
    neutrals: list("bright ivory #fbf6e6, black navy #1b2440, warm charcoal #3d3936, golden camel #c6924f, clear taupe #a48e78, true navy #1f3466"),
    caution: list("dusty mauve #a98a92, sage grey #9aa392, mustard brown #9c7a26, muted rose #b88a8a, greige #b3aa9c"),
    metals: { first: "gold", also: ["silver", "mixed metals"], why: "High-shine finishes match your clarity; warm gold first, polished silver also works." },
    makeup: {
      lips: list("clear coral #f4544a, watermelon #e8456a, true red #d61f30"),
      blush: list("bright peach #fa8b6b, clear pink #f06f8b"),
      eyes: list("warm champagne #e6cd97, rich brown #6e4628, teal liner #007d86, black brown #2e211b"),
      foundation: "Neutral-warm undertones usually read truest. Keep a fresh, clean finish and avoid heavy bronzer.",
    },
    outfits: looks(
      ["Clean colour", "Bright ivory shirt, true navy jeans, tangerine bag", "bright ivory #fbf6e6, true navy #1f3466, tangerine #ff7f11"],
      ["Sharp contrast", "Black navy suit, turquoise shell top", "black navy #1b2440, bright turquoise #00b7c2"],
      ["City night", "Hot pink dress, black navy heels", "hot pink #ef3f83, black navy #1b2440"],
      ["Statement", "Emerald column dress, clear red lip", "emerald #009e6d, clear red #e0262f"],
    ),
    shopping: ["Choose saturated colour, not pastel or dusty.", "Pair one bright with one crisp neutral.", "If a colour looks muted on the rail, leave it there."],
  },
  {
    id: "light-summer", name: "Light Summer", family: "summer", keywords: "Light · cool · airy",
    portrait: "Your colouring is light and softly cool. Watercolour shades with a blue base look effortless on you.",
    axes: { temperature: -0.45, value: 0.85, chroma: -0.2, contrast: 0.3 },
    best: list("powder blue #b3cde8, lilac #cdbbe3, rose quartz #efbfc9, seafoam #a9d8cd, soft periwinkle #9fafe0, raspberry ice #d9688d, sky #8fc1e3, orchid #cf9fd0, mint ice #c8eadf, strawberry pink #e58597, pale lemon #f4eeb4, cornflower #6f93d2"),
    neutrals: list("soft white #f6f5f1, pearl grey #d6d5d8, rose beige #d3bcb3, dove #aeb0b8, blue grey #8a97ad, soft navy #3b4a6e"),
    caution: list("black #111111, orange #e8772e, mustard #c99a12, rust #a94c26, dark chocolate #3b2417"),
    metals: { first: "silver", also: ["rose gold", "mixed metals"], why: "Fine, softly polished silver or white gold mirrors your cool lightness." },
    makeup: {
      lips: list("sheer rose #cf7686, berry tint #b85c7c, pink nude #c98b8c"),
      blush: list("baby pink #eea3b1, soft rose #dd8797"),
      eyes: list("pearl #ddd8dc, mauve taupe #a48f97, dusty lilac #9d8cb0, soft cocoa #7f6a68"),
      foundation: "Cool or neutral-cool (rosy to neutral) undertones. Very golden foundations can look sallow.",
    },
    outfits: looks(
      ["Cloud day", "Soft white tee, pearl-grey trousers, powder-blue knit", "soft white #f6f5f1, pearl grey #d6d5d8, powder blue #b3cde8"],
      ["Quiet polish", "Blue-grey suit, lilac blouse", "blue grey #8a97ad, lilac #cdbbe3"],
      ["Rose evening", "Raspberry-ice slip, silver sandals", "raspberry ice #d9688d, dove #aeb0b8"],
      ["Summer wedding", "Periwinkle gown, rose quartz wrap", "soft periwinkle #9fafe0, rose quartz #efbfc9"],
    ),
    shopping: ["Soft white beats ivory and stark white.", "Use soft navy or dove where you would reach for black.", "Look for blue-based pinks."],
  },
  {
    id: "true-summer", name: "True Summer", family: "summer", keywords: "Cool · gentle · elegant",
    portrait: "Coolness leads, at a medium, gently muted level. Smoky blues and rose shades bring out an even, calm clarity.",
    axes: { temperature: -1, value: 0.3, chroma: -0.35, contrast: 0.45 },
    best: list("french blue #5f86b8, raspberry #b84a72, rose #d3849a, teal mist #4f9a9a, lavender #a996c8, denim #47698f, cherry rose #b73b58, jade #5ea58d, plum rose #935178, slate blue #6d7fae, watermelon mist #d96d7d, powder #a9c3dd"),
    neutrals: list("soft white #f4f4f2, cool grey #a6aab3, charcoal blue #434d5f, rose brown #7d5f62, mushroom #a79a97, navy #27375c"),
    caution: list("orange #e8772e, golden yellow #f2b81c, rust #a94c26, camel #c19a6b, olive #6b6b2f"),
    metals: { first: "silver", also: ["rose gold"], why: "Silver, platinum and white gold sit naturally against a cool undertone." },
    makeup: {
      lips: list("rosewood #a9566a, raspberry #a93a62, mauve nude #b77e88"),
      blush: list("cool rose #d37b91, soft berry #bd6680"),
      eyes: list("silver taupe #a49b9c, slate #66738a, plum brown #6e5060, soft navy #3c4a6b"),
      foundation: "Choose cool (pink or rosy) or true neutral undertones.",
    },
    outfits: looks(
      ["Blue hour", "Navy knit, mid-blue denim, soft white sneakers", "navy #27375c, denim #47698f, soft white #f4f4f2"],
      ["Tailored calm", "Cool-grey suit, raspberry shell", "cool grey #a6aab3, raspberry #b84a72"],
      ["Berry night", "Plum-rose wrap dress, silver drop earrings", "plum rose #935178, charcoal blue #434d5f"],
      ["Celebration", "Jade or french-blue satin, rose lip", "jade #5ea58d, french blue #5f86b8"],
    ),
    shopping: ["Choose blue-based, slightly smoky colours.", "Grey and navy are your best neutrals.", "Avoid anything with a yellow or orange cast."],
  },
  {
    id: "soft-summer", name: "Soft Summer", family: "summer", keywords: "Muted · cool · tonal",
    portrait: "Softness defines you: cool-leaning and blended, with little harsh contrast. Dusty, tonal colours look expensive on you.",
    axes: { temperature: -0.35, value: 0.05, chroma: -0.95, contrast: 0.3 },
    best: list("dusty rose #b9868f, sage #8fa595, smoky blue #6f8799, mauve #9c7a8e, eucalyptus #6c9488, heather #9e93ad, soft berry #96566c, storm teal #4d7378, faded denim #7d92ae, rosewood #8c5b60, mist green #a9b9a8, grape smoke #6e5b7b"),
    neutrals: list("oyster #e7e3dc, mushroom #a89e96, taupe #8b7d77, pewter #7c8086, slate #4f5763, ink navy #333d54"),
    caution: list("black #111111, pure white #ffffff, bright orange #ff7f11, neon pink #ff2d8d, lemon #ffd21f"),
    metals: { first: "mixed metals", also: ["silver", "rose gold"], why: "Brushed or matte finishes, silver with a touch of rose gold, keep the blend soft." },
    makeup: {
      lips: list("dusty rose #ad6e76, mauve #95606f, soft plum #7f4d62"),
      blush: list("muted rose #c4858d, soft mauve #ae7c8a"),
      eyes: list("mushroom #9c8f87, smoky mauve #7d6674, pewter #73757c, soft olive grey #77796a"),
      foundation: "Neutral to neutral-cool undertones. A soft satin finish mirrors your colouring.",
    },
    outfits: looks(
      ["Tonal ease", "Oyster knit, mushroom trousers, sage scarf", "oyster #e7e3dc, mushroom #a89e96, sage #8fa595"],
      ["Studio", "Slate blazer, dusty-rose top", "slate #4f5763, dusty rose #b9868f"],
      ["Low light", "Grape-smoke satin skirt, mauve knit", "grape smoke #6e5b7b, mauve #9c7a8e"],
      ["Occasion", "Storm-teal column dress, brushed silver", "storm teal #4d7378, pewter #7c8086"],
    ),
    shopping: ["Dress tonally: similar depth head to toe.", "Choose matte and textured over high shine.", "If it looks loud on the hanger, it will wear you."],
  },
  {
    id: "soft-autumn", name: "Soft Autumn", family: "autumn", keywords: "Muted · warm · mellow",
    portrait: "Your colouring is mellow and gently warm. Sun-faded earth tones melt into it beautifully.",
    axes: { temperature: 0.35, value: 0, chroma: -0.95, contrast: 0.3 },
    best: list("terracotta rose #bd7b6b, sage olive #8f9463, soft teal #5a8a82, camel rose #c29478, muted coral #cf8372, moss #7b7f4e, faded gold #c2a25c, dusty peach #d9a188, warm mauve #a67272, celadon #a7b594, clay #a96a4e, smoke teal #467074"),
    neutrals: list("parchment #efe6d3, oatmeal #cfbfa3, fawn #ad9577, mushroom brown #86725f, olive taupe #6e664f, warm slate #55606a"),
    caution: list("black #111111, pure white #ffffff, fuchsia #c2187a, cobalt #1f4fbf, icy blue #cfe6fb"),
    metals: { first: "gold", also: ["rose gold", "mixed metals"], why: "Brushed or antique gold flatters; high-gloss finishes can feel harsh." },
    makeup: {
      lips: list("terracotta nude #b3705d, warm rosewood #9f5d57, peach brown #c0826a"),
      blush: list("soft terracotta #c98068, muted peach #d69a80"),
      eyes: list("sand #cbb391, taupe bronze #8f7457, olive #77764a, soft copper #a86e4b"),
      foundation: "Neutral-warm (soft golden or olive-neutral) undertones. Avoid very pink or very orange.",
    },
    outfits: looks(
      ["Linen weekend", "Parchment shirt, fawn trousers, sage overshirt", "parchment #efe6d3, fawn #ad9577, sage olive #8f9463"],
      ["Warm tailoring", "Oatmeal suit, soft-teal knit", "oatmeal #cfbfa3, soft teal #5a8a82"],
      ["Candlelight", "Clay satin slip, antique gold", "clay #a96a4e, faded gold #c2a25c"],
      ["Occasion", "Moss midi dress, camel-rose wrap", "moss #7b7f4e, camel rose #c29478"],
    ),
    shopping: ["Think suede, linen, brushed cotton.", "Oatmeal replaces white; mushroom brown replaces black.", "Choose colours that look gently sun-washed."],
  },
  {
    id: "true-autumn", name: "True Autumn", family: "autumn", keywords: "Warm · rich · earthy",
    portrait: "Unmistakably golden and rich. Spice, forest and harvest tones give your skin warmth and depth.",
    axes: { temperature: 1, value: -0.3, chroma: -0.2, contrast: 0.5 },
    best: list("rust #b5532a, mustard #cf9a14, olive #6f7030, terracotta #c4683f, forest #3f6238, deep teal #156a6a, pumpkin #d5711f, brick #a63d2a, antique gold #b8902f, moss #848b3c, salmon clay #d37f62, peacock #0f6b78"),
    neutrals: list("cream #efe3c2, camel #bd8c52, tobacco #8c5f33, chocolate #54341f, khaki olive #7d7449, warm navy #2b3e55"),
    caution: list("pure white #ffffff, bubblegum #f08ab6, icy blue #cfe6fb, cool grey #9298a3, fuchsia #c2187a"),
    metals: { first: "gold", also: ["mixed metals"], why: "Deep yellow gold, brass and bronze match your richness." },
    makeup: {
      lips: list("brick #a2432f, cinnamon #a8593c, warm nude #b97455"),
      blush: list("terracotta #c26a47, apricot bronze #cd7f4f"),
      eyes: list("bronze #94642f, khaki #77702f, copper #a95a2a, espresso #4a2e1f"),
      foundation: "Warm golden or olive-warm undertones. Rosy foundations tend to read grey or pink on you.",
    },
    outfits: looks(
      ["Orchard walk", "Cream knit, olive trousers, tan boots", "cream #efe3c2, olive #6f7030, tobacco #8c5f33"],
      ["Boardroom earth", "Chocolate suit, mustard blouse", "chocolate #54341f, mustard #cf9a14"],
      ["Spice evening", "Rust bias dress, brass cuff", "rust #b5532a, antique gold #b8902f"],
      ["Occasion", "Deep-teal gown, warm nude lip", "deep teal #156a6a, camel #bd8c52"],
    ),
    shopping: ["Camel, chocolate and cream are your wardrobe base.", "Reds should lean brick or rust.", "Texture (tweed, cord, leather) loves your palette."],
  },
  {
    id: "deep-autumn", name: "Deep Autumn", family: "autumn", keywords: "Deep · warm · opulent",
    portrait: "Depth leads, with a warm glow underneath. You can carry dark, saturated colour that would swallow others.",
    axes: { temperature: 0.45, value: -0.9, chroma: -0.05, contrast: 0.65 },
    best: list("oxblood #6e1f1c, pine #1f4d38, aubergine #4f2a3f, burnt orange #b4521c, deep teal #0f5257, dark mustard #a97b12, tomato brick #b23a2a, olive night #4e5126, petrol #15495c, mahogany #6b3423, warm emerald #1d6b4a, bronze #8a5f2a"),
    neutrals: list("warm ivory #f0e4cc, tan #b08557, espresso #3b2519, black olive #2b2a1c, charcoal brown #3d3530, deep navy #1c2a44"),
    caution: list("powder blue #c4d8ee, baby pink #f5c9d4, icy lilac #ddd3ee, light grey #cfd2d6, pastel mint #cdeedf"),
    metals: { first: "gold", also: ["mixed metals", "rose gold"], why: "Antique gold and bronze hold their own against deep colouring." },
    makeup: {
      lips: list("spiced red #9c2c24, deep terracotta #9a4a30, cocoa rose #8a4a44"),
      blush: list("brick #a94d36, warm berry #96404a"),
      eyes: list("dark bronze #6e4a23, forest #2f4a30, plum brown #533040, espresso #3b2519"),
      foundation: "Neutral-warm to warm undertones at your true depth. Do not go lighter or greyer to 'brighten'.",
    },
    outfits: looks(
      ["Deep casual", "Warm ivory tee, espresso trousers, pine jacket", "warm ivory #f0e4cc, espresso #3b2519, pine #1f4d38"],
      ["Quiet authority", "Deep-navy suit, oxblood knit", "deep navy #1c2a44, oxblood #6e1f1c"],
      ["After dark", "Aubergine velvet, antique gold", "aubergine #4f2a3f, dark mustard #a97b12"],
      ["Gala", "Petrol satin gown, spiced red lip", "petrol #15495c, tomato brick #b23a2a"],
    ),
    shopping: ["Go deep near the face.", "Espresso and black olive beat flat black.", "If you wear a pale shade, anchor it with something dark."],
  },
  {
    id: "deep-winter", name: "Deep Winter", family: "winter", keywords: "Deep · cool · dramatic",
    portrait: "Deep and cool-leaning with real contrast. Inky darks and jewel tones look sharp and intentional on you.",
    axes: { temperature: -0.45, value: -0.9, chroma: 0.25, contrast: 0.75 },
    best: list("true red #c01030, deep emerald #00664a, royal blue #1d3f9c, plum #5b2064, burgundy #6b1231, deep fuchsia #a3125f, pine teal #00555f, sapphire #14509a, black cherry #4a0f27, violet ink #3f2a78, holly #0f5b3a, icy pink #f3d5e6"),
    neutrals: list("optic white #fafafa, black #101014, charcoal #34363d, cool espresso #35262a, midnight #141d3a, silver grey #b6b9c2"),
    caution: list("camel #c19a6b, orange #e8772e, warm beige #d9c3a0, mustard #c99a12, peach #f6bd9a"),
    metals: { first: "silver", also: ["mixed metals"], why: "High-polish silver, platinum or white gold matches your cool depth." },
    makeup: {
      lips: list("blue red #ab0f2e, deep berry #7e1745, plum nude #8b4c5c"),
      blush: list("deep rose #b04a68, berry #963a5e"),
      eyes: list("charcoal #3a3b42, plum #542c52, ink navy #1d2546, icy highlight #e8e6ee"),
      foundation: "Cool or neutral-cool undertones at your true depth. Avoid orange-leaning shades.",
    },
    outfits: looks(
      ["Sharp basics", "Optic white shirt, black jeans, sapphire knit", "optic white #fafafa, black #101014, sapphire #14509a"],
      ["Power suit", "Midnight suit, burgundy silk", "midnight #141d3a, burgundy #6b1231"],
      ["Black tie", "Black dress, blue-red lip, silver", "black #101014, true red #c01030, silver grey #b6b9c2"],
      ["Jewel night", "Deep-emerald column gown", "deep emerald #00664a, violet ink #3f2a78"],
    ),
    shopping: ["Black is genuinely yours.", "Choose clear jewel tones, not dusty ones.", "Create contrast: dark with crisp white."],
  },
  {
    id: "true-winter", name: "True Winter", family: "winter", keywords: "Cool · clear · striking",
    portrait: "Purely cool and clear. Crisp, blue-based colour and high contrast make your features look defined.",
    axes: { temperature: -1, value: -0.25, chroma: 0.6, contrast: 0.8 },
    best: list("cherry red #c60c3a, cobalt #1247c2, emerald #00855f, magenta #c3127a, royal purple #5b2a91, ice blue #cfe4f7, peacock blue #006a9e, raspberry #b0105a, ultramarine #2a2fa8, cool teal #00747c, ice pink #f6d9ea, ice lemon #f8f6c4"),
    neutrals: list("pure white #ffffff, black #0d0d10, steel #6b7280, graphite #2f3238, navy #101f4a, cool taupe #8f878a"),
    caution: list("camel #c19a6b, rust #a94c26, olive #6b6b2f, peach #f6bd9a, cream #efe3c8"),
    metals: { first: "silver", also: ["mixed metals"], why: "Bright silver and platinum echo your cool clarity." },
    makeup: {
      lips: list("cherry #b80d38, fuchsia #b01870, cool rose #a84a6c"),
      blush: list("cool pink #d65a86, berry #a93864"),
      eyes: list("silver #b9bcc6, graphite #3d4048, navy #1b2a5c, black #141418"),
      foundation: "Cool undertones (pink or blue-pink) or true neutral. Golden shades will fight your skin.",
    },
    outfits: looks(
      ["Monochrome", "Pure white tee, graphite trousers, cobalt coat", "pure white #ffffff, graphite #2f3238, cobalt #1247c2"],
      ["Exact tailoring", "Navy suit, ice-blue shirt", "navy #101f4a, ice blue #cfe4f7"],
      ["Red entrance", "Cherry-red dress, silver", "cherry red #c60c3a, black #0d0d10"],
      ["Celebration", "Magenta or royal purple, sleek black", "magenta #c3127a, royal purple #5b2a91"],
    ),
    shopping: ["Buy true white, not cream.", "Solid colour and bold contrast beat muddy prints.", "Blue-red is your red."],
  },
  {
    id: "bright-winter", name: "Bright Winter", family: "winter", keywords: "Bright · cool-leaning · vivid",
    portrait: "Vivid clarity with a cool lean and strong contrast. Electric colour against black or white is your element.",
    axes: { temperature: -0.35, value: -0.1, chroma: 1, contrast: 0.9 },
    best: list("hot pink #ec1c7f, scarlet #e3102f, electric blue #0057e0, jewel green #009b6b, vivid violet #7a2fc0, cyan #00a9ce, acid lemon #f4ea2a, fuchsia #d0168c, lapis #1f3fbf, turquoise #00a7a0, ice violet #ded7f7, ruby #b5004a"),
    neutrals: list("pure white #ffffff, black #0d0d10, ink #17213f, charcoal #3a3d45, ice grey #dde1e8, clear navy #16307a"),
    caution: list("dusty rose #b9868f, olive #6b6b2f, camel #c19a6b, oatmeal #cfbfa3, muted sage #9aa392"),
    metals: { first: "silver", also: ["mixed metals", "gold"], why: "Mirror-bright silver first; clean, shiny gold can work as an accent." },
    makeup: {
      lips: list("vivid red #d90f2f, hot pink #d81b72, bright berry #a8105a"),
      blush: list("clear pink #ee5c93, raspberry #c73a70"),
      eyes: list("icy silver #d5d8e2, violet #6236a8, sapphire liner #1746b0, black #141418"),
      foundation: "Neutral-cool undertones with a clean, luminous finish.",
    },
    outfits: looks(
      ["Colour pop", "White shirt, black trousers, electric-blue bag", "pure white #ffffff, black #0d0d10, electric blue #0057e0"],
      ["Modern office", "Ink suit, vivid violet top", "ink #17213f, vivid violet #7a2fc0"],
      ["Neon night", "Hot pink mini, black boots", "hot pink #ec1c7f, black #0d0d10"],
      ["Occasion", "Jewel-green satin, scarlet lip", "jewel green #009b6b, scarlet #e3102f"],
    ),
    shopping: ["One vivid colour plus black or white.", "Avoid anything faded or heathered.", "Shine and crisp finishes suit you."],
  },
];

export const seasonById = (id: string | undefined): Season | undefined => SEASONS.find((x) => x.id === id);

/** Hair and eyewear guidance by family: the rest of an in-person draping. */
export const HAIR_EYEWEAR: Record<Family, { hair: string; eyewear: string; avoid: string }> = {
  spring: { hair: "Golden caramel, warm honey or soft strawberry tones lift your colouring. Keep highlights warm and sun-kissed.", eyewear: "Tortoiseshell, gold or light warm-tinted frames.", avoid: "Ashy or blue-black dye, which can drain warmth from your face." },
  summer: { hair: "Cool ash blonde, soft mousy brown or cool chestnut suit you. Keep tones blended and soft.", eyewear: "Silver, rose-gold or soft grey-toned frames.", avoid: "Warm copper or very golden shades, which can look brassy." },
  autumn: { hair: "Rich chestnut, auburn, copper or warm walnut frame your depth and warmth.", eyewear: "Brushed gold, bronze or tortoiseshell frames.", avoid: "Icy platinum or blue-black, which can look harsh on you." },
  winter: { hair: "Deep espresso, true black or cool jet tones give the contrast you carry naturally.", eyewear: "Black, silver or clear crisp frames.", avoid: "Warm golden highlights, which can look muddy against your contrast." },
};
