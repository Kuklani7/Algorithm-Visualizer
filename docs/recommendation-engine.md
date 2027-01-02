# Recommendation engine

`/recommend` asks a few questions and names a suitable algorithm. It is a list of rules in
`src/learning/recommend.ts`, without any AI or network access.

A **guide** covers one kind of problem and has questions and rules. A question can have a `when`
condition and is skipped if earlier answers make it pointless. Changing an answer removes the later ones
that no longer apply. When all open questions are answered, the first rule that matches decides, so
special cases come before general ones.

A recommendation contains:

- the algorithm and why it fits these answers,
- the assumptions, for example that no weight is negative,
- alternatives and when they are the better choice,
- known algorithms that do not fit, and why.

Time and space come from the catalog, so they cannot differ from the algorithm's page.

`tests/guidance.test.ts` goes through every combination of answers. Each has to lead to a recommendation
that exists in the catalog and does not list its own choice as unsuitable.
