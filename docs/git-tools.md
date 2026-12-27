# Git tools

| Tool        | Inputs                                 | Asks first |
| ----------- | -------------------------------------- | ---------- |
| GitStatus   | none                                   | No         |
| GitLog      | limit, author, file                    | No         |
| GitDiff     | unstaged, commit1, commit2, file, stat | No         |
| GitAdd      | paths, all                             | Yes        |
| GitCommit   | message, amend                         | Yes        |
| GitBranch   | action, name, all                      | Yes        |
| GitCheckout | branch, createNew, file                | Yes        |
| GitReset    | target, mode, file                     | Yes        |

`GitCheckout` with a file, and `GitReset` with `hard`, discard uncommitted work.
