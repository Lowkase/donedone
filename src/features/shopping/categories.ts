import { itemKey } from "@/features/lists/paste-import";

/**
 * Shopping categories in the order a typical Ontario grocery store is walked
 * (D72): produce by the door, bakery and deli, meat along the back, dairy,
 * the centre aisles, then frozen last so it stays cold. Matches the
 * `shopping_category` enum in the database.
 */
export const CATEGORIES = [
  { id: "produce", label: "Produce" },
  { id: "bakery", label: "Bakery" },
  { id: "deli", label: "Deli and prepared" },
  { id: "meat", label: "Meat and seafood" },
  { id: "dairy", label: "Dairy and eggs" },
  { id: "pantry", label: "Pantry" },
  { id: "snacks", label: "Snacks and drinks" },
  { id: "frozen", label: "Frozen" },
  { id: "household", label: "Household and cleaning" },
  { id: "personal", label: "Personal care and pharmacy" },
  { id: "other", label: "Other" },
] as const;

export type Category = (typeof CATEGORIES)[number]["id"];

export const CATEGORY_IDS = CATEGORIES.map((c) => c.id) as [Category, ...Category[]];

export const categoryLabel = (id: Category) =>
  CATEGORIES.find((c) => c.id === id)?.label ?? "Other";

/** The household's own choices, by item key. */
export type RememberedCategories = Record<string, Category>;

const words = (list: string) => list.trim().split(/\s+/);

// Single words, matched against the item's words (last word first, since in
// "chicken broth" or "strawberry yogurt" the last word says what it is).
// Plurals are folded, so list the singular.
const WORDS: Record<Exclude<Category, "other">, string[]> = {
  produce: words(`
    apple banana orange lemon lime grapefruit clementine mandarin tangerine pear peach
    plum nectarine apricot cherry grape strawberry blueberry raspberry blackberry
    cranberry berry melon cantaloupe honeydew watermelon pineapple mango papaya kiwi
    avocado pomegranate fig date coconut rhubarb fruit lettuce romaine arugula spinach
    kale chard cabbage bok choy broccoli broccolini cauliflower carrot celery cucumber
    zucchini squash pumpkin eggplant pepper jalapeno tomato potato yam onion shallot
    scallion leek garlic ginger mushroom corn pea bean asparagus beet radish turnip
    parsnip rutabaga fennel artichoke sprout herb parsley cilantro basil mint dill thyme
    rosemary sage chive salad veggie vegetable greens microgreens
  `),
  bakery: words(`
    bread loaf baguette bun roll bagel croissant muffin scone tortilla pita naan wrap
    crumpet focaccia ciabatta sourdough rye brioche danish donut doughnut cake
    cupcake pie tart cookie brownie
  `),
  deli: words(`
    deli ham salami pepperoni prosciutto pastrami bologna hummus tzatziki rotisserie
    sushi dip
  `),
  meat: words(`
    meat beef steak chicken pork lamb veal turkey bacon sausage chorizo hotdog wiener
    burger patty mince rib roast tenderloin loin chop brisket drumstick thigh wing breast
    fish salmon tuna cod haddock halibut tilapia trout shrimp prawn scallop crab lobster
    mussel clam oyster seafood
  `),
  dairy: words(`
    milk cream butter margarine cheese cheddar mozzarella parmesan feta brie gouda
    ricotta cottage yogurt yoghurt kefir egg eggnog
  `),
  pantry: words(`
    flour sugar salt pepper spice cinnamon paprika cumin oregano vanilla yeast baking
    rice pasta spaghetti penne macaroni noodle lasagna couscous quinoa oat oatmeal cereal
    granola soup broth stock bouillon sauce salsa ketchup mustard mayo mayonnaise relish
    vinegar oil honey syrup jam jelly peanut nutella spread lentil chickpea can canned
    tin tinned paste gravy seasoning crumb breadcrumb cornstarch cocoa chocolate nut
    almond walnut pecan cashew raisin seed coffee tea
  `),
  snacks: words(`
    chip cracker pretzel popcorn candy gum bar snack juice pop soda water sparkling
    seltzer beer wine cider kombucha drink lemonade
  `),
  frozen: words(`
    frozen ice popsicle pizza waffle nugget
  `),
  household: words(`
    paper towel toilet tissue napkin foil wrap bag garbage trash detergent dishwasher
    dish laundry bleach cleaner wipe sponge battery bulb lightbulb candle filter
    softener dryer
  `),
  personal: words(`
    shampoo conditioner soap bodywash deodorant toothpaste toothbrush floss mouthwash
    razor lotion sunscreen tampon pad diaper vitamin medicine tylenol advil ibuprofen
    acetaminophen bandage bandaid polysporin cotton
  `),
};

