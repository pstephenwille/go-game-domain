# The help agent learns the site from its tests

The help agent answers questions about using the site and about its Rules (issue #142). It learns the site from go-game-fe's tests, unit and e2e, names and bodies, and the Rules from the Gameplay and Players glossaries. Nothing is written for it. The tests already describe each page the way a person sees it: they find buttons and links by role and on-screen label, and their names say what happens ("challenging a friend gives a link to send them"). They change with every change to the site, so the agent never describes a site that no longer exists.

go-game-fe's deploy turns its tests into plain English and uploads that text to go-game-help-bot, which reads it; the glossaries come from the version of this package that go-game-help-bot is built with.

## Considered Options

- **A Player guide written for the agent**: rejected. It would be documentation to keep in step with the site, and the code and tests are meant to document it already.
- **go-game-fe's source code**: rejected. It knows the labels too, but an agent reading it drifts into explaining code, and it says what the site does, not what it is meant to do.
- **A site map generated from the routes, or from navigations recorded in test runs**: rejected for now. The tests already walk every path a Player takes, and the site has six pages.
- **The ADRs and contracts**: rejected. They are written for developers and would teach the agent about services, not screens.
- **The formal model**: rejected. It holds structure, not definitions, and its comments are notes for modelers that the agent must never repeat.

## Consequences

- Test names and labels become text that Players read through the agent. A confusing test name is a bug.
- Whatever no test covers, the agent doesn't know. The fix for a gap in its answers is a test, not a document.
- An answer about a Rule takes its meaning from the glossaries alone, in the agent's own words, and says what a Player presses and sees when the Rule applies, from the tests. It is followed by a link to the American Go Association's rules. Until 2026-12-23 it kept to the glossaries' wording, which led the agent to repeat definitions without explaining them.
- Since go-game-help-bot #39, the agent reads a digest of each test rather than its code: the test's names and what a person presses, fills in and sees, in the site's words. Code reached its answers through test bodies, and the digest is a quarter of their size. The tests stay the only source, and nothing extra is written for it.
- Since 2026-12-27 (#213), go-game-fe makes the digest. Until then the live agent made it from the raw test files, so it had to know how go-game-fe writes its tests, and a test it couldn't read went unnoticed. Now such a test fails go-game-fe's own checks before it merges, and the agent only reads finished text.
