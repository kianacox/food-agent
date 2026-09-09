import { describe, it, expect } from "vitest";
import { findGlutenViolations } from "./keyword-filter.ts";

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
