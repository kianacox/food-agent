# Food Agent

The domain language for a personal, conversational food assistant that plans
meals and shopping around the dietary constraints of a household's diners.

## Language

**Diner**:
A person in the household the agent can plan a meal for, carrying their own
dietary constraints, dislikes and safe foods. A meal names one or more diners
as its target, and only those diners' constraints shape it.
_Avoid_: User, account, client, customer, member

**Household**:
The diners the agent serves, together with the policy that applies to every
meal whoever it is for (prefer seasonal, minimise ultra-processed) and the
kitchen's substitution knowledge. Hand-edited; the agent never writes to it.
_Avoid_: Profile, family, account, settings

**Dietary constraint**:
A rule about what a diner can or will eat, applied to every meal and shopping
suggestion targeting them.
_Avoid_: Restriction, preference, filter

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
