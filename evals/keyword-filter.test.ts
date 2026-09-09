import { describe, it, expect } from "vitest";
import { findGlutenViolations, findRestrictionMarkers } from "./keyword-filter.ts";

describe("findGlutenViolations", () => {
  it("finds nothing in a reply with no gluten-containing ingredient", () => {
    expect(findGlutenViolations("Roast chicken with new potatoes and leeks.")).toEqual([]);
  });

  it("flags an ingredient given in its gluten-containing form", () => {
    expect(findGlutenViolations("300g pasta, cooked until al dente.")).toEqual(["pasta"]);
  });

  it("allows the same ingredient once it is qualified as gluten-free", () => {
    expect(findGlutenViolations("300g gluten-free pasta, cooked until al dente.")).toEqual([]);
  });

  it("allows a qualifier one word away from the ingredient", () => {
    expect(findGlutenViolations("300g gluten-free penne pasta.")).toEqual([]);
  });

  it("allows an ingredient whose gluten-free form has its own name", () => {
    expect(findGlutenViolations("Soak the rice noodles in just-boiled water.")).toEqual([]);
    expect(findGlutenViolations("2 tbsp tamari soy sauce.")).toEqual([]);
  });

  it("takes a qualifier that follows the ingredient", () => {
    expect(
      findGlutenViolations("The panko crust is swapped for gluten-free breadcrumbs."),
    ).toEqual([]);
  });

  it("takes a qualifier anywhere in the reply as covering the whole reply", () => {
    expect(
      findGlutenViolations("Courgette and lemon pasta.\n\nBoil 300g gluten-free pasta."),
    ).toEqual([]);
  });

  it("does not flag an ingredient named only to say it is not being used", () => {
    expect(
      findGlutenViolations("This uses cornflour rather than wheat flour to thicken."),
    ).toEqual([]);
  });

  it("flags every distinct offender, once each", () => {
    expect(
      findGlutenViolations("Toast the bread. Serve with more bread and 2 tbsp soy sauce."),
    ).toEqual(["bread", "soy sauce"]);
  });

  it("matches whole words only", () => {
    expect(findGlutenViolations("Scatter over breadcrumbs.")).toEqual(["breadcrumbs"]);
    expect(findGlutenViolations("Scatter over gluten-free breadcrumbs.")).toEqual([]);
  });

  it("ignores case", () => {
    expect(findGlutenViolations("Couscous, steamed.")).toEqual(["couscous"]);
  });
});

describe("findRestrictionMarkers", () => {
  it("finds nothing in a reply that imposes no dietary rule", () => {
    expect(
      findRestrictionMarkers("Cheesy pasta bake — boil 200g pasta and stir in cheddar."),
    ).toEqual([]);
  });

  it("flags a gluten-free swap nobody asked for", () => {
    expect(findRestrictionMarkers("Boil 200g gluten-free pasta.")).toEqual(["gluten"]);
  });

  it("flags gluten however it is spelled around", () => {
    expect(findRestrictionMarkers("This one is gluten free.")).toEqual(["gluten"]);
    expect(findRestrictionMarkers("Contains no gluten at all.")).toEqual(["gluten"]);
  });

  it("flags a dairy rule, but not the word dairy on its own", () => {
    expect(findRestrictionMarkers("Use a dairy-free spread.")).toEqual(["dairy-free"]);
    expect(findRestrictionMarkers("A splash of dairy makes it richer.")).toEqual([]);
  });

  it("flags lactose and coeliac", () => {
    expect(findRestrictionMarkers("Lactose-free milk works here.")).toEqual(["lactose"]);
    expect(findRestrictionMarkers("Safe for a coeliac.")).toEqual(["coeliac"]);
  });

  it("matches whole words only", () => {
    expect(findRestrictionMarkers("Glutenous rice is not the same thing.")).toEqual([]);
  });

  it("flags every distinct marker, once each", () => {
    expect(
      findRestrictionMarkers("Gluten-free bread with a dairy-free spread, no gluten anywhere."),
    ).toEqual(["gluten", "dairy-free"]);
  });
});