// Phrases that would be misread word by word. Checked first, longest first.
const PHRASES: Record<string, Category> = {
  "ice cream": "frozen",
  "frozen yogurt": "frozen",
  "frozen pizza": "frozen",
  "frozen fruit": "frozen",
  "frozen vegetable": "frozen",
  "fish stick": "frozen",
  "french fry": "frozen",
  "sour cream": "dairy",
  "cream cheese": "dairy",
  "whipping cream": "dairy",
  "coffee cream": "dairy",
  "almond milk": "dairy",
  "oat milk": "dairy",
  "soy milk": "dairy",
  "peanut butter": "pantry",
  "almond butter": "pantry",
  "baking soda": "pantry",
  "baking powder": "pantry",
  "maple syrup": "pantry",
  "olive oil": "pantry",
  "chocolate bar": "snacks",
  "granola bar": "snacks",
  "sparkling water": "snacks",
  "garlic bread": "bakery",
  "hot dog bun": "bakery",
  "hamburger bun": "bakery",
  "hot dog": "meat",
  "ground beef": "meat",
  "ground turkey": "meat",
  "chicken broth": "pantry",
  "black pepper": "pantry",
  "chocolate chip": "pantry",
  "canned tuna": "pantry",
  "canned bean": "pantry",
  "tea bag": "pantry",
  "iced tea": "snacks",
  "beef broth": "pantry",
  "dish soap": "household",
  "hand soap": "personal",
  "paper towel": "household",
  "toilet paper": "household",
  "plastic wrap": "household",
  "cling wrap": "household",
  "aluminum foil": "household",
  "tin foil": "household",
  "garbage bag": "household",
  "zip lock": "household",
  "ziploc bag": "household",
  "cotton swab": "personal",
  "q tip": "personal",
  "dog food": "other",
  "cat food": "other",
  "cat litter": "other",
};

/** Folds plurals the same way item keys do, on both sides of every comparison. */
const fold = (text: string) =>
  text
    .split(" ")
    .map((word) => itemKey(word))
    .join(" ");

const WORD_CATEGORY = new Map<string, Category>();
for (const [category, list] of Object.entries(WORDS) as [Category, string[]][]) {
  // First listing wins, so ambiguous words sit where they're most often bought.
  for (const word of list.map(fold))
    if (!WORD_CATEGORY.has(word)) WORD_CATEGORY.set(word, category);
}
const PHRASE_LIST = Object.entries(PHRASES)
  .map(([phrase, category]) => [fold(phrase), category] as const)
  .sort((a, b) => b[0].length - a[0].length);

/** Best guess from the name alone. Anything unknown is "other". */
export function guessCategory(name: string): Category {
  const list = fold(itemKey(name)).split(" ").filter(Boolean);
  const text = ` ${list.join(" ")} `;
  for (const [phrase, category] of PHRASE_LIST) {
    if (text.includes(` ${phrase} `)) return category;
  }
  if (list.includes("frozen")) return "frozen";
  for (let i = list.length - 1; i >= 0; i--) {
    const hit = WORD_CATEGORY.get(list[i]!);
    if (hit) return hit;
  }
  return "other";
}

/** The household's remembered choice for this name, otherwise the guess. */
export function categoryFor(name: string, remembered: RememberedCategories): Category {
  return remembered[itemKey(name)] ?? guessCategory(name);
}
