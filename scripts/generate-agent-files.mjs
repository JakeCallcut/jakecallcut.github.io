// Writes the machine-readable copies of the site into dist/ after `vite build`:
//   /index.md, /llms.txt, /llms-full.txt, /posts/<slug>.md   markdown versions of the pages
//   /profile.json                                            the profile content as JSON
//   /.well-known/agent-skills/index.json (+ SKILL.md)        Agent Skills discovery index
//   /.well-known/ai-catalog.json                             ARD catalog of the above
// Everything is generated from src/data/content.json and src/content/writing/, so it
// never drifts from what the site shows.
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const SITE_URL = 'https://jakecallcut.dev';
const HOST = new URL(SITE_URL).hostname;
const CV_PATH = '/Jake_Callcut.pdf';
const PLACEHOLDER_LINKS = new Set(['https://demo.url', '']);

const content = JSON.parse(readFileSync(join(ROOT, 'src/data/content.json'), 'utf8'));
const { hero, social, about, experience, hackathons, education, projects, contact } = content;

function write(path, data) {
  const file = join(DIST, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, data);
  return data;
}

const sha256 = data => `sha256:${createHash('sha256').update(data).digest('hex')}`;
const json = value => `${JSON.stringify(value, null, 2)}\n`;

// ---- Writing ----------------------------------------------------------------

