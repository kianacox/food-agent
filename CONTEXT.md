# Food Agent

The domain language for a personal, conversational food assistant that plans
meals and shopping around a diner's dietary constraints.

## Language

**Diner**:
The single person the agent serves, whose dietary constraints shape every
suggestion.
_Avoid_: User, account, client, customer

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
