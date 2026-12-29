# Working on Output Browser

The rules for anyone who changes this repository, person or assistant.

## Before you start

1. Read this page, `README.md` and `docs/README.md`. Then open only the pages
   your change touches. `docs/ARCHITECTURE.md` says which file does what.
2. Look in `docs/DECISIONS.md` before you propose an approach. It may have been
   turned down already. `docs/LIMITATIONS.md` lists what Output doesn't do yet.
3. For anything a person sees, read the shared visual language first:
   [Itasca](https://github.com/Good-Input-Co/kadunce/blob/main/docs/ITASCA-VISUAL-LANGUAGE.md),
   in the Kadunce repository. `docs/LOOK.md` says how Output uses it.

If you have the private Shuffle checkout beside this one, also read
`../shuffle/docs/suite/OUTPUT-BROWSER-CONTRACT.md`. The plan, design approvals,
test results and work that spans repositories are kept with it. Without that
checkout, say that the record wasn't available. Don't invent a plan.

## Rules for every Good Input repository

- Get the maintainer's agreement on behavior and looks before you build. Open an
  issue with your evidence, limits and alternatives. For anything people see,
  include a picture. Don't build a proposal that hasn't been agreed.
- Change only what was asked for. Report anything else you find.
- Nothing merges until the maintainer has accepted it on their own PC, even when
  every test passes. If it can't be seen there, say so, say how you tried it, and
  wait for a yes.
- If these pages don't answer a question, ask the maintainer. Don't guess.
- One person or assistant changes the code in a repository at a time. Anyone
  else only reviews, or works on different files.
- Reproduce a bug before you fix it, and measure what causes it.
- Never depend on Shuffle's private features. Every browsing feature must work
  without Shuffle. Anything that uses the desktop (cards, media controls, Search,
  Space follows Workspace) is left out when that part of the desktop isn't there.

## Rules for Output Browser

- Change Firefox only through `profile/chrome/` and the settings files. Never
  change Firefox's own files here: that would be a fork.
- Never hand out a changed Firefox under Mozilla's name. Output's own build goes
  out under Output's name (`docs/UPSTREAM.md`).
- A visible change follows a picture the maintainer has agreed to. Check it on a
  running desktop before you call it done (`docs/TESTING.md`).
- Measure what is on the screen. Don't report a fix you haven't seen work.
- Test with throwaway tabs, groups and Spaces, never a person's own.
- Never touch `~/.local/share/output-browser`. An earlier version of Output kept
  its data there, and someone may still have theirs.

## Writing

- This repository is public. Documents, code comments and commit messages say
  what the software does now.
- Leave out people's names, approvals and their dates, and anything from a chat
  or a handover. `verify.sh` catches some of these, but not all.
- Plans are kept privately, never here.
- Put a decision in `docs/DECISIONS.md`: the rule, why, and what was turned
  down.
- Code comments explain what the code does and why, and nothing else.

## Git history

- Commits carry no AI assistant as author or committer, and no credit lines for
  one. The `Commit credit` check enforces it.
- Changes reach `main` through a pull request.
- Before you push, clean up your commits. They should show product or
  engineering changes, not your debugging. Keep separate decisions in separate
  commits.
- Never rewrite history you have pushed.

## Checks

Run `bash verify.sh` before every push. `docs/TESTING.md` lists the other checks
and what each one needs.