const writingDir = join(ROOT, 'src/content/writing');
const posts = readdirSync(writingDir)
  .filter(file => file.endsWith('.md'))
  .map(file => {
    const raw = readFileSync(join(writingDir, file), 'utf8');
    const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    const meta = {};
    for (const line of (match?.[1] ?? '').split('\n')) {
      const [key, ...rest] = line.split(':');
      if (key && rest.length) meta[key.trim()] = rest.join(':').trim().replace(/^["']|["']$/g, '');
    }
    const slug = file.replace(/\.md$/, '');
    return {
      slug,
      title: meta.title ?? slug,
      date: meta.date ?? '',
      description: meta.description ?? '',
      body: (match?.[2] ?? raw).trim(),
      page: `${SITE_URL}/writing/${slug}`,
      markdown: `${SITE_URL}/posts/${slug}.md`,
    };
  })
  .sort((a, b) => new Date(b.date) - new Date(a.date));

function postMarkdown(post) {
  return [
    `# ${post.title}`,
    '',
    `By ${hero.name} · ${post.date}`,
    '',
    `> ${post.description}`,
    '',
    `Original: ${post.page}`,
    '',
    post.body,
    '',
  ].join('\n');
}

for (const post of posts) write(`posts/${post.slug}.md`, postMarkdown(post));

// ---- Home page as markdown ----------------------------------------------------

const bullets = items => items.map(item => `- ${item}`).join('\n');
const realLink = url => url && !PLACEHOLDER_LINKS.has(url);

function homeMarkdown() {
  const out = [
    `# ${hero.name}: ${hero.title}`,
    '',
    `> ${hero.tagline}. Based in ${hero.location}.`,
    '',
    hero.now,
    '',
    `Website: ${SITE_URL} · CV (PDF): ${SITE_URL}${CV_PATH}`,
    '',
    '## About',
    '',
    about.bio,
    '',
    `**Skills:** ${about.skills.join(', ')}`,
    '',
    `**Toolbox:** ${about.toolbox.join(', ')}`,
    '',
    '## Experience',
    '',
  ];
  for (const job of experience) {
    out.push(`### ${job.role}, ${job.company}`, '', `${job.period} · ${job.location}`, '');
    if (job.bullets.length) out.push(bullets(job.bullets), '');
  }
  out.push('## Projects', '');
  for (const project of projects) {
    out.push(`### ${project.name}`, '', project.description, '', `Tech: ${project.tech.join(', ')}`);
    const links = [];
    if (realLink(project.links?.source)) links.push(`[Source](${project.links.source})`);
    if (realLink(project.links?.demo)) links.push(`[Demo](${project.links.demo})`);
    if (links.length) out.push('', links.join(' · '));
    out.push('');
  }
  out.push('## Hackathons', '');
  for (const hack of hackathons) {
    out.push(`### ${hack.name}`, '', `${hack.date} · ${hack.status}`, '', hack.description, '');
  }
  out.push('## Education', '');
  for (const school of education) {
    out.push(`### ${school.University}`, '', `${school.Programme} · ${school.grade} · ${school.period} · ${school.location}`, '');
  }
  out.push('## Writing', '');
  for (const post of posts) out.push(`- [${post.title}](${post.markdown}) (${post.date}): ${post.description}`);
  out.push(
    '',
    '## Contact',
    '',
    contact.note,
    '',
    `- Email: ${contact.email}`,
    `- GitHub: ${social.github}`,
    `- LinkedIn: ${social.linkedin}`,
    `- Kaggle: ${social.kaggle}`,
    '',
  );
  return out.join('\n');
}

const home = write('index.md', homeMarkdown());
write('profile.json', json({ ...content, writing: posts.map(({ body: _body, ...post }) => post) }));

// llms.txt (https://llmstxt.org): a short index, and llms-full.txt with everything inline.
const llms = write(
  'llms.txt',
  [
    `# ${hero.name}`,
    '',
    `> Personal site of ${hero.name}, ${hero.tagline.charAt(0).toLowerCase()}${hero.tagline.slice(1)}. Based in ${hero.location}.`,
    '',
    '## Profile',
    '',
    `- [Profile (markdown)](${SITE_URL}/index.md): about, experience, projects, hackathons, education and contact`,
    `- [Profile (JSON)](${SITE_URL}/profile.json): the same content as structured data`,
    `- [CV (PDF)](${SITE_URL}${CV_PATH})`,
    '',
    '## Writing',
    '',
    ...posts.map(post => `- [${post.title}](${post.markdown}): ${post.description}`),
    '',
    '## Optional',
    '',
    `- [Everything in one file](${SITE_URL}/llms-full.txt)`,
    '',
  ].join('\n'),
);
write('llms-full.txt', [home, ...posts.map(postMarkdown)].join('\n---\n\n'));

// ---- Agent Skills discovery index ---------------------------------------------

const SKILL_NAME = 'jake-callcut-profile';
const skill = write(
  `.well-known/agent-skills/${SKILL_NAME}/SKILL.md`,
  [
    '---',
    `name: ${SKILL_NAME}`,
    `description: Look up ${hero.name}'s experience, projects, writing and contact details from ${HOST}. Use when asked about ${hero.name}'s background, work or how to get in touch.`,
    '---',
    '',
    `# ${hero.name}: profile and writing`,
    '',
    `${SITE_URL} is a single-page portfolio rendered in the browser. Rather than scraping the page, fetch these static files:`,
    '',
    `| Need | Fetch |`,
    `| --- | --- |`,
    `| Overview of what is available | ${SITE_URL}/llms.txt |`,
    `| Full profile as markdown | ${SITE_URL}/index.md |`,
    `| Profile as JSON (keys: hero, social, about, experience, hackathons, education, projects, contact, writing) | ${SITE_URL}/profile.json |`,
    `| A writing post as markdown | ${SITE_URL}/posts/<slug>.md (slugs are listed in profile.json under writing) |`,
    `| Everything in one file | ${SITE_URL}/llms-full.txt |`,
    `| CV | ${SITE_URL}${CV_PATH} |`,
    '',
    'In a browser that supports WebMCP, the page also registers tools (get_profile, list_writing, get_writing_post, open_page) that return the same content.',
    '',
    `To get in touch, email ${contact.email}. Present experience and dates exactly as published; do not infer roles or results that are not listed.`,
    '',
  ].join('\n'),
);

const skillsIndex = write(
  '.well-known/agent-skills/index.json',
  json({
    $schema: 'https://schemas.agentskills.io/discovery/0.2.0/schema.json',
    skills: [
      {
        name: SKILL_NAME,
        type: 'skill-md',
        description: `Look up ${hero.name}'s experience, projects, writing and contact details from ${HOST}.`,
        url: `/.well-known/agent-skills/${SKILL_NAME}/SKILL.md`,
        digest: sha256(skill),
      },
    ],
  }),
);

// ---- ARD catalog (https://agenticresourcediscovery.org) ---------------------

const urn = (namespace, name) => `urn:air:${HOST}:${namespace}:${name}`;
write(
  '.well-known/ai-catalog.json',
  json({
    specVersion: '1.0',
    host: {
      displayName: `${hero.name}, ${hero.title}`,
      identifier: `did:web:${HOST}`,
      url: SITE_URL,
    },
    entries: [
      {
        identifier: urn('profile', 'markdown'),
        displayName: `${hero.name}: profile`,
        description: `${hero.name}'s experience, projects, hackathons, education and contact details as markdown.`,
        type: 'text/markdown',
        url: `${SITE_URL}/index.md`,
        digest: sha256(home),
        representativeQueries: [
          `What is ${hero.name}'s work experience?`,
          `What projects has ${hero.name} built?`,
          `How do I contact ${hero.name}?`,
        ],
      },
      {
        identifier: urn('profile', 'json'),
        displayName: `${hero.name}: profile data`,
        description: 'The same profile as structured JSON, including the list of writing posts.',
        type: 'application/json',
        url: `${SITE_URL}/profile.json`,
        representativeQueries: [
          `List ${hero.name}'s skills and tools`,
          `Where has ${hero.name} worked and when?`,
          `What did ${hero.name} study?`,
        ],
      },
      {
        identifier: urn('docs', 'llms-txt'),
        displayName: 'llms.txt',
        description: 'Index of the machine-readable resources on this site.',
        type: 'text/markdown',
        url: `${SITE_URL}/llms.txt`,
        digest: sha256(llms),
        representativeQueries: [`What can I read about ${hero.name} on ${HOST}?`, `${hero.name} site overview`],
      },
      {
        identifier: urn('skills', 'index'),
        displayName: 'Agent Skills index',
        description: `Agent skill describing how to look up ${hero.name}'s profile and writing.`,
        type: 'application/json',
        url: `${SITE_URL}/.well-known/agent-skills/index.json`,
        digest: sha256(skillsIndex),
        representativeQueries: [`Agent skills for ${HOST}`, `How should an agent read ${hero.name}'s site?`],
      },
      {
        identifier: urn('document', 'cv'),
        displayName: `${hero.name}: CV`,
        type: 'application/pdf',
        url: `${SITE_URL}${CV_PATH}`,
        representativeQueries: [`${hero.name} CV`, `${hero.name} resume`],
      },
      ...posts.map(post => ({
        identifier: urn('writing', post.slug),
        displayName: post.title,
        description: post.description,
        type: 'text/markdown',
        url: post.markdown,
        representativeQueries: [post.title, `${hero.name} on ${post.description.toLowerCase()}`],
      })),
    ],
  }),
);

console.log(`agent files: index.md, llms.txt, llms-full.txt, profile.json, ${posts.length} posts, skills index, ai-catalog`);
