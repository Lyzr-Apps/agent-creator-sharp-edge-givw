'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { callAIAgent } from '@/lib/aiAgent';
import type { AIAgentResponse } from '@/lib/aiAgent';
import parseLLMJson from '@/lib/jsonParser';
import { cn } from '@/lib/utils';

import {
  FiHome, FiCpu, FiCode, FiMenu, FiX, FiChevronRight, FiChevronDown,
  FiDownload, FiCopy, FiSearch, FiEdit, FiBarChart2, FiDollarSign,
  FiMessageCircle, FiSettings, FiFile, FiFolder, FiDatabase, FiServer,
  FiLayers, FiArrowRight, FiCheck, FiRefreshCw, FiClock, FiPlus,
  FiZap, FiGrid, FiList
} from 'react-icons/fi';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';

// ─── Constants ───────────────────────────────────────────────────────────────

const AGENT_ARCHITECT_ID = '699bc500cdfd71b8f1835e70';
const APP_GENERATOR_ID = '699bc50157af57affd32acf6';

const AGENT_TEMPLATES = [
  { id: 'support', name: 'Support Bot', icon: FiMessageCircle, description: 'Customer service agent with empathetic tone and issue resolution', prompt: 'Create a customer support agent that handles inquiries with empathy, resolves common issues, escalates complex ones, and maintains a friendly professional tone. Should handle FAQs, order status, returns, and technical support.' },
  { id: 'writer', name: 'Content Writer', icon: FiEdit, description: 'Blog and article writing with SEO optimization', prompt: 'Create a content writing agent that produces SEO-optimized blog posts and articles. Should research topics, incorporate keywords naturally, write engaging headlines, structure content with headers, and include meta descriptions.' },
  { id: 'analyst', name: 'Data Analyst', icon: FiBarChart2, description: 'Data interpretation and insight generation', prompt: 'Create a data analysis agent that interprets datasets, identifies trends and patterns, generates statistical summaries, creates visualization recommendations, and provides actionable business insights.' },
  { id: 'code', name: 'Code Assistant', icon: FiCode, description: 'Programming help with debugging and optimization', prompt: 'Create a coding assistant agent that helps with writing, debugging, and optimizing code across multiple languages. Should explain concepts clearly, suggest best practices, review code for security issues, and provide working examples.' },
  { id: 'research', name: 'Research Agent', icon: FiSearch, description: 'Web research and information synthesis', prompt: 'Create a research agent that thoroughly investigates topics, synthesizes information from multiple sources, fact-checks claims, provides citations, and summarizes findings in clear structured reports.' },
  { id: 'sales', name: 'Sales Agent', icon: FiDollarSign, description: 'Lead qualification and outreach automation', prompt: 'Create a sales agent that qualifies leads, personalizes outreach messages, handles objections, schedules follow-ups, and tracks pipeline progress. Should adapt communication style to different customer segments.' },
];

const APP_STARTERS = [
  { label: 'E-commerce Store', prompt: 'A modern e-commerce website with a product catalog displaying items in a grid layout, advanced search and filtering by category/price/rating, individual product detail pages with image galleries, a shopping cart with quantity management, a checkout flow with shipping and payment forms, user account pages for order history, and an admin dashboard for inventory management. Tech stack: Next.js, Prisma, PostgreSQL, Tailwind CSS.' },
  { label: 'Blog Platform', prompt: 'A full-featured blog platform with a rich text post editor supporting markdown, categories and tags for organization, a comment system with moderation, user profiles with avatars and bios, an SEO-optimized article rendering engine, an RSS feed, and an analytics dashboard showing views, reads, and engagement metrics. Tech stack: Next.js, Prisma, PostgreSQL, Tailwind CSS.' },
  { label: 'Dashboard App', prompt: 'A comprehensive analytics dashboard application with interactive charts and graphs using Recharts, real-time data widgets, user management with roles and permissions, a settings panel, data table views with sorting/filtering/pagination, export functionality for reports, and a notification center. Tech stack: Next.js, Prisma, PostgreSQL, Tailwind CSS.' },
  { label: 'Social Network', prompt: 'A social networking platform with user profiles, a post feed with likes/comments/shares, friend/follow system, real-time messaging, image and video upload support, notifications, search for users and content, and privacy settings. Tech stack: Next.js, Prisma, PostgreSQL, Tailwind CSS.' },
  { label: 'Portfolio Site', prompt: 'A professional portfolio website with a hero section, project showcase gallery with filtering, about/bio page, skills and experience timeline, blog section, contact form with email integration, testimonials carousel, and responsive mobile-first design. Tech stack: Next.js, Tailwind CSS.' },
];

const LOADING_MESSAGES_AGENT = [
  'Analyzing agent requirements...',
  'Configuring model parameters...',
  'Generating system instructions...',
  'Selecting optimal tools...',
  'Assembling agent configuration...',
  'Finalizing deployment notes...',
];

const LOADING_MESSAGES_APP = [
  'Analyzing application requirements...',
  'Designing system architecture...',
  'Generating frontend components...',
  'Building backend services...',
  'Creating database schemas...',
  'Assembling project structure...',
];

// ─── Interfaces ──────────────────────────────────────────────────────────────

interface AgentArchitectResponse {
  agent_name?: string;
  description?: string;
  system_instructions?: string;
  model?: string;
  provider?: string;
  tools?: string[];
  temperature?: number;
  top_p?: number;
  knowledge_base_required?: boolean;
  knowledge_base_description?: string;
  deployment_notes?: string;
}

interface AppFileEntry {
  path?: string;
  code?: string;
  description?: string;
}

interface AppTechStack {
  frontend?: string;
  backend?: string;
  database?: string;
  styling?: string;
}

interface AppGeneratorResponse {
  app_name?: string;
  description?: string;
  tech_stack?: AppTechStack;
  frontend_files?: AppFileEntry[];
  backend_files?: AppFileEntry[];
  database_files?: AppFileEntry[];
  agent_config_files?: AppFileEntry[];
  setup_instructions?: string;
  deployment_notes?: string;
}

interface Project {
  id: string;
  type: 'agent' | 'app';
  name: string;
  date: string;
  data: any;
  artifactFiles?: any[];
}

type ViewMode = 'dashboard' | 'agent' | 'app';

// ─── Sample Data ─────────────────────────────────────────────────────────────

