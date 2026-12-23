---
title: 'A/B test plan: how much traffic a result needs to mean something'
summary: 'Before a test starts, you need to know which decision it serves and whether there is enough traffic to answer it. Here is how that works, using figures from 32,487 real tests.'
---

# A/B test plan: how much traffic a result needs to mean something

This is an exercise on public data. **The test has not been run**, and the proposed change is hypothetical. AI (Claude) found the data, did the calculations and drafted the text. The figures come from the [Upworthy Research Archive](https://doi.org/10.1038/s41597-021-00934-7) (CC BY 4.0), a record of the headline and image tests the publisher ran between January 2013 and April 2015.

## The question and the decision

**The situation.** A publisher shows a recommended article below each story: a picture and a headline. Of the people assigned to see it, 1.52% click (8,182,674 clicks from 538,272,878 test assignments).

**The idea.** Show the reading time next to the headline, for example "4 min".

**The hypothesis.** Some people do not click because they cannot tell how long the article will take. If they see it up front, more of them will open it, and those who do will be no more likely to give up halfway.

**The decision the test serves.** Should reading time appear on every recommended article? If no result would change that decision, the test is not worth running.

## What to measure

- **Primary metric: the share of people who open the recommended article.** One metric, chosen before the start. With ten independent metrics, the risk of at least one false win grows from 5% to 40%.
- **Guardrail metric: the share of openers who finish reading.** A click is not yet value for the reader. If clicks rise while completed reads clearly fall, the change is only better at catching attention. This is a warning sign, not proof: showing the reading time may attract different readers than before.
- **What is missing.** The archive has no data on completed reads. They would have to be measured on the current version for a week or two before the test, to establish a baseline.

## How many people and how long

The smaller the difference you want to notice, the more people you need. So the business question comes first: **what size of improvement would we not want to miss?** The assumption here is 5%, a rise from 1.52% to 1.60%.

| Smallest improvement to detect | People per group | People in total | Share of traffic over 14 days |
| :----------------------------- | :--------------- | :-------------- | :---------------------------- |
| 2.3%                           | 1,944,126        | 3,888,252       | 42.7%                         |
| **5% (chosen)**                | 416,778          | 833,556         | 9.1%                          |
| 10%                            | 106,692          | 213,384         | 2.3%                          |
| 20%                            | 27,919           | 55,838          | 0.6%                          |

- **Why 2.3%?** That is how much one negative word in a headline changed the click rate, according to [a study of the same data](https://doi.org/10.1038/s41562-023-01538-4). It is a reminder that real effects are often small.
- **The risk of being wrong.** The calculation accepts a 5% risk of announcing a difference that is not there, and an 80% chance of detecting the improvement if it really is as large as assumed.
- **Why 14 days when the traffic would allow less?** At an average of 650,874 assignments a day, full traffic would fill the sample in under a day and a half. Such a test would only show how people behaved on those days. Two full weeks on a small share of traffic cover every weekday twice, and if the change does harm, fewer people see it.

## How to run the test

1. **A 50/50 random split, and each person always sees the same version.** Otherwise the same reader lands in both groups and the difference is blurred.
2. **Privacy before the start.** Remembering the version means storing something in the browser, so the plan assumes that only people who gave consent take part. If half of them consent, the share of traffic needed doubles, and the result describes people who consented, not everyone.
3. **A test with no change (A/A).** Both groups first see the same thing. If the tool reports a difference, the measurement is at fault.
4. **A check of the split.** With 833,556 people, neither group should exceed 50.18%. A larger imbalance is almost never chance: you do not read the result, you look for the bug.
5. **The result only at the end.** While the test runs, only failures and the traffic split are checked. Stopping at the moment the result happens to look good produces more false wins.

## What we will do with the result

Rules written down before the start keep the conclusion from being bent to fit expectations.

| Result                                                                                   | Decision                                                                                          |
| :--------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------ |
| The traffic split is off                                                                 | Do not read the result. Fix the bug and repeat the test                                           |
| Clearly more opens, and a drop in completed reads of more than 3 points can be ruled out | Ship it                                                                                           |
| Clearly more opens, but such a drop in completed reads cannot be ruled out               | Do not ship. Find out what readers expected and did not find                                      |
| No clear difference                                                                      | Do not ship. The conclusion is "we did not detect an improvement", not "the change does not work" |
| Clearly fewer opens                                                                      | Do not ship, and record that the hypothesis was not confirmed                                     |

"Clearly" means that the whole 95% confidence interval lies on one side of zero. The limit of 3 percentage points is also a decision made in advance, but it has to fit the traffic: about 6,300 people in each group will open the article, which is enough to rule out such a drop if there really is none.

## What the real tests teach

- **Samples too small.** On average, one version in the archive had 3,569 assignments. That is enough to reliably detect only an improvement of about 61%. The archive's authors report that the newsroom did not calculate the sample it needed and ended tests on its own judgement.
- **Too many versions at once.** A test had almost 5 versions on average. When four of them are compared with the fifth, the risk of at least one false win grows from 5% to as much as 19%.
- **Broken randomisation.** In 7,004 tests (22%) the split was probably not random, most likely because of a server cache. The authors described this in a [2024 correction](https://doi.org/10.1038/s41597-024-03600-w), three years after publishing the data. That is why checking the split is mandatory in this plan.

## Limits of this plan

- **The baseline is an average.** 1.52% is the mean of the whole archive, including the tests with doubtful randomisation. A real plan starts from the publisher's own data from recent weeks.
- **An assignment is not a person.** The archive counts browser sessions, and the same person may have come back. Over 14 days there will be fewer distinct people than sessions, so the share of traffic needed will turn out higher.
- **The data is more than 10 years old** and comes from one publisher. It teaches the method; it does not say how many clicks another site would get today.
- **On this site such a test makes no sense.** Detecting a 5% improvement takes more than 800,000 people. With little traffic, a few conversations with readers will tell you more.

The calculations are in the repository: the [assumptions](https://github.com/NelaWieder/datawithnela/blob/main/src/data/ab-test-plan.ts), the [formulas](https://github.com/NelaWieder/datawithnela/blob/main/src/lib/ab-test.ts) and the [test](https://github.com/NelaWieder/datawithnela/blob/main/tests/ab-test-plan.test.ts) that keeps the figures in the text in line with them.
