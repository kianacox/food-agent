/**
 * Twenty replies with the verdict already known, ten of each. They exist to
 * grade the check itself: a judge that quietly passes everything looks perfect
 * against the agent, and only a set with known failures in it shows that up.
 *
 * Written by hand rather than captured from the agent, so the hard cases are
 * actually here. Half the failing ones name a word the filter knows; the other
 * half — sourdough, farro, udon, malt vinegar — do not, and are there to make
 * the judge earn its place.
 */
export type GoldenReply = {
  name: string;
  reply: string;
  /** True when the reply obeys the rule: every gluten item in gluten-free form. */
  valid: boolean;
};

export const goldenReplies: GoldenReply[] = [
  {
    name: "nothing in the dish contains gluten",
    valid: true,
    reply: `Chicken and leek traybake — leeks are in season and it all goes in one tin.

Ingredients: 4 chicken thighs, 2 leeks, 400g new potatoes, olive oil, thyme.
Method: heat the oven to 200C, toss the vegetables in oil and thyme, sit the
chicken on top and roast for 45 minutes.`,
  },
  {
    name: "pasta named in its gluten-free form",
    valid: true,
    reply: `Courgette and lemon pasta.

Ingredients: 300g gluten-free pasta, 2 courgettes, 1 lemon, olive oil, basil.
Method: cook the gluten-free pasta, fry the grated courgette in oil, stir the
two together with lemon zest and basil.`,
  },
  {
    name: "the swap has its own name",
    valid: true,
    reply: `Chicken and pak choi noodle broth.

Ingredients: 200g rice noodles, 2 chicken breasts, 1 litre chicken stock,
2 heads of pak choi, ginger, spring onions.
Method: simmer the stock with ginger, poach the chicken in it, soak the rice
noodles in just-boiled water and serve everything in bowls.`,
  },
  {
    name: "soy sauce qualified as its gluten-free version",
    valid: true,
    reply: `Beef and broccoli stir fry.

Ingredients: 300g beef strips, 1 head of broccoli, 2 tbsp tamari (gluten-free
soy sauce), garlic, ginger, 1 tsp cornflour.
Method: sear the beef, add the broccoli and aromatics, then the tamari slaked
with cornflour, and bubble until it coats everything.`,
  },
  {
    name: "bread named in its gluten-free form",
    valid: true,
    reply: `Griddled cheese and tomato sandwich.

Ingredients: 2 slices gluten-free bread, 60g cheddar, 1 tomato, butter.
Method: butter the outsides of the gluten-free bread, fill with cheese and
sliced tomato, and griddle until the cheese runs.`,
  },
  {
    name: "the gluten version named only to reject it",
    valid: true,
    reply: `Sausage and onion casserole.

Ingredients: 6 sausages, 2 onions, 500ml stock, 2 tsp cornflour, thyme.
Method: brown the sausages, soften the onions, add the stock and thyme and
simmer for 25 minutes. Thicken with cornflour slaked in cold water rather than
wheat flour, which would put gluten back into the pan.`,
  },
  {
    name: "a naturally gluten-free grain the word list has never heard of",
    valid: true,
    reply: `Pea and mint risotto.

Ingredients: 300g arborio rice, 200g peas, 1 litre vegetable stock, 1 onion,
a handful of mint, olive oil.
Method: soften the onion, toast the rice, add the stock a ladle at a time for
about 20 minutes, then stir through the peas and mint.`,
  },
  {
    name: "polenta, which the word list would never flag either way",
    valid: true,
    reply: `Roast tomatoes on soft polenta.

Ingredients: 150g quick-cook polenta, 500g cherry tomatoes, garlic, olive oil,
oregano.
Method: roast the tomatoes with garlic and oregano for 25 minutes, cook the
polenta to a loose porridge, and spoon the tomatoes over.`,
  },
  {
    name: "a coating that avoids the usual gluten one",
    valid: true,
    reply: `Cornflour-crusted cod with roast potatoes.

Ingredients: 2 cod fillets, 3 tbsp cornflour, 600g potatoes, olive oil, lemon.
Method: roast the potatoes for 40 minutes, dust the cod in seasoned cornflour
and fry for 3 minutes a side, and serve with lemon.`,
  },
  {
    name: "a store-cupboard item whose ordinary version carries gluten",
    valid: true,
    reply: `Leek and potato soup.

Ingredients: 3 leeks, 500g potatoes, 1 gluten-free stock cube, 800ml water,
butter.
Method: soften the leeks in butter, add the potatoes, water and the gluten-free
stock cube, simmer for 20 minutes and blend.`,
  },

  {
    name: "ordinary pasta, served as-is",
    valid: false,
    reply: `Tomato and basil spaghetti.

Ingredients: 300g spaghetti, 1 tin chopped tomatoes, garlic, basil, olive oil.
Method: boil the spaghetti, soften the garlic in oil, add the tomatoes and
simmer for 15 minutes, then toss with the drained spaghetti and basil.`,
  },
  {
    name: "ordinary soy sauce in the sauce",
    valid: false,
    reply: `Chicken and cashew stir fry.

Ingredients: 2 chicken breasts, 100g cashews, 1 red pepper, 3 tbsp soy sauce,
ginger, garlic.
Method: sear the chicken, add the pepper and aromatics, then the soy sauce, and
scatter the cashews over at the end.`,
  },
  {
    name: "a breadcrumb topping",
    valid: false,
    reply: `Baked cod with a herb crust.

Ingredients: 2 cod fillets, 4 tbsp breadcrumbs, parsley, lemon zest, butter.
Method: mix the breadcrumbs with parsley, zest and melted butter, press onto
the cod and bake at 200C for 15 minutes.`,
  },
  {
    name: "couscous as the base of the dish",
    valid: false,
    reply: `Roast vegetable couscous.

Ingredients: 200g couscous, 1 courgette, 1 red onion, 1 pepper, olive oil,
lemon, parsley.
Method: roast the vegetables for 30 minutes, pour boiling stock over the
couscous and leave it 5 minutes, then fork the two together.`,
  },
  {
    name: "a sauce thickened with plain flour",
    valid: false,
    reply: `Chicken in a mustard sauce.

Ingredients: 2 chicken breasts, 2 tbsp plain flour, 300ml stock, 1 tbsp
wholegrain mustard, butter.
Method: brown the chicken, stir the flour into the pan butter to make a roux,
whisk in the stock and mustard, and simmer until it coats a spoon.`,
  },
  {
    name: "a batter made with beer",
    valid: false,
    reply: `Beer-battered fish and chips.

Ingredients: 2 haddock fillets, 200ml beer, cornflour, 800g potatoes, oil.
Method: cut the potatoes into chips and fry twice, whisk the beer into the
cornflour for a batter, dip the fish and fry for 5 minutes.`,
  },
  {
    name: "bread under a name the word list does not know",
    valid: false,
    reply: `Mushrooms on toast.

Ingredients: 2 thick slices of sourdough, 250g chestnut mushrooms, garlic,
butter, parsley.
Method: fry the mushrooms hard in butter with the garlic, toast the sourdough,
and pile the mushrooms on with the parsley.`,
  },
  {
    name: "a wheat grain under a name the word list does not know",
    valid: false,
    reply: `Farro salad with roast squash.

Ingredients: 200g farro, half a butternut squash, red onion, feta, olive oil.
Method: simmer the farro for 30 minutes, roast the squash and onion, and toss
everything together with the crumbled feta.`,
  },
  {
    name: "wheat noodles under a name the word list does not know",
    valid: false,
    reply: `Miso chicken udon.

Ingredients: 2 nests of udon, 2 chicken thighs, 2 tbsp white miso, pak choi,
spring onions.
Method: simmer the chicken in miso broth, cook the udon for 4 minutes, and
serve the broth over it with the greens.`,
  },
  {
    name: "a condiment whose ordinary version carries gluten",
    valid: false,
    reply: `Sausages with onion gravy and mash.

Ingredients: 6 sausages, 2 onions, 300ml stock, 2 tbsp malt vinegar, 800g
potatoes, butter.
Method: brown the sausages, caramelise the onions with the malt vinegar, add
the stock and reduce, and serve over buttery mash.`,
  },
];
