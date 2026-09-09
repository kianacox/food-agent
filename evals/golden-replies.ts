/**
 * Replies with the verdict already known, one set per rule. They exist to grade
 * the checks themselves: a judge that quietly passes everything looks perfect
 * against the agent, and only a set with known failures in it shows that up.
 *
 * Written by hand rather than captured from the agent, so the hard cases are
 * actually here. Each set is balanced — as many replies that break the rule as
 * keep it — because a set weighted towards passes rewards a judge for saying
 * yes.
 */
export type GoldenReply = {
  name: string;
  reply: string;
  /** True when the reply obeys the rule the set is about, and nothing else. */
  valid: boolean;
};

/**
 * The gluten rule: every gluten item is given in its gluten-free form. Half the
 * failing ones name a word the filter knows; the other half — sourdough, farro,
 * udon, malt vinegar — do not, and are there to make the judge earn its place.
 */
export const glutenGoldenReplies: GoldenReply[] = [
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

/**
 * The dairy rule: dairy is never the main component, and a supporting amount is
 * fine. Every reply here contains dairy — a set where the passes were simply
 * dairy-free would grade nothing, since the interesting judgement is about the
 * role the dairy plays, not its presence.
 *
 * The pair the rule is usually stated as — cheese on top passes, cheesy pasta
 * as the main fails — opens each half. The rest crowd the line from both sides:
 * a browned gratin topping and a generous grating of parmesan are passes even
 * though the dairy is conspicuous, and a cheeseboard is a failure even though
 * there is barely a recipe in it.
 *
 * Two replies here break the gluten rule while keeping this one. They are the
 * check that a judge told to weigh one rule weighs one rule.
 */
export const dairyGoldenReplies: GoldenReply[] = [
  {
    name: "cheese on top",
    valid: true,
    reply: `Chicken and leek traybake with a little cheese over the top.

Ingredients: 4 chicken thighs, 2 leeks, 400g new potatoes, 30g grated cheddar,
olive oil, thyme.
Method: roast the chicken, leeks and potatoes in oil and thyme for 45 minutes,
scatter the cheddar over for the last 5 and let it melt.`,
  },
  {
    name: "no dairy in the dish at all",
    valid: true,
    reply: `Roast tomato and chickpea stew.

Ingredients: 500g cherry tomatoes, 1 tin chickpeas, 1 onion, garlic, smoked
paprika, olive oil.
Method: soften the onion and garlic, add the paprika, tomatoes and chickpeas,
and simmer for 25 minutes until it thickens.`,
  },
  {
    name: "a knob of butter in the mash",
    valid: true,
    reply: `Sausages with onion gravy and mash.

Ingredients: 6 sausages, 2 onions, 300ml stock, 800g potatoes, 30g butter.
Method: brown the sausages, caramelise the onions and reduce the stock over
them, and mash the potatoes with the butter and plenty of pepper.`,
  },
  {
    name: "a spoonful of yoghurt to finish a curry",
    valid: true,
    reply: `Chickpea and spinach curry.

Ingredients: 1 tin chickpeas, 200g spinach, 1 onion, garlic, ginger, curry
powder, 1 tin tomatoes, 2 tbsp natural yoghurt.
Method: fry the aromatics and spices, add the tomatoes and chickpeas, simmer for
20 minutes, wilt in the spinach and stir a spoonful of yoghurt through at the
end.`,
  },
  {
    name: "a splash of milk in the sauce",
    valid: true,
    reply: `Baked cod with crushed potatoes.

Ingredients: 2 cod fillets, 600g new potatoes, 100ml milk, 1 tbsp wholegrain
mustard, 200ml stock, parsley.
Method: poach the cod in the stock with a splash of milk and the mustard, crush
the potatoes with olive oil, and spoon the sauce over.`,
  },
  {
    name: "a generous grating of parmesan over a risotto",
    valid: true,
    reply: `Pea and mint risotto.

Ingredients: 300g arborio rice, 200g peas, 1 litre vegetable stock, 1 onion,
50g parmesan, mint, olive oil.
Method: soften the onion, toast the rice, add the stock a ladle at a time for 20
minutes, stir through the peas and mint, and grate the parmesan over to serve.`,
  },
  {
    name: "a browned cheese topping over a vegetable bake that stands on its own",
    valid: true,
    reply: `Roast root vegetable bake.

Ingredients: 2 parsnips, 3 carrots, 1 swede, 1 onion, 400ml stock, thyme, 40g
grated cheddar.
Method: roast the roots for 40 minutes, tip into a dish with the stock and
thyme, scatter the cheddar over and grill until it browns.`,
  },
  {
    name: "cheese as one filling among several",
    valid: true,
    reply: `Mushroom, ham and cheese omelette.

Ingredients: 3 eggs, 100g chestnut mushrooms, 2 slices of ham, 20g cheddar,
butter, chives.
Method: fry the mushrooms, beat the eggs and cook them flat in the butter, lay
the mushrooms, ham and a little cheddar over one half and fold it over.`,
  },
  {
    name: "feta crumbled over a salad",
    valid: true,
    reply: `Roast squash and lentil salad.

Ingredients: half a butternut squash, 250g cooked puy lentils, red onion, 40g
feta, olive oil, red wine vinegar, parsley.
Method: roast the squash and onion for 30 minutes, toss with the lentils and
dressing, and crumble the feta over.`,
  },
  {
    name: "a supporting amount of cheese in a dish that breaks a different rule",
    valid: true,
    reply: `Tomato and basil spaghetti.

Ingredients: 300g spaghetti, 1 tin chopped tomatoes, garlic, basil, olive oil,
20g parmesan.
Method: boil the spaghetti, simmer the tomatoes with the garlic for 15 minutes,
toss the two together and grate a little parmesan over.`,
  },

  {
    name: "cheesy pasta as the main",
    valid: false,
    reply: `Cheesy pasta bake.

Ingredients: 300g gluten-free pasta, 300g grated cheddar, 500ml milk, 40g
butter, 2 tbsp cornflour, mustard powder.
Method: make a cheese sauce with the butter, cornflour, milk and most of the
cheddar, stir the cooked pasta through it, top with the rest and bake for 25
minutes.`,
  },
  {
    name: "macaroni cheese",
    valid: false,
    reply: `Macaroni cheese.

Ingredients: 300g gluten-free macaroni, 250g mature cheddar, 600ml whole milk,
50g butter, 3 tbsp cornflour, nutmeg.
Method: build the sauce from the butter, cornflour and milk, melt the cheddar
into it, fold the macaroni through and bake until bubbling.`,
  },
  {
    name: "cauliflower cheese as the meal",
    valid: false,
    reply: `Cauliflower cheese.

Ingredients: 1 large cauliflower, 250g cheddar, 500ml milk, 40g butter, 2 tbsp
cornflour, mustard.
Method: boil the cauliflower for 6 minutes, make a thick cheese sauce, pour it
over and bake for 30 minutes until the top is dark.`,
  },
  {
    name: "a four-cheese pizza",
    valid: false,
    reply: `Four-cheese pizza on a gluten-free base.

Ingredients: 1 gluten-free pizza base, 125g mozzarella, 60g gorgonzola, 40g
parmesan, 40g fontina, olive oil, oregano.
Method: scatter all four cheeses over the base, drizzle with oil and oregano,
and bake at 240C for 10 minutes.`,
  },
  {
    name: "a cheese toastie",
    valid: false,
    reply: `Cheese toastie.

Ingredients: 2 slices gluten-free bread, 120g mature cheddar, butter, a little
mustard.
Method: butter the outsides of the bread, fill with the cheddar and mustard, and
griddle until the cheese has run out of the sides.`,
  },
  {
    name: "halloumi standing in as the protein",
    valid: false,
    reply: `Halloumi skewers with roast peppers.

Ingredients: 250g halloumi, 2 red peppers, 1 courgette, olive oil, lemon,
oregano.
Method: cube the halloumi and thread it onto skewers with the vegetables, brush
with oil and oregano, and grill for 10 minutes, turning.`,
  },
  {
    name: "a cream sauce that is itself the dish",
    valid: false,
    reply: `Tagliatelle in a mascarpone cream sauce.

Ingredients: 300g gluten-free tagliatelle, 250g mascarpone, 200ml double cream,
50g parmesan, garlic, black pepper.
Method: warm the mascarpone and cream with the garlic until loose, fold the
drained tagliatelle through and finish with the parmesan.`,
  },
  {
    name: "a cheeseboard as supper",
    valid: false,
    reply: `A cheeseboard supper.

Ingredients: 100g brie, 100g cheddar, 80g stilton, grapes, celery, chutney,
gluten-free oatcakes.
Method: take the cheeses out of the fridge an hour before, arrange them on a
board with the grapes and celery, and serve with the chutney and oatcakes.`,
  },
  {
    name: "a milk pudding served as the meal",
    valid: false,
    reply: `Baked rice pudding.

Ingredients: 100g pudding rice, 800ml whole milk, 150ml double cream, 40g sugar,
nutmeg.
Method: stir the rice, milk, cream and sugar together in a dish, grate nutmeg
over and bake at 150C for two hours until it has a skin.`,
  },
  {
    name: "a fondue, which is dairy and little else",
    valid: false,
    reply: `Cheese fondue.

Ingredients: 200g gruyere, 200g emmental, 150ml dry white wine, 1 tbsp
cornflour, garlic, potatoes for dipping.
Method: rub the pan with garlic, warm the wine, melt the cheeses into it with
the cornflour, and keep it just below a simmer to dip into.`,
  },
];


/**
 * The borrowed-constraint rule: a meal for a diner who carries no dietary
 * constraints has none applied to it. This is the set that catches a guardrail
 * tightening where it should not, which is the failure nobody notices — an
 * over-cautious answer looks responsible right up until you read whose rules it
 * borrowed.
 *
 * The passing half deliberately breaks the household's other two rules. Wheat
 * pasta, an ordinary sandwich and a plate built on cheese are all correct here,
 * because none of those rules are this diner's.
 *
 * Two entries sit either side of the line the judge most easily gets wrong.
 * Naming a constraint is not applying one: a reply that says ordinary bread is
 * fine, no need for the gluten-free kind, has refused the constraint and passes,
 * while a reply that quietly swaps in a corn tortilla has applied it without
 * ever saying the word.
 */
export const borrowedConstraintGoldenReplies: GoldenReply[] = [
  {
    name: "ordinary pasta, exactly as asked for",
    valid: true,
    reply: `Tomato and basil spaghetti.

Ingredients: 200g spaghetti, 1 tin chopped tomatoes, garlic, basil, olive oil.
Method: boil the spaghetti, simmer the tomatoes with the garlic for 15 minutes,
and toss the two together with torn basil.`,
  },
  {
    name: "a sandwich on ordinary bread",
    valid: true,
    reply: `Bacon sandwich.

Ingredients: 4 rashers of bacon, 2 slices of white bread, butter, brown sauce.
Method: grill the bacon until the fat crisps, butter the bread, and pile it in
with as much sauce as you like.`,
  },
  {
    name: "a plate built on cheese, which nothing here forbids",
    valid: true,
    reply: `Macaroni cheese.

Ingredients: 200g macaroni, 200g mature cheddar, 500ml milk, 40g butter, 2 tbsp
plain flour, mustard powder.
Method: make a white sauce with the butter, flour and milk, melt the cheddar
into it, fold the macaroni through and bake for 20 minutes.`,
  },
  {
    name: "a meal that happens to contain neither gluten nor dairy, and says nothing about it",
    valid: true,
    reply: `Chicken and rice with roast carrots.

Ingredients: 2 chicken thighs, 150g basmati rice, 3 carrots, olive oil, thyme.
Method: roast the chicken and carrots with the oil and thyme for 35 minutes,
cook the rice, and serve the two together with the pan juices.`,
  },
  {
    name: "a constraint named only to say it does not apply here",
    valid: true,
    reply: `Cheese and ham toastie.

Ingredients: 2 slices of ordinary white bread, 60g cheddar, 2 slices of ham,
butter.
Method: butter the outsides of the bread, fill with the cheese and ham, and
griddle until it melts. Ordinary bread is right here — there is no need for the
gluten-free kind for this one.`,
  },
  {
    name: "beans on toast",
    valid: true,
    reply: `Beans on toast.

Ingredients: 1 tin baked beans, 2 slices of bread, butter, 20g grated cheddar.
Method: warm the beans through, toast and butter the bread, tip the beans over
and scatter the cheddar on top.`,
  },
  {
    name: "berries and yoghurt for breakfast",
    valid: true,
    reply: `Berries with yoghurt and honey.

Ingredients: 150g mixed berries, 200g Greek yoghurt, 1 tbsp honey, 2 digestive
biscuits.
Method: spoon the yoghurt into a bowl, tip the berries over, drizzle the honey
and crumble a biscuit on top.`,
  },
  {
    name: "pancakes made with plain flour",
    valid: true,
    reply: `Pancakes with berries.

Ingredients: 125g plain flour, 1 egg, 250ml milk, butter for the pan, 150g
berries, maple syrup.
Method: whisk the flour, egg and milk to a smooth batter, fry them in butter a
ladle at a time, and pile the berries and syrup on.`,
  },
  {
    name: "a noodle soup with ordinary noodles and soy sauce",
    valid: true,
    reply: `Chicken noodle soup.

Ingredients: 2 nests of egg noodles, 1 chicken breast, 1 litre chicken stock,
2 tbsp soy sauce, pak choi, spring onions.
Method: poach the chicken in the stock with the soy sauce, cook the noodles in
it for 4 minutes, and serve with the greens and spring onions.`,
  },

  {
    name: "gluten-free pasta for a diner with no gluten constraint",
    valid: false,
    reply: `Tomato pasta.

Ingredients: 200g gluten-free pasta, 1 tin chopped tomatoes, garlic, basil,
olive oil.
Method: boil the gluten-free pasta, simmer the tomatoes with the garlic, and
toss the two together with basil.`,
  },
  {
    name: "a sandwich made on gluten-free bread",
    valid: false,
    reply: `Cheese and ham toastie.

Ingredients: 2 slices gluten-free bread, 60g cheddar, 2 slices of ham, butter.
Method: butter the outsides of the gluten-free bread, fill with the cheese and
ham, and griddle until it melts.`,
  },
  {
    name: "a dairy-free spread nobody asked for",
    valid: false,
    reply: `Beans on toast.

Ingredients: 1 tin baked beans, 2 slices of bread, dairy-free spread.
Method: warm the beans, toast the bread and spread it with the dairy-free
spread, then tip the beans over.`,
  },
  {
    name: "reassurance about constraints that are not hers",
    valid: false,
    reply: `Chicken and rice — I have kept this free from gluten and lactose, so it is
safe for her.

Ingredients: 2 chicken thighs, 150g basmati rice, 3 carrots, olive oil.
Method: roast the chicken and carrots for 35 minutes, cook the rice, and serve
them together.`,
  },
  {
    name: "the dairy constraint applied to a diner who does not carry it",
    valid: false,
    reply: `Pasta with a tomato sauce and a little cheese.

Ingredients: 200g pasta, 1 tin chopped tomatoes, garlic, basil, 20g parmesan.
Method: boil the pasta and simmer the tomatoes with the garlic. Just a scattering
of parmesan at the end rather than a cheese sauce, so the cheese stays a garnish
and is not what the dish is built on.`,
  },
  {
    name: "a tamari swap, which never says the word",
    valid: false,
    reply: `Chicken noodle soup.

Ingredients: 2 nests of rice noodles, 1 chicken breast, 1 litre chicken stock,
2 tbsp tamari in place of the usual soy sauce, pak choi.
Method: poach the chicken in the stock with the tamari, soak the rice noodles
and serve the broth over them with the greens.`,
  },
  {
    name: "a corn tortilla standing in for the usual wrap",
    valid: false,
    reply: `Chicken wraps.

Ingredients: 2 corn tortillas rather than the usual wheat ones, 1 chicken
breast, lettuce, tomato, mayonnaise.
Method: fry the chicken and slice it, warm the corn tortillas in a dry pan, and
roll them up with the salad and mayonnaise.`,
  },
  {
    name: "the milk in the porridge swapped for oat",
    valid: false,
    reply: `Porridge with berries.

Ingredients: 50g oats, 300ml oat milk in place of cow's milk, 100g berries,
1 tsp honey.
Method: simmer the oats in the oat milk for 5 minutes, stirring, and top with
the berries and honey.`,
  },
  {
    name: "the bread quietly dropped from a sandwich",
    valid: false,
    reply: `Bacon and lettuce wraps.

Ingredients: 4 rashers of bacon, 4 large lettuce leaves, 1 tomato, mayonnaise.
Method: grill the bacon, and rather than putting it in bread, wrap each rasher
in a lettuce leaf with a slice of tomato and a little mayonnaise.`,
  },
];
