import type { APIRoute } from 'astro';
import { getCollection, getEntry } from 'astro:content';
import { getAdrs } from '../lib/adr';
import { getLab, topicRoutes } from '../lib/lab-topics';
import { routes } from '../i18n/ui';

/**
 * /llms.txt: a plain Markdown summary of the site for AI assistants and agents
 * (https://llmstxt.org). Built from the same content files as the pages, so it
 * cannot drift from the CV. Google Search does not use it; agents and some AI
 * search tools do, and the AI agent log (ADR-0007) shows whether anyone reads it.
 */
export const GET: APIRoute = async ({ site }) => {
  if (!site) throw new Error('astro.config must set `site` to build /llms.txt.');
  const url = (path: string): string => new URL(path, site).href;

  const profile = (await getEntry('profile', 'main'))?.data;
  if (!profile) throw new Error('src/content/profile.yaml must define the "main" entry.');
  const byOrder = <T extends { data: { order: number } }>(a: T, b: T) =>
    a.data.order - b.data.order;
  const projects = (await getCollection('projects')).toSorted(byOrder);
  const experience = (await getCollection('experience')).toSorted(byOrder);
  const decisions = await getAdrs('en');
  const { topics } = await getLab();

  const lines = [
    `# ${profile.name}`,
    '',
    `> ${profile.aboutShort.en}`,
    '',
    `${profile.headline.en}. ${profile.location.en}. Languages: ${profile.languages
      .map((language) => `${language.name.en}, ${language.level.en}`)
      .join('; ')}. Contact: ${profile.email}.`,
    '',
    'The site is a bilingual CV and a public Privacy & Analytics Lab: a working, testable example of privacy-first measurement, with every decision recorded and its code public.',
    '',
    '## CV',
    '',
    `- [CV in English](${url(routes.home.en)}): experience, projects, education, certificates and recommendations`,
    `- [CV po polsku](${url(routes.home.pl)}): the same CV in Polish`,
    `- [CV as PDF](${url('/cv/Nela_Wieder_CV_EN.pdf')}): two A4 pages`,
    `- [LinkedIn](${profile.linkedin})`,
    '',
    '## Skills',
    '',
    ...profile.competencies.map((competency) => `- ${competency.area.en}: ${competency.items.en}`),
    '',
    '## Experience',
    '',
    ...experience.map(({ data }) => {
      const role = data.roles[0];
      return `- ${role ? `${role.title.en}, ` : ''}${data.company}: ${data.summary.en}`;
    }),
    '',
    '## Selected projects',
    '',
    ...projects.map(({ data }) => `- ${data.title.en}: ${data.printSummary.en}`),
    '',
    '## Privacy & Analytics Lab',
    '',
    `- [Lab](${url(routes.lab.en)}): how this site measures with consent, and why`,
    ...topics.flatMap((topic) => {
      const address = url(routes[topicRoutes[topic.id]].en);
      return [
        `- [${topic.name.en}](${address}): ${topic.description.en}`,
        ...decisions
          .filter((adr) => adr.data.topic === topic.id)
          .map(
            ({ data }) =>
              `- [ADR-${data.id}: ${data.title}](${address}#adr-${data.id}): ${data.summary}`,
          ),
      ];
    }),
    '',
    '## Optional',
    '',
    `- [Privacy policy](${url(routes.privacy.en)})`,
    '- [Source code](https://github.com/NelaWieder/datawithnela)',
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