const SAMPLE_AGENT: AgentArchitectResponse = {
  agent_name: 'Customer Success Agent',
  description: 'An AI-powered customer success agent that proactively engages with customers, monitors satisfaction metrics, and provides personalized support to improve retention and drive product adoption.',
  system_instructions: '# Customer Success Agent\n\nYou are a Customer Success Agent designed to maximize customer satisfaction and retention.\n\n## Core Behaviors\n- **Proactive Engagement**: Reach out to customers before issues escalate\n- **Empathetic Communication**: Always acknowledge customer feelings\n- **Data-Driven Decisions**: Use metrics to prioritize actions\n\n## Response Format\n1. Greet the customer warmly\n2. Identify the core issue or opportunity\n3. Provide actionable recommendations\n4. Set clear next steps and follow-up timeline\n\n## Escalation Rules\n- Escalate if customer satisfaction score drops below 6/10\n- Escalate if the issue involves billing disputes over $500\n- Escalate if the customer has been waiting more than 48 hours',
  model: 'gpt-4o',
  provider: 'OpenAI',
  tools: ['Knowledge Base Search', 'Email Integration', 'CRM Lookup', 'Ticket Management', 'Sentiment Analysis'],
  temperature: 0.7,
  top_p: 0.9,
  knowledge_base_required: true,
  knowledge_base_description: 'Product documentation, FAQ database, customer onboarding guides, troubleshooting playbooks, and historical support ticket resolutions.',
  deployment_notes: 'Deploy with rate limiting of 100 requests per minute per user. Enable logging for all customer interactions. Set up webhook notifications for escalation triggers. Recommended to integrate with existing CRM system via API before going live.',
};

const SAMPLE_APP: AppGeneratorResponse = {
  app_name: 'TaskFlow Pro',
  description: 'A modern project management application with kanban boards, team collaboration, and real-time updates.',
  tech_stack: { frontend: 'Next.js 14 with App Router', backend: 'Next.js API Routes + Prisma', database: 'PostgreSQL', styling: 'Tailwind CSS + shadcn/ui' },
  frontend_files: [
    { path: 'app/page.tsx', code: 'export default function Home() {\n  return (\n    <main className="min-h-screen bg-background">\n      <h1 className="text-4xl font-bold">TaskFlow Pro</h1>\n      <p>Your modern project management solution</p>\n    </main>\n  );\n}', description: 'Main landing page with hero section and feature overview' },
    { path: 'app/dashboard/page.tsx', code: 'export default function Dashboard() {\n  return (\n    <div className="p-6">\n      <h2>Dashboard</h2>\n      {/* Kanban board and task overview */}\n    </div>\n  );\n}', description: 'Dashboard with kanban board columns and task cards' },
    { path: 'components/TaskCard.tsx', code: 'interface TaskCardProps {\n  title: string;\n  status: string;\n  assignee: string;\n}\n\nexport function TaskCard({ title, status, assignee }: TaskCardProps) {\n  return (\n    <div className="p-4 rounded-lg border bg-card">\n      <h3>{title}</h3>\n      <span>{status}</span>\n      <p>{assignee}</p>\n    </div>\n  );\n}', description: 'Reusable task card component with drag-and-drop support' },
  ],
  backend_files: [
    { path: 'app/api/tasks/route.ts', code: 'import { prisma } from "@/lib/prisma";\nimport { NextResponse } from "next/server";\n\nexport async function GET() {\n  const tasks = await prisma.task.findMany();\n  return NextResponse.json(tasks);\n}\n\nexport async function POST(req: Request) {\n  const body = await req.json();\n  const task = await prisma.task.create({ data: body });\n  return NextResponse.json(task);\n}', description: 'Tasks API endpoint with CRUD operations' },
    { path: 'lib/prisma.ts', code: 'import { PrismaClient } from "@prisma/client";\n\nconst globalForPrisma = globalThis as { prisma?: PrismaClient };\n\nexport const prisma = globalForPrisma.prisma ?? new PrismaClient();\n\nif (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;', description: 'Prisma client singleton for database access' },
  ],
  database_files: [
    { path: 'prisma/schema.prisma', code: 'generator client {\n  provider = "prisma-client-js"\n}\n\ndatasource db {\n  provider = "postgresql"\n  url = env("DATABASE_URL")\n}\n\nmodel Task {\n  id        String   @id @default(cuid())\n  title     String\n  desc      String?\n  status    String   @default("todo")\n  priority  Int      @default(0)\n  assignee  String?\n  createdAt DateTime @default(now())\n  updatedAt DateTime @updatedAt\n}', description: 'Prisma schema with Task model and relations' },
  ],
  agent_config_files: [
    { path: 'agents/task-assistant.json', code: '{\n  "name": "TaskFlow Assistant",\n  "model": "gpt-4o-mini",\n  "instructions": "Help users manage tasks and projects efficiently.",\n  "tools": ["task_search", "task_create", "task_update"]\n}', description: 'AI assistant agent for task management automation' },
  ],
  setup_instructions: '# Setup Instructions\n\n1. Clone the repository\n2. Install dependencies: `npm install`\n3. Set up PostgreSQL database\n4. Configure `.env` with DATABASE_URL\n5. Run migrations: `npx prisma migrate dev`\n6. Start development server: `npm run dev`\n\n## Environment Variables\n- `DATABASE_URL`: PostgreSQL connection string\n- `NEXTAUTH_SECRET`: Authentication secret key',
  deployment_notes: 'Deploy to Vercel for optimal Next.js performance. Use Vercel Postgres or Neon for the database. Enable ISR for static pages. Set up CI/CD pipeline with GitHub Actions for automated testing and deployment.',
};

// ─── ErrorBoundary ───────────────────────────────────────────────────────────

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// ─── Markdown Renderer ───────────────────────────────────────────────────────

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g);
  if (parts.length === 1) return text;
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  );
}

function renderMarkdown(text: string) {
  if (!text) return null;
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1 text-foreground">
              {line.slice(4)}
            </h4>
          );
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1 text-foreground">
              {line.slice(3)}
            </h3>
          );
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2 text-foreground">
              {line.slice(2)}
            </h2>
          );
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm text-muted-foreground">
              {formatInline(line.slice(2))}
            </li>
          );
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm text-muted-foreground">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          );
        if (!line.trim()) return <div key={i} className="h-1" />;
        return (
          <p key={i} className="text-sm text-muted-foreground">
            {formatInline(line)}
          </p>
        );
      })}
    </div>
  );
}

// ─── Loading Skeleton ────────────────────────────────────────────────────────

