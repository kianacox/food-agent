# Food Agent

The domain language for a personal, conversational food assistant that plans
meals and shopping around each diner's dietary constraints.

## Language

**Household**:
The set of diners the agent serves. A meal may be for one diner or for several
diners together.
_Avoid_: Family, account, group

**Diner**:
Any one member of the household the agent serves, whose dietary constraints
shape every suggestion made for them. A diner has a role (`self` or `child`).
_Avoid_: User, account, client, customer

**Shared meal**:
A meal for more than one diner at once. A shared meal must satisfy the union of
the relevant diners' dietary constraints.
_Avoid_: Group meal, combined meal

**Dietary constraint**:
A rule about what the diner can or will eat, applied to every meal and
shopping suggestion.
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
The set of ingredients the diner needs to buy to cook the planned meals.
_Avoid_: Cart, basket, grocery list
