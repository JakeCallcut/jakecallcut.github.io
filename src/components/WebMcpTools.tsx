import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import content from '../data/content.json';
import { SECTIONS } from '../lib/sections';
import { getWritingPost, getWritingPosts } from '../lib/writing';

// WebMCP (https://webmachinelearning.github.io/webmcp/): lets an AI agent in the browser
// call these tools instead of scraping the page. Does nothing where the API is missing.

interface ModelContextTool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations?: { readOnlyHint?: boolean };
  execute: (input: Record<string, unknown>) => Promise<unknown> | unknown;
}

interface ModelContext {
  registerTool: (tool: ModelContextTool, options?: { signal?: AbortSignal }) => Promise<unknown> | unknown;
}

function getModelContext(): ModelContext | undefined {
  const fromDocument = (document as Document & { modelContext?: ModelContext }).modelContext;
  const fromNavigator = (navigator as Navigator & { modelContext?: ModelContext }).modelContext;
  return fromDocument ?? fromNavigator;
}

const text = (value: unknown) => ({
  content: [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value, null, 2) }],
});

const PROFILE_PARTS = ['all', 'about', 'experience', 'projects', 'hackathons', 'education', 'contact'] as const;

export default function WebMcpTools() {
  const navigate = useNavigate();

  useEffect(() => {
    const modelContext = getModelContext();
    if (!modelContext) return;

    const controller = new AbortController();
    const posts = getWritingPosts();

    const tools: ModelContextTool[] = [
      {
        name: 'get_profile',
        description:
          "Get Jake Callcut's profile: about (bio and skills), experience, projects, hackathons, education or contact details. Returns JSON.",
        inputSchema: {
          type: 'object',
          properties: {
            part: { type: 'string', enum: PROFILE_PARTS, description: 'Which part of the profile to return. Defaults to all.' },
          },
        },
        annotations: { readOnlyHint: true },
        execute: ({ part = 'all' }) => {
          const { hero, social, about, experience, projects, hackathons, education, contact } = content;
          const parts = { about: { ...hero, ...about }, experience, projects, hackathons, education, contact: { ...contact, ...social } };
          return text(part === 'all' ? parts : parts[part as keyof typeof parts] ?? parts);
        },
      },
      {
        name: 'list_writing',
        description: "List Jake Callcut's writing posts with slug, title, date and description.",
        inputSchema: { type: 'object', properties: {} },
        annotations: { readOnlyHint: true },
        execute: () =>
          text(posts.map(({ slug, title, date, description, readingMinutes }) => ({ slug, title, date, description, readingMinutes }))),
      },
      {
        name: 'get_writing_post',
        description: 'Get the full text of one writing post as markdown.',
        inputSchema: {
          type: 'object',
          properties: { slug: { type: 'string', enum: posts.map(post => post.slug), description: 'The post slug, from list_writing.' } },
          required: ['slug'],
        },
        annotations: { readOnlyHint: true },
        execute: ({ slug }) => {
          const post = getWritingPost(String(slug));
          if (!post) return text(`No post with slug "${slug}". Call list_writing for the available slugs.`);
          return text(`# ${post.title}\n\n${post.date}\n\n${post.markdown}`);
        },
      },
      {
        name: 'open_page',
        description: 'Show a part of the site to the user: a home page section, the writing index, or one writing post.',
        inputSchema: {
          type: 'object',
          properties: {
            section: { type: 'string', enum: SECTIONS.map(section => section.id), description: 'A section of the home page.' },
            post: { type: 'string', enum: posts.map(post => post.slug), description: 'A writing post slug. Takes precedence over section.' },
            writingIndex: { type: 'boolean', description: 'Open the list of all writing posts.' },
          },
        },
        execute: ({ section, post, writingIndex }) => {
          if (post) {
            navigate(`/writing/${post}`);
            return text(`Opened /writing/${post}`);
          }
          if (writingIndex) {
            navigate('/writing');
            return text('Opened /writing');
          }
          const target = SECTIONS.find(item => item.id === section);
          navigate(target ? { pathname: '/', hash: `#${target.id}` } : '/');
          return text(`Opened /${target ? `#${target.id}` : ''}`);
        },
      },
    ];

    for (const tool of tools) {
      // registerTool returns a promise in current builds; a failure must not break the page.
      Promise.resolve()
        .then(() => modelContext.registerTool(tool, { signal: controller.signal }))
        .catch(() => undefined);
    }

    return () => controller.abort();
  }, [navigate]);

  return null;
}