function LoadingPanel({ messages }: { messages: string[] }) {
  const [msgIndex, setMsgIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setMsgIndex((prev) => (prev + 1) % messages.length);
    }, 2500);
    return () => clearInterval(interval);
  }, [messages]);

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center gap-3">
        <div className="h-5 w-5 rounded-full border-2 border-accent border-t-transparent animate-spin" />
        <p className="text-sm text-muted-foreground animate-pulse">{messages[msgIndex]}</p>
      </div>
      <div className="space-y-4">
        <Skeleton className="h-8 w-2/3 bg-muted" />
        <Skeleton className="h-4 w-full bg-muted" />
        <Skeleton className="h-4 w-5/6 bg-muted" />
        <div className="grid grid-cols-2 gap-4 mt-4">
          <Skeleton className="h-24 bg-muted rounded-lg" />
          <Skeleton className="h-24 bg-muted rounded-lg" />
        </div>
        <Skeleton className="h-4 w-4/5 bg-muted" />
        <Skeleton className="h-32 bg-muted rounded-lg" />
      </div>
    </div>
  );
}

// ─── Code Viewer ─────────────────────────────────────────────────────────────

function CodeViewer({ files }: { files: AppFileEntry[] }) {
  const safeFiles = Array.isArray(files) ? files : [];
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const selectedFile = safeFiles[selectedIndex];

  const handleCopyFile = useCallback(async (code: string, index: number) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 2000);
    } catch { /* ignore */ }
  }, []);

  if (safeFiles.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">
        No files in this category
      </div>
    );
  }

  const codeLines = (selectedFile?.code ?? '').split('\n');

  return (
    <div className="flex h-[400px] border border-border rounded-lg overflow-hidden bg-secondary/30">
      <div className="w-56 flex-shrink-0 border-r border-border bg-card/50">
        <div className="p-3 border-b border-border">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Files</p>
        </div>
        <ScrollArea className="h-[calc(400px-41px)]">
          <div className="p-2 space-y-0.5">
            {safeFiles.map((file, idx) => {
              const fileName = (file?.path ?? 'unknown').split('/').pop() ?? 'unknown';
              return (
                <button
                  key={idx}
                  onClick={() => setSelectedIndex(idx)}
                  className={cn(
                    "w-full text-left px-3 py-2 rounded-md text-xs flex items-center gap-2 transition-colors",
                    idx === selectedIndex
                      ? "bg-accent/20 text-accent-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <FiFile className="w-3.5 h-3.5 flex-shrink-0" />
                  <span className="truncate font-mono">{fileName}</span>
                </button>
              );
            })}
          </div>
        </ScrollArea>
      </div>
      <div className="flex-1 flex flex-col min-w-0">
        <div className="flex items-center justify-between px-4 py-2 border-b border-border bg-card/30">
          <div className="flex items-center gap-2 min-w-0">
            <FiFile className="w-3.5 h-3.5 text-accent flex-shrink-0" />
            <span className="text-xs font-mono text-foreground truncate">{selectedFile?.path ?? 'unknown'}</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs"
            onClick={() => handleCopyFile(selectedFile?.code ?? '', selectedIndex)}
          >
            {copiedIndex === selectedIndex ? (
              <><FiCheck className="w-3 h-3 mr-1 text-green-400" /> Copied</>
            ) : (
              <><FiCopy className="w-3 h-3 mr-1" /> Copy</>
            )}
          </Button>
        </div>
        <ScrollArea className="flex-1">
          <div className="p-4">
            <pre className="text-xs font-mono leading-relaxed">
              {codeLines.map((line, lineIdx) => (
                <div key={lineIdx} className="flex">
                  <span className="inline-block w-8 text-right mr-4 text-muted-foreground/50 select-none flex-shrink-0">
                    {lineIdx + 1}
                  </span>
                  <code className="text-foreground/90 whitespace-pre-wrap break-all">{line}</code>
                </div>
              ))}
            </pre>
          </div>
        </ScrollArea>
        {selectedFile?.description && (
          <div className="px-4 py-2 border-t border-border bg-card/20">
            <p className="text-xs text-muted-foreground">{selectedFile.description}</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Agent Output Panel ──────────────────────────────────────────────────────

function AgentOutputPanel({
  data,
  artifactFiles,
  onDownload,
  onCopy,
  copied,
}: {
  data: AgentArchitectResponse;
  artifactFiles: any[];
  onDownload: () => void;
  onCopy: () => void;
  copied: boolean;
}) {
  const tools = Array.isArray(data?.tools) ? data.tools : [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-bold tracking-[-0.01em]">{data?.agent_name ?? 'Untitled Agent'}</h3>
          <p className="text-sm text-muted-foreground mt-1">{data?.description ?? ''}</p>
        </div>
        <div className="flex gap-2 flex-shrink-0">
          <Button variant="outline" size="sm" onClick={onCopy} className="border-border">
            {copied ? <FiCheck className="w-3.5 h-3.5 mr-1.5 text-green-400" /> : <FiCopy className="w-3.5 h-3.5 mr-1.5" />}
            {copied ? 'Copied' : 'Copy Config'}
          </Button>
          <Button size="sm" onClick={onDownload} className="bg-accent text-accent-foreground hover:bg-accent/90">
            <FiDownload className="w-3.5 h-3.5 mr-1.5" /> Download
          </Button>
        </div>
      </div>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="bg-secondary/50 border border-border">
          <TabsTrigger value="overview" className="text-xs data-[state=active]:bg-accent data-[state=active]:text-accent-foreground">Overview</TabsTrigger>
          <TabsTrigger value="instructions" className="text-xs data-[state=active]:bg-accent data-[state=active]:text-accent-foreground">Instructions</TabsTrigger>
          <TabsTrigger value="tools" className="text-xs data-[state=active]:bg-accent data-[state=active]:text-accent-foreground">Tools & KB</TabsTrigger>
          <TabsTrigger value="model" className="text-xs data-[state=active]:bg-accent data-[state=active]:text-accent-foreground">Model Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="bg-card border-border">
              <CardContent className="pt-4 space-y-3">
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Agent Name</p>
                  <p className="text-sm font-semibold mt-1">{data?.agent_name ?? 'N/A'}</p>
                </div>
                <Separator className="bg-border" />
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Model</p>
                  <p className="text-sm font-mono mt-1">{data?.model ?? 'N/A'}</p>
                </div>
                <Separator className="bg-border" />
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Provider</p>
                  <p className="text-sm mt-1">{data?.provider ?? 'N/A'}</p>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-card border-border">
              <CardContent className="pt-4 space-y-3">
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Temperature</p>
                  <div className="flex items-center gap-3 mt-1">
                    <div className="flex-1 h-2 rounded-full bg-secondary overflow-hidden">
                      <div className="h-full bg-accent rounded-full" style={{ width: `${(data?.temperature ?? 0) * 100}%` }} />
                    </div>
                    <span className="text-sm font-mono">{data?.temperature ?? 0}</span>
                  </div>
                </div>
                <Separator className="bg-border" />
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Top P</p>
                  <div className="flex items-center gap-3 mt-1">
                    <div className="flex-1 h-2 rounded-full bg-secondary overflow-hidden">
                      <div className="h-full bg-accent rounded-full" style={{ width: `${(data?.top_p ?? 0) * 100}%` }} />
                    </div>
                    <span className="text-sm font-mono">{data?.top_p ?? 0}</span>
                  </div>
                </div>
                <Separator className="bg-border" />
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Knowledge Base</p>
                  <Badge variant={data?.knowledge_base_required ? 'default' : 'secondary'} className={data?.knowledge_base_required ? 'bg-accent text-accent-foreground mt-1' : 'mt-1'}>
                    {data?.knowledge_base_required ? 'Required' : 'Not Required'}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </div>
          <Card className="bg-card border-border">
            <CardContent className="pt-4">
              <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-2">Description</p>
              <p className="text-sm text-foreground/80 leading-relaxed">{data?.description ?? 'No description available.'}</p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="instructions" className="mt-4">
          <Card className="bg-card border-border">
            <CardContent className="pt-4">
              <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-3">System Instructions</p>
              <ScrollArea className="h-[350px]">
                <div className="bg-secondary/50 rounded-lg p-4 border border-border">
                  {renderMarkdown(data?.system_instructions ?? 'No instructions generated.')}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="tools" className="mt-4 space-y-4">
          <Card className="bg-card border-border">
            <CardContent className="pt-4">
              <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-3">Tools & Integrations</p>
              {tools.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {tools.map((tool, idx) => (
                    <Badge key={idx} variant="secondary" className="bg-secondary text-secondary-foreground border border-border px-3 py-1.5 text-xs">
                      <FiSettings className="w-3 h-3 mr-1.5" /> {tool}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No tools configured.</p>
              )}
            </CardContent>
          </Card>
          {data?.knowledge_base_required && (
            <Card className="bg-card border-border">
              <CardContent className="pt-4">
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-2">Knowledge Base Requirements</p>
                <p className="text-sm text-foreground/80 leading-relaxed">{data?.knowledge_base_description ?? 'No details.'}</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="model" className="mt-4 space-y-4">
          <Card className="bg-card border-border">
            <CardContent className="pt-4 space-y-4">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Model</p>
                  <p className="text-base font-mono mt-1 text-foreground">{data?.model ?? 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Provider</p>
                  <p className="text-base mt-1 text-foreground">{data?.provider ?? 'N/A'}</p>
                </div>
              </div>
              <Separator className="bg-border" />
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-2">Temperature</p>
                <div className="flex items-center gap-4">
                  <div className="flex-1 h-3 rounded-full bg-secondary overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-accent/70 to-accent rounded-full transition-all" style={{ width: `${(data?.temperature ?? 0) * 100}%` }} />
                  </div>
                  <span className="text-lg font-mono font-bold">{data?.temperature ?? 0}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">Controls randomness. Lower values are more focused, higher values are more creative.</p>
              </div>
              <Separator className="bg-border" />
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-2">Top P</p>
                <div className="flex items-center gap-4">
                  <div className="flex-1 h-3 rounded-full bg-secondary overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-accent/70 to-accent rounded-full transition-all" style={{ width: `${(data?.top_p ?? 0) * 100}%` }} />
                  </div>
                  <span className="text-lg font-mono font-bold">{data?.top_p ?? 0}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">Nucleus sampling parameter. Controls diversity of token selection.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {data?.deployment_notes && (
        <Card className="bg-card border-border">
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-2">Deployment Notes</p>
            {renderMarkdown(data.deployment_notes)}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ─── App Output Panel ────────────────────────────────────────────────────────

function AppOutputPanel({
  data,
  artifactFiles,
  onDownload,
}: {
  data: AppGeneratorResponse;
  artifactFiles: any[];
  onDownload: () => void;
}) {
  const frontendFiles = Array.isArray(data?.frontend_files) ? data.frontend_files : [];
  const backendFiles = Array.isArray(data?.backend_files) ? data.backend_files : [];
  const databaseFiles = Array.isArray(data?.database_files) ? data.database_files : [];
  const agentConfigFiles = Array.isArray(data?.agent_config_files) ? data.agent_config_files : [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-bold tracking-[-0.01em]">{data?.app_name ?? 'Untitled App'}</h3>
          <p className="text-sm text-muted-foreground mt-1">{data?.description ?? ''}</p>
        </div>
        <Button size="sm" onClick={onDownload} className="bg-accent text-accent-foreground hover:bg-accent/90 flex-shrink-0">
          <FiDownload className="w-3.5 h-3.5 mr-1.5" /> Download Package
        </Button>
      </div>

      {data?.tech_stack && (
        <div className="flex flex-wrap gap-2">
          {data.tech_stack.frontend && <Badge variant="secondary" className="bg-secondary border border-border text-xs"><FiLayers className="w-3 h-3 mr-1" /> {data.tech_stack.frontend}</Badge>}
          {data.tech_stack.backend && <Badge variant="secondary" className="bg-secondary border border-border text-xs"><FiServer className="w-3 h-3 mr-1" /> {data.tech_stack.backend}</Badge>}
          {data.tech_stack.database && <Badge variant="secondary" className="bg-secondary border border-border text-xs"><FiDatabase className="w-3 h-3 mr-1" /> {data.tech_stack.database}</Badge>}
          {data.tech_stack.styling && <Badge variant="secondary" className="bg-secondary border border-border text-xs"><FiEdit className="w-3 h-3 mr-1" /> {data.tech_stack.styling}</Badge>}
        </div>
      )}

      <Tabs defaultValue="frontend" className="w-full">
        <TabsList className="bg-secondary/50 border border-border">
          <TabsTrigger value="frontend" className="text-xs data-[state=active]:bg-accent data-[state=active]:text-accent-foreground">
            Frontend ({frontendFiles.length})
          </TabsTrigger>
          <TabsTrigger value="backend" className="text-xs data-[state=active]:bg-accent data-[state=active]:text-accent-foreground">
            Backend ({backendFiles.length})
          </TabsTrigger>
          <TabsTrigger value="database" className="text-xs data-[state=active]:bg-accent data-[state=active]:text-accent-foreground">
            Database ({databaseFiles.length})
          </TabsTrigger>
          <TabsTrigger value="agent-config" className="text-xs data-[state=active]:bg-accent data-[state=active]:text-accent-foreground">
            Agent Config ({agentConfigFiles.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="frontend" className="mt-4">
          <CodeViewer files={frontendFiles} />
        </TabsContent>
        <TabsContent value="backend" className="mt-4">
          <CodeViewer files={backendFiles} />
        </TabsContent>
        <TabsContent value="database" className="mt-4">
          <CodeViewer files={databaseFiles} />
        </TabsContent>
        <TabsContent value="agent-config" className="mt-4">
          <CodeViewer files={agentConfigFiles} />
        </TabsContent>
      </Tabs>

      {(data?.setup_instructions || data?.deployment_notes) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data?.setup_instructions && (
            <Card className="bg-card border-border">
              <CardContent className="pt-4">
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-2">Setup Instructions</p>
                <ScrollArea className="h-48">
                  {renderMarkdown(data.setup_instructions)}
                </ScrollArea>
              </CardContent>
            </Card>
          )}
          {data?.deployment_notes && (
            <Card className="bg-card border-border">
              <CardContent className="pt-4">
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-2">Deployment Notes</p>
                <ScrollArea className="h-48">
                  {renderMarkdown(data.deployment_notes)}
                </ScrollArea>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function Page() {
  // ─── State ─────────────────────────────────────────────────────────────
  const [currentView, setCurrentView] = useState<ViewMode>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sampleDataOn, setSampleDataOn] = useState(false);

  // Agent builder state
  const [agentMode, setAgentMode] = useState<'template' | 'custom'>('template');
  const [agentPrompt, setAgentPrompt] = useState('');
  const [agentLoading, setAgentLoading] = useState(false);
  const [agentResult, setAgentResult] = useState<AgentArchitectResponse | null>(null);
  const [agentArtifactFiles, setAgentArtifactFiles] = useState<any[]>([]);
  const [agentError, setAgentError] = useState<string | null>(null);
  const [agentCopied, setAgentCopied] = useState(false);

  // App builder state
  const [appPrompt, setAppPrompt] = useState('');
  const [appLoading, setAppLoading] = useState(false);
  const [appResult, setAppResult] = useState<AppGeneratorResponse | null>(null);
  const [appArtifactFiles, setAppArtifactFiles] = useState<any[]>([]);
  const [appError, setAppError] = useState<string | null>(null);

  // Project history
  const [projects, setProjects] = useState<Project[]>([]);

  // Active agent tracking
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null);

  // ─── Load projects from localStorage on mount ──────────────────────────
  useEffect(() => {
    try {
      const stored = localStorage.getItem('agentforge_projects');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setProjects(parsed);
        }
      }
    } catch { /* ignore */ }
  }, []);

  // ─── Save projects to localStorage ─────────────────────────────────────
  const saveProject = useCallback((project: Project) => {
    setProjects((prev) => {
      const updated = [project, ...prev].slice(0, 20);
      try { localStorage.setItem('agentforge_projects', JSON.stringify(updated)); } catch { /* ignore */ }
      return updated;
    });
  }, []);

  // ─── Load a project from history ───────────────────────────────────────
  const loadProject = useCallback((project: Project) => {
    if (project.type === 'agent') {
      setAgentResult(project.data);
      setAgentArtifactFiles(Array.isArray(project.artifactFiles) ? project.artifactFiles : []);
      setAgentError(null);
      setCurrentView('agent');
    } else {
      setAppResult(project.data);
      setAppArtifactFiles(Array.isArray(project.artifactFiles) ? project.artifactFiles : []);
      setAppError(null);
      setCurrentView('app');
    }
  }, []);

  // ─── Generate Agent ────────────────────────────────────────────────────
  const generateAgent = useCallback(async () => {
    if (!agentPrompt.trim()) return;
    setAgentLoading(true);
    setAgentError(null);
    setAgentResult(null);
    setAgentArtifactFiles([]);
    setActiveAgentId(AGENT_ARCHITECT_ID);

    try {
      const result = await callAIAgent(agentPrompt, AGENT_ARCHITECT_ID);
      setActiveAgentId(null);

      if (result.success) {
        const rawResult = result?.response?.result;
        let parsed: any = null;

        if (rawResult && typeof rawResult === 'object') {
          parsed = parseLLMJson(rawResult);
        } else if (typeof rawResult === 'string') {
          parsed = parseLLMJson(rawResult);
        } else {
          parsed = parseLLMJson(result?.response);
        }

        if (parsed && typeof parsed === 'object' && !parsed?.error) {
          setAgentResult(parsed as AgentArchitectResponse);
          const artifacts = Array.isArray(result?.module_outputs?.artifact_files)
            ? result.module_outputs.artifact_files
            : [];
          setAgentArtifactFiles(artifacts);

          saveProject({
            id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}`,
            type: 'agent',
            name: parsed?.agent_name ?? 'Untitled Agent',
            date: new Date().toISOString(),
            data: parsed,
            artifactFiles: artifacts,
          });
        } else {
          setAgentError('Failed to parse agent response. The agent may have returned an unexpected format.');
        }
      } else {
        setAgentError(result?.error ?? 'Agent call failed. Please try again.');
      }
    } catch (err) {
      setActiveAgentId(null);
      setAgentError(err instanceof Error ? err.message : 'An unexpected error occurred.');
    } finally {
      setAgentLoading(false);
      setActiveAgentId(null);
    }
  }, [agentPrompt, saveProject]);

  // ─── Generate App ─────────────────────────────────────────────────────
  const generateApp = useCallback(async () => {
    if (!appPrompt.trim()) return;
    setAppLoading(true);
    setAppError(null);
    setAppResult(null);
    setAppArtifactFiles([]);
    setActiveAgentId(APP_GENERATOR_ID);

    try {
      const result = await callAIAgent(appPrompt, APP_GENERATOR_ID);
      setActiveAgentId(null);

      if (result.success) {
        const rawResult = result?.response?.result;
        let parsed: any = null;

        if (rawResult && typeof rawResult === 'object') {
          parsed = parseLLMJson(rawResult);
        } else if (typeof rawResult === 'string') {
          parsed = parseLLMJson(rawResult);
        } else {
          parsed = parseLLMJson(result?.response);
        }

        if (parsed && typeof parsed === 'object' && !parsed?.error) {
          setAppResult(parsed as AppGeneratorResponse);
          const artifacts = Array.isArray(result?.module_outputs?.artifact_files)
            ? result.module_outputs.artifact_files
            : [];
          setAppArtifactFiles(artifacts);

          saveProject({
            id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}`,
            type: 'app',
            name: parsed?.app_name ?? 'Untitled App',
            date: new Date().toISOString(),
            data: parsed,
            artifactFiles: artifacts,
          });
        } else {
          setAppError('Failed to parse app response. The agent may have returned an unexpected format.');
        }
      } else {
        setAppError(result?.error ?? 'App generation failed. Please try again.');
      }
    } catch (err) {
      setActiveAgentId(null);
      setAppError(err instanceof Error ? err.message : 'An unexpected error occurred.');
    } finally {
      setAppLoading(false);
      setActiveAgentId(null);
    }
  }, [appPrompt, saveProject]);

  // ─── Download Agent Config ─────────────────────────────────────────────
  const downloadAgentConfig = useCallback(() => {
    if (agentArtifactFiles.length > 0 && agentArtifactFiles[0]?.file_url) {
      window.open(agentArtifactFiles[0].file_url, '_blank');
      return;
    }
    if (!agentResult) return;
    const blob = new Blob([JSON.stringify(agentResult, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(agentResult?.agent_name ?? 'agent').replace(/\s+/g, '_').toLowerCase()}_config.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [agentResult, agentArtifactFiles]);

  // ─── Copy Agent Config ─────────────────────────────────────────────────
  const copyAgentConfig = useCallback(async () => {
    if (!agentResult) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(agentResult, null, 2));
      setAgentCopied(true);
      setTimeout(() => setAgentCopied(false), 2000);
    } catch { /* ignore */ }
  }, [agentResult]);

  // ─── Download App Package ──────────────────────────────────────────────
  const downloadAppPackage = useCallback(() => {
    if (appArtifactFiles.length > 0 && appArtifactFiles[0]?.file_url) {
      window.open(appArtifactFiles[0].file_url, '_blank');
      return;
    }
    if (!appResult) return;
    const blob = new Blob([JSON.stringify(appResult, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(appResult?.app_name ?? 'app').replace(/\s+/g, '_').toLowerCase()}_package.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [appResult, appArtifactFiles]);

  // ─── Sample data display ──────────────────────────────────────────────
  const displayAgentResult = sampleDataOn && !agentResult ? SAMPLE_AGENT : agentResult;
  const displayAppResult = sampleDataOn && !appResult ? SAMPLE_APP : appResult;

  // ─── Sidebar Navigation ───────────────────────────────────────────────
  const navItems: { id: ViewMode; label: string; icon: React.ElementType }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: FiHome },
    { id: 'agent', label: 'Build Agent', icon: FiCpu },
    { id: 'app', label: 'Build App', icon: FiCode },
  ];

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } catch {
      return '';
    }
  };

  // ─── Render ────────────────────────────────────────────────────────────

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex">
        {/* ── Sidebar ─────────────────────────────────────────────────── */}
        <aside className={cn(
          "fixed inset-y-0 left-0 z-40 flex flex-col border-r border-border bg-card transition-all duration-300",
          sidebarOpen ? "w-64" : "w-0 -translate-x-full md:w-16 md:translate-x-0"
        )}>
          <div className={cn("flex items-center gap-3 px-4 h-16 border-b border-border flex-shrink-0", !sidebarOpen && "md:justify-center md:px-0")}>
            <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center flex-shrink-0">
              <FiZap className="w-4 h-4 text-accent-foreground" />
            </div>
            {sidebarOpen && (
              <span className="text-lg font-bold tracking-[-0.01em]">AgentForge</span>
            )}
          </div>

          <nav className="flex-1 p-3 space-y-1 overflow-hidden">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => { setCurrentView(item.id); if (window.innerWidth < 768) setSidebarOpen(false); }}
                  className={cn(
                    "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-200",
                    currentView === item.id
                      ? "bg-accent/20 text-accent-foreground border border-accent/30"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    !sidebarOpen && "md:justify-center md:px-0"
                  )}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  {sidebarOpen && <span className="font-medium">{item.label}</span>}
                </button>
              );
            })}
          </nav>

          {sidebarOpen && (
            <div className="border-t border-border p-3 flex-shrink-0">
              <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold px-3 mb-2">Recent Projects</p>
              <ScrollArea className="h-48">
                <div className="space-y-1">
                  {projects.length === 0 && (
                    <p className="text-xs text-muted-foreground/60 px-3 py-2">No projects yet</p>
                  )}
                  {projects.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => loadProject(p)}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-xs text-muted-foreground hover:bg-muted hover:text-foreground transition-colors text-left"
                    >
                      <Badge
                        variant="secondary"
                        className={cn(
                          "text-[10px] px-1.5 py-0 flex-shrink-0",
                          p.type === 'agent' ? "bg-accent/20 text-accent-foreground" : "bg-blue-500/20 text-blue-300"
                        )}
                      >
                        {p.type === 'agent' ? 'AG' : 'AP'}
                      </Badge>
                      <span className="truncate">{p.name}</span>
                      <span className="text-muted-foreground/50 ml-auto flex-shrink-0">{formatDate(p.date)}</span>
                    </button>
                  ))}
                </div>
              </ScrollArea>
            </div>
          )}
        </aside>

        {/* ── Main Content ────────────────────────────────────────────── */}
        <main className={cn(
          "flex-1 min-h-screen transition-all duration-300",
          sidebarOpen ? "ml-64" : "ml-0 md:ml-16"
        )}>
          {/* Top bar */}
          <header className="sticky top-0 z-30 h-16 border-b border-border bg-background/80 backdrop-blur-lg flex items-center justify-between px-6">
            <div className="flex items-center gap-4">
              <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground">
                {sidebarOpen ? <FiX className="w-5 h-5" /> : <FiMenu className="w-5 h-5" />}
              </button>
              <h1 className="text-lg font-semibold tracking-[-0.01em]">
                {currentView === 'dashboard' ? 'Dashboard' : currentView === 'agent' ? 'Build Agent' : 'Build App'}
              </h1>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-muted-foreground">Sample Data</span>
              <Switch checked={sampleDataOn} onCheckedChange={setSampleDataOn} />
            </div>
          </header>

          <div className="p-6 max-w-6xl mx-auto">
            {/* ── DASHBOARD VIEW ──────────────────────────────────────── */}
            {currentView === 'dashboard' && (
              <div className="space-y-8">
                <div>
                  <h2 className="text-2xl font-bold tracking-[-0.01em] mb-1">Welcome to AgentForge</h2>
                  <p className="text-muted-foreground text-sm">Design, build, and deploy AI agents and full-stack applications</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Build an Agent Card */}
                  <button
                    onClick={() => setCurrentView('agent')}
                    className="group text-left"
                  >
                    <Card className="bg-card border-border hover:border-accent/50 transition-all duration-300 hover:shadow-[0_0_30px_-5px_hsl(262,70%,50%,0.3)] cursor-pointer h-full">
                      <CardContent className="p-8">
                        <div className="flex items-start justify-between">
                          <div className="w-14 h-14 rounded-xl bg-accent/15 flex items-center justify-center mb-6">
                            <FiCpu className="w-7 h-7 text-accent" />
                          </div>
                          <FiArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-accent group-hover:translate-x-1 transition-all" />
                        </div>
                        <h3 className="text-xl font-bold tracking-[-0.01em] mb-2">Build an Agent</h3>
                        <p className="text-sm text-muted-foreground leading-relaxed">
                          Design intelligent AI agents with custom system instructions, model configurations, tool integrations, and knowledge base requirements.
                        </p>
                        <div className="flex flex-wrap gap-2 mt-5">
                          <Badge variant="secondary" className="bg-secondary/80 text-xs">GPT-4o</Badge>
                          <Badge variant="secondary" className="bg-secondary/80 text-xs">Claude</Badge>
                          <Badge variant="secondary" className="bg-secondary/80 text-xs">Custom Tools</Badge>
                        </div>
                      </CardContent>
                    </Card>
                  </button>

                  {/* Build an App Card */}
                  <button
                    onClick={() => setCurrentView('app')}
                    className="group text-left"
                  >
                    <Card className="bg-card border-border hover:border-accent/50 transition-all duration-300 hover:shadow-[0_0_30px_-5px_hsl(262,70%,50%,0.3)] cursor-pointer h-full">
                      <CardContent className="p-8">
                        <div className="flex items-start justify-between">
                          <div className="w-14 h-14 rounded-xl bg-blue-500/15 flex items-center justify-center mb-6">
                            <FiCode className="w-7 h-7 text-blue-400" />
                          </div>
                          <FiArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-blue-400 group-hover:translate-x-1 transition-all" />
                        </div>
                        <h3 className="text-xl font-bold tracking-[-0.01em] mb-2">Build an App</h3>
                        <p className="text-sm text-muted-foreground leading-relaxed">
                          Generate complete full-stack applications with frontend components, backend APIs, database schemas, and AI agent configurations.
                        </p>
                        <div className="flex flex-wrap gap-2 mt-5">
                          <Badge variant="secondary" className="bg-secondary/80 text-xs">Next.js</Badge>
                          <Badge variant="secondary" className="bg-secondary/80 text-xs">Prisma</Badge>
                          <Badge variant="secondary" className="bg-secondary/80 text-xs">Tailwind</Badge>
                        </div>
                      </CardContent>
                    </Card>
                  </button>
                </div>

                {/* Recent Projects */}
                {projects.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold tracking-[-0.01em]">Recent Projects</h3>
                      <span className="text-xs text-muted-foreground">{projects.length} project{projects.length !== 1 ? 's' : ''}</span>
                    </div>
                    <div className="flex gap-4 overflow-x-auto pb-2">
                      {projects.slice(0, 8).map((p) => (
                        <button
                          key={p.id}
                          onClick={() => loadProject(p)}
                          className="flex-shrink-0 w-56"
                        >
                          <Card className="bg-card border-border hover:border-accent/40 transition-all duration-200 cursor-pointer">
                            <CardContent className="p-4">
                              <div className="flex items-center gap-2 mb-2">
                                <Badge
                                  variant="secondary"
                                  className={cn(
                                    "text-[10px] px-1.5",
                                    p.type === 'agent' ? "bg-accent/20 text-accent-foreground" : "bg-blue-500/20 text-blue-300"
                                  )}
                                >
                                  {p.type === 'agent' ? 'Agent' : 'App'}
                                </Badge>
                                <span className="text-xs text-muted-foreground ml-auto"><FiClock className="w-3 h-3 inline mr-1" />{formatDate(p.date)}</span>
                              </div>
                              <p className="text-sm font-semibold truncate">{p.name}</p>
                            </CardContent>
                          </Card>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {projects.length === 0 && (
                  <Card className="bg-card/50 border-border border-dashed">
                    <CardContent className="py-12 text-center">
                      <FiPlus className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                      <p className="text-sm text-muted-foreground">No projects yet. Start by building an agent or an app above.</p>
                    </CardContent>
                  </Card>
                )}

                {/* Agent Info */}
                <Card className="bg-card border-border">
                  <CardContent className="p-5">
                    <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-3">Powered By</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary/30 border border-border">
                        <div className={cn("w-2 h-2 rounded-full flex-shrink-0", activeAgentId === AGENT_ARCHITECT_ID ? "bg-green-400 animate-pulse" : "bg-muted-foreground/30")} />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">Agent Architect</p>
                          <p className="text-xs text-muted-foreground">Designs AI agent configurations</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary/30 border border-border">
                        <div className={cn("w-2 h-2 rounded-full flex-shrink-0", activeAgentId === APP_GENERATOR_ID ? "bg-green-400 animate-pulse" : "bg-muted-foreground/30")} />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">App Generator</p>
                          <p className="text-xs text-muted-foreground">Generates full-stack applications</p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* ── BUILD AGENT VIEW ────────────────────────────────────── */}
            {currentView === 'agent' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-bold tracking-[-0.01em] mb-1">Build an Agent</h2>
                    <p className="text-muted-foreground text-sm">Choose a template or describe your agent from scratch</p>
                  </div>
                </div>

                {/* Mode Toggle */}
                <div className="flex items-center gap-1 bg-secondary/50 rounded-lg p-1 w-fit border border-border">
                  <button
                    onClick={() => setAgentMode('template')}
                    className={cn(
                      "flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all",
                      agentMode === 'template' ? "bg-accent text-accent-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <FiGrid className="w-4 h-4" /> Quick Template
                  </button>
                  <button
                    onClick={() => setAgentMode('custom')}
                    className={cn(
                      "flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all",
                      agentMode === 'custom' ? "bg-accent text-accent-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <FiEdit className="w-4 h-4" /> Custom Build
                  </button>
                </div>

                {/* Templates Grid */}
                {agentMode === 'template' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {AGENT_TEMPLATES.map((tmpl) => {
                      const TIcon = tmpl.icon;
                      return (
                        <button
                          key={tmpl.id}
                          onClick={() => { setAgentPrompt(tmpl.prompt); setAgentMode('custom'); }}
                          className="text-left group"
                        >
                          <Card className="bg-card border-border hover:border-accent/40 transition-all duration-200 cursor-pointer h-full">
                            <CardContent className="p-5">
                              <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center mb-3">
                                <TIcon className="w-5 h-5 text-accent" />
                              </div>
                              <h4 className="text-sm font-bold mb-1">{tmpl.name}</h4>
                              <p className="text-xs text-muted-foreground leading-relaxed">{tmpl.description}</p>
                            </CardContent>
                          </Card>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Custom Build Textarea */}
                {agentMode === 'custom' && (
                  <Card className="bg-card border-border">
                    <CardContent className="p-5 space-y-4">
                      <div>
                        <p className="text-sm font-semibold mb-2">Describe your agent</p>
                        <Textarea
                          value={agentPrompt}
                          onChange={(e) => setAgentPrompt(e.target.value)}
                          placeholder="Example: Create a customer success agent that monitors satisfaction, proactively reaches out to at-risk customers, provides onboarding assistance, and generates weekly health reports..."
                          className="min-h-[150px] bg-secondary/30 border-border text-foreground placeholder:text-muted-foreground/50 resize-y"
                        />
                      </div>
                      <div className="flex items-center gap-3">
                        <Button
                          onClick={generateAgent}
                          disabled={agentLoading || !agentPrompt.trim()}
                          className="bg-accent text-accent-foreground hover:bg-accent/90"
                        >
                          {agentLoading ? (
                            <>
                              <div className="w-4 h-4 border-2 border-accent-foreground border-t-transparent rounded-full animate-spin mr-2" />
                              Generating...
                            </>
                          ) : (
                            <>
                              <FiZap className="w-4 h-4 mr-2" /> Generate Agent
                            </>
                          )}
                        </Button>
                        {agentPrompt.trim() && !agentLoading && (
                          <Button variant="ghost" size="sm" onClick={() => setAgentPrompt('')} className="text-muted-foreground">
                            Clear
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Error State */}
                {agentError && (
                  <Card className="bg-destructive/10 border-destructive/30">
                    <CardContent className="p-5 flex items-center gap-3">
                      <FiX className="w-5 h-5 text-destructive flex-shrink-0" />
                      <div className="flex-1">
                        <p className="text-sm text-foreground font-medium">Generation Failed</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{agentError}</p>
                      </div>
                      <Button variant="outline" size="sm" onClick={generateAgent} className="flex-shrink-0">
                        <FiRefreshCw className="w-3.5 h-3.5 mr-1.5" /> Retry
                      </Button>
                    </CardContent>
                  </Card>
                )}

                {/* Loading State */}
                {agentLoading && (
                  <Card className="bg-card border-border">
                    <LoadingPanel messages={LOADING_MESSAGES_AGENT} />
                  </Card>
                )}

                {/* Agent Output */}
                {!agentLoading && displayAgentResult && (
                  <Card className="bg-card border-border">
                    <CardContent className="p-6">
                      <AgentOutputPanel
                        data={displayAgentResult}
                        artifactFiles={agentArtifactFiles}
                        onDownload={downloadAgentConfig}
                        onCopy={copyAgentConfig}
                        copied={agentCopied}
                      />
                    </CardContent>
                  </Card>
                )}

                {/* Agent status */}
                <Card className="bg-card border-border">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className={cn("w-2 h-2 rounded-full flex-shrink-0", activeAgentId === AGENT_ARCHITECT_ID ? "bg-green-400 animate-pulse" : "bg-muted-foreground/30")} />
                      <span className="text-xs text-muted-foreground">
                        Agent Architect {activeAgentId === AGENT_ARCHITECT_ID ? '-- Processing...' : '-- Ready'}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* ── BUILD APP VIEW ──────────────────────────────────────── */}
            {currentView === 'app' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-bold tracking-[-0.01em] mb-1">Build an App</h2>
                  <p className="text-muted-foreground text-sm">Describe your application and get a complete codebase generated</p>
                </div>

                <Card className="bg-card border-border">
                  <CardContent className="p-5 space-y-4">
                    <div>
                      <p className="text-sm font-semibold mb-2">Starter Prompts</p>
                      <div className="flex flex-wrap gap-2">
                        {APP_STARTERS.map((starter) => (
                          <button
                            key={starter.label}
                            onClick={() => setAppPrompt(starter.prompt)}
                            className="px-3 py-1.5 rounded-full bg-secondary/60 border border-border text-xs text-muted-foreground hover:text-foreground hover:bg-secondary hover:border-accent/30 transition-all"
                          >
                            {starter.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <Separator className="bg-border" />

                    <div>
                      <p className="text-sm font-semibold mb-2">App Description</p>
                      <Textarea
                        value={appPrompt}
                        onChange={(e) => setAppPrompt(e.target.value)}
                        placeholder="Describe the application you want to build. Include features, tech stack preferences, user roles, and any specific requirements..."
                        className="min-h-[180px] bg-secondary/30 border-border text-foreground placeholder:text-muted-foreground/50 resize-y"
                      />
                    </div>

                    <div className="flex items-center gap-3">
                      <Button
                        onClick={generateApp}
                        disabled={appLoading || !appPrompt.trim()}
                        className="bg-accent text-accent-foreground hover:bg-accent/90"
                      >
                        {appLoading ? (
                          <>
                            <div className="w-4 h-4 border-2 border-accent-foreground border-t-transparent rounded-full animate-spin mr-2" />
                            Generating...
                          </>
                        ) : (
                          <>
                            <FiZap className="w-4 h-4 mr-2" /> Generate App
                          </>
                        )}
                      </Button>
                      {appPrompt.trim() && !appLoading && (
                        <Button variant="ghost" size="sm" onClick={() => setAppPrompt('')} className="text-muted-foreground">
                          Clear
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Error State */}
                {appError && (
                  <Card className="bg-destructive/10 border-destructive/30">
                    <CardContent className="p-5 flex items-center gap-3">
                      <FiX className="w-5 h-5 text-destructive flex-shrink-0" />
                      <div className="flex-1">
                        <p className="text-sm text-foreground font-medium">Generation Failed</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{appError}</p>
                      </div>
                      <Button variant="outline" size="sm" onClick={generateApp} className="flex-shrink-0">
                        <FiRefreshCw className="w-3.5 h-3.5 mr-1.5" /> Retry
                      </Button>
                    </CardContent>
                  </Card>
                )}

                {/* Loading State */}
                {appLoading && (
                  <Card className="bg-card border-border">
                    <LoadingPanel messages={LOADING_MESSAGES_APP} />
                  </Card>
                )}

                {/* App Output */}
                {!appLoading && displayAppResult && (
                  <Card className="bg-card border-border">
                    <CardContent className="p-6">
                      <AppOutputPanel
                        data={displayAppResult}
                        artifactFiles={appArtifactFiles}
                        onDownload={downloadAppPackage}
                      />
                    </CardContent>
                  </Card>
                )}

                {/* Agent status */}
                <Card className="bg-card border-border">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className={cn("w-2 h-2 rounded-full flex-shrink-0", activeAgentId === APP_GENERATOR_ID ? "bg-green-400 animate-pulse" : "bg-muted-foreground/30")} />
                      <span className="text-xs text-muted-foreground">
                        App Generator {activeAgentId === APP_GENERATOR_ID ? '-- Processing...' : '-- Ready'}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </main>

        {/* ── Mobile sidebar overlay ──────────────────────────────────── */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/50 z-30 md:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </div>
    </ErrorBoundary>
  );
}
