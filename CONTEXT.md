# Food Agent

The domain language for a personal, conversational food assistant that plans
meals and shopping around each diner's dietary constraints.

## Language

**Household**:
The set of diners the agent serves. A meal may be for one diner or for several
diners together.
_Avoid_: Profile, family, account, group

**Household token**:
The one shared secret that proves a request comes from the household. Held by
the household, not by a diner: there is a single token, and it gates both the
agent and everything the kitchen knows about the diners. Entered once per
device and kept there; on the server it exists only as an environment
variable, supplied to the application rather than read from inside it.
_Avoid_: Password, API key, login, credentials

**Diner**:
Any one member of the household the agent serves, whose dietary constraints
shape every suggestion made for them.
_Avoid_: User, account, client, customer

**Target**:
The diner or diners a particular meal is for — who is eating. Always supplied
by the caller, never inferred from the message and never defaulted. Cooking for
one child alone applies that child's dietary constraints and no one else's.
_Avoid_: Recipient, audience, for-whom

**Shared meal**:
A meal for more than one diner at once — a target of more than one diner. A
shared meal is one dish that satisfies the union of the target's dietary
constraints, not one dish per diner.
_Avoid_: Group meal, combined meal

**Dietary constraint**:
A rule about what the diner can or will eat, applied to every meal and
shopping suggestion. Always hard: a constraint is never traded off against
taste or ease. One of three kinds — `exclude`, `substitute`, `avoid_as_primary`.
_Avoid_: Restriction, preference, filter

**Exclude**:
A dietary constraint that removes an ingredient outright. Nothing is judged and
nothing is swapped in.
_Avoid_: Ban, forbid, allergy

**Substitute**:
A dietary constraint that keeps the dish and swaps the offending ingredient for
a version that fits. The point is to rescue the dish, not refuse it.
_Avoid_: Replace, swap-out, alternative

**Avoid as primary**:
A dietary constraint that keeps an ingredient out of the main role while
allowing it in a supporting one. The test is whether the dish is built around
the ingredient, not whether it contains any.
_Avoid_: Limit, reduce, minimise

**Preference**:
A soft fact about a diner — a dislike, or a food they reliably eat. Followed
where possible, and always outranked by a dietary constraint.
_Avoid_: Constraint, rule, requirement

**Safe food**:
A food a diner will reliably eat. A preference, not a constraint: a meal should
try to include one, never must.
_Avoid_: Favourite, staple, go-to

**Household policy**:
A rule that applies to every meal whoever it is for — preferring seasonal
ingredients, minimising ultra-processed ones. Kitchen-wide, not per-diner.
_Avoid_: Setting, default, global preference

**Substitution**:
Kitchen knowledge naming what an offending ingredient becomes — wheat pasta
becomes gluten-free pasta. Held by the household, not by a diner, and keyed by
the constraint ingredient it serves.
_Avoid_: Swap map, alternatives, replacements

**Gluten-free (GF)**:
A dietary constraint that excludes gluten-containing ingredients.
_Avoid_: Coeliac-safe, wheat-free

**Lactose-aware**:
A dietary constraint that avoids or limits lactose, rather than excluding all
dairy outright.
_Avoid_: Dairy-free, lactose-intolerant

**Meal**:
A single planned eating occasion the agent proposes or assembles.
_Avoid_: Dish, course

**Recipe**:
The ingredients and steps that produce a meal.
_Avoid_: Formula, method

**Shopping list**:
The set of ingredients the household needs to buy to cook the planned meals.
_Avoid_: Cart, basket, grocery list

## Where decisions are recorded

Design decisions and the reasoning behind them live in the GitHub issue thread
that produced them. This file records what the language *is*; the issue records
why it changed. There is no ADR directory.
