---
title: 'AI judged the file correct. I found the error'
summary: 'AI writes the code and the tests here. The places where I did not accept the first answer say the most about how we work.'
---

# AI judged the file correct. I found the error

## The first version and what became of it

| Matter           | First version                       | After my decision                         |
| :--------------- | :---------------------------------- | :---------------------------------------- |
| Import into GTM  | “The file is correct”               | **Stopped before publishing**             |
| Proof of consent | Without what the visitor saw        | **What they saw can be reconstructed**    |
| Deleting emails  | A promise in the policy             | **A working script**                      |
| Site theme       | Remembered for good, without asking | **Remembered only with consent**          |
| Logo             | Two rounds of AI proposals          | **My idea: a chart in the shape of an N** |

AI is an implementer and a sparring partner. The goals, principles and decisions are mine, and every commit written with Claude's help is marked in the repository history.

## The import looked fine and would have switched off my settings

Google Tag Manager decides what the site sends to Google Analytics. AI prepared a file meant to configure all of it in one import, looked at the preview of the changes and judged it correct.

I imported it into a separate workspace first, a copy that does not affect the site. There I noticed that the container settings no longer saw my GA4 destination. I questioned AI’s verdict, and I was right: the file replaced the destination with an older Google tag that those settings do not cover. Among other things, the rule that marks my own traffic would have quietly stopped working.

Nothing reached the site. I removed the full file from the project. Today I import one event at a time and merge it into the existing configuration instead of replacing it.

> **What stayed.** Every import goes into a separate workspace first. What I see there decides whether it is published, not AI’s verdict.

## A proof of consent that proved too little

AI’s first proposal stored the decision, but could not show what exactly someone had seen at that moment. If anyone asked a year later, I could not reconstruct the banner they had answered.

I read the guidance of the European Data Protection Board and the recommendations of the French regulator CNIL, and then added four things:

- **The server's time**, because a browser clock can be changed.
- **The version of the code** the banner was built from.
- **The way of deciding**, meaning which button was used.
- **An archive of banner texts**, public, with every version word for word.

> **What stayed.** I check key legal claims in the legislation and guidance, not in AI’s answer.

## The policy promised something nobody was doing

The privacy policy gained a sentence saying that correspondence is deleted after a set time. But nothing existed that would delete it.

Removing the sentence would have been easiest, but I wanted it to be true. A script that deletes emails can also delete the wrong ones. So I set two conditions: it has to filter by the recipient's address, and it needs a preview mode that only lists what it would delete. I switched deletion on only when the list held the right messages and nothing else.

> **What stayed.** After every change to the filter, the preview runs again before the script deletes anything.
