# 0001 — A diner is any household member; the household is the set

- **Date**: 2026-08-27
- **Status**: Accepted

## Context

`CONTEXT.md` defined **Diner** as "the single person the agent serves." That
contradicted the domain model already built in `src/profile.ts`, where
`ProfileSchema` holds an array of `diners` (currently `Kiana` with role `self`
and `Wednesday` with role `child`). Ticket #6 (the per-person system-prompt
builder) renders a prompt for a target that can be one diner or several, and a
shared meal must satisfy the union of the relevant diners' constraints. The
"single person" definition could not express any of that.

The contradiction surfaced while designing the system prompt's role: the role
must name who the agent serves, and "a single diner" was wrong.

## Decision

- **Diner** is redefined as *any one member of the household*, with a role
  (`self` or `child`). Its dietary constraints shape every suggestion made
  *for that diner*.
- **Household** is added: the set of diners the agent serves.
- **Shared meal** is added: a meal for more than one diner at once, which must
  satisfy the *union* of the relevant diners' dietary constraints.
- `CONTEXT.md` is updated to match. `src/profile.ts` already reflects this
  shape (an array of diners) and needs no change.

## Consequences

- The system prompt's role names *the household*; a per-meal section names the
  specific diner(s) the meal is for (the target passed to the #6 builder).
- Later slices (shopping list, planning) inherit the household framing for free.
- The `ai-engineering` teaching repo used "user" and "restrictions" in lesson
  0006's worksheet. Those conflict with this domain language and are corrected
  separately in that repo (`diner` / `dietary constraint`). `CONTEXT.md` is the
  single source of truth for domain terms across both repos.
