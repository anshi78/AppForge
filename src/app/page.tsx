"use client";

import { useSession, signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";

export default function HomePage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"leads" | "tasks">("leads");
  const [searchQuery, setSearchQuery] = useState("");
  const [stageFilter, setStageFilter] = useState("all");
  const [activeFaq, setActiveFaq] = useState<number | null>(null);



  // Mock data for live interactive preview
  const leads = [
    { name: "Acme Corp", contact: "John Doe", value: 12000, stage: "Negotiation", email: "john@acme.com" },
    { name: "Stark Industries", contact: "Pepper Potts", value: 45000, stage: "Proposal", email: "pepper@stark.com" },
    { name: "Wayne Enterprises", contact: "Bruce Wayne", value: 95000, stage: "Won", email: "bruce@wayne.com" },
    { name: "Oscorp Technologies", contact: "Norman Osborn", value: 8000, stage: "Lead", email: "norman@oscorp.com" },
    { name: "Tyrell Corporation", contact: "Eldon Tyrell", value: 30000, stage: "Negotiation", email: "eldon@tyrell.com" },
  ];

  const tasks = [
    { title: "Review contract terms", assignee: "sarah@forge.com", priority: "High", status: "In Progress" },
    { title: "Prepare product demo", assignee: "alex@forge.com", priority: "Medium", status: "To Do" },
    { title: "Onboard new customer", assignee: "david@forge.com", priority: "High", status: "Done" },
    { title: "Sync with engineering", assignee: "emma@forge.com", priority: "Low", status: "Done" },
  ];

  const filteredLeads = leads.filter((lead) => {
    const matchesSearch = lead.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          lead.contact.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStage = stageFilter === "all" || lead.stage.toLowerCase() === stageFilter.toLowerCase();
    return matchesSearch && matchesStage;
  });

  const faqs = [
    {
      q: "What is a metadata-driven application runtime?",
      a: "Instead of writing boilerplate React code and database tables manually, you define your data schema, pages, layouts, and workflows in a single JSON file. AppForge reads this JSON file in real-time and dynamically renders the entire database structure, secure REST/GraphQL CRUD APIs, and responsive frontend UI on the fly."
    },
    {
      q: "How does AppForge handle database migrations and schema changes?",
      a: "AppForge includes a built-in Schema Manager that evolution-checks your entity fields. If you add or modify a column type in your config JSON, AppForge automatically adapts the database structure without destroying your existing records."
    },
    {
      q: "Can I export my app configuration or self-host it?",
      a: "Yes! Every app you construct exists as a standardized, platform-independent JSON schema. You can export the JSON file at any time to deploy to another runtime instance or self-host the compiler."
    },
    {
      q: "Is there a limit on how many PostgreSQL records my apps can store?",
      a: "No. AppForge connects directly to your own Neon PostgreSQL instances, giving you complete ownership and raw access to your databases without table size limits."
    }
  ];

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#0F172A] font-sans antialiased selection:bg-blue-100 selection:text-blue-900">
      
      {/* 1. Header (Navbar) */}
      <header className="sticky top-0 z-50 w-full border-b border-gray-200/60 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6 sm:px-8">
          <Link href="/" className="flex items-center gap-3 hover:opacity-85 transition-opacity">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 shadow-md shadow-blue-500/10">
              <svg className="h-4.5 w-4.5 text-white" viewBox="0 0 24 24" fill="currentColor">
                <path d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <span className="text-base font-bold tracking-tight text-slate-900">AppForge</span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-xs font-bold uppercase tracking-wider text-slate-500">
            <a href="#features" className="transition-colors hover:text-slate-900">Features</a>
            <a href="#preview" className="transition-colors hover:text-slate-900">Live Demo</a>
            <a href="#benefits" className="transition-colors hover:text-slate-900">Benefits</a>
            <a href="#pricing" className="transition-colors hover:text-slate-900">Pricing</a>
            <a href="#faq" className="transition-colors hover:text-slate-900">FAQ</a>
          </nav>

          <div className="flex items-center gap-4">
            {session ? (
              <Link
                href="/dashboard/projects"
                className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-blue-500/10 transition-all hover:bg-blue-700"
              >
                Go to Dashboard
              </Link>
            ) : (
              <>
                <button
                  onClick={() => signIn("google")}
                  disabled={status === "loading"}
                  className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-sm transition-all hover:bg-slate-50"
                >
                  {status === "loading" ? "Loading..." : "Sign In"}
                </button>
                <button
                  onClick={() => signIn("google")}
                  className="hidden sm:inline-flex items-center justify-center rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-blue-500/10 transition-all hover:bg-blue-700"
                >
                  Get Started
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* 2. Hero Section */}
      <section className="relative overflow-hidden px-6 pt-20 pb-16 sm:px-8 lg:pt-28">
        <div className="absolute inset-0 -z-10 flex justify-center">
          <div className="h-[400px] w-[800px] rounded-full bg-blue-100/30 blur-3xl" />
        </div>
        
        <div className="mx-auto max-w-4xl text-center space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50/50 px-4 py-1.5 text-[10px] font-bold uppercase tracking-wider text-blue-700">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-600 animate-pulse" />
            Zero Boilerplate App Engine
          </div>

          <h1 className="text-[40px] font-bold tracking-tight text-slate-900 sm:text-6xl lg:text-7xl leading-[1.1]">
            Deploy SaaS apps <br />
            from a single <span className="text-blue-600 bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">JSON schema</span>
          </h1>

          <p className="mx-auto max-w-2xl text-base sm:text-lg text-slate-500 leading-relaxed">
            Convert structured JSON config files into live production environments. 
            AppForge dynamically constructs user portals, secure relational databases, 
            GraphQL CRUD APIs, and server-side automation workflows.
          </p>

          <div className="pt-4 flex flex-wrap items-center justify-center gap-4">
            {session ? (
              <Link
                href="/dashboard/projects"
                className="rounded-2xl bg-slate-900 px-8 py-4 text-sm font-bold text-white shadow-lg shadow-slate-900/10 transition-all hover:bg-slate-800 hover:-translate-y-0.5"
              >
                Go to Dashboard
              </Link>
            ) : (
              <button
                onClick={() => signIn("google")}
                className="rounded-2xl bg-slate-900 px-8 py-4 text-sm font-bold text-white shadow-lg shadow-slate-900/10 transition-all hover:bg-slate-800 hover:-translate-y-0.5"
              >
                Start Building Free
              </button>
            )}
            <a
              href="#preview"
              className="rounded-2xl border border-gray-200 bg-white px-8 py-4 text-sm font-bold text-slate-700 shadow-sm transition-all hover:bg-slate-50"
            >
              Interactive Preview
            </a>
          </div>
        </div>
      </section>

      {/* 3. Live Dashboard Preview Section */}
      <section id="preview" className="px-6 py-12 sm:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="rounded-3xl border border-gray-200 bg-white p-4 shadow-xl shadow-gray-200/50 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3 px-4 select-none">
              <div className="flex gap-1.5">
                <span className="h-3 w-3 rounded-full bg-[#FF5F56]" />
                <span className="h-3 w-3 rounded-full bg-[#FFBD2E]" />
                <span className="h-3 w-3 rounded-full bg-[#27C93F]" />
              </div>
              <div className="rounded-lg bg-gray-50 border border-gray-100 px-12 py-1 text-[10px] text-slate-400 font-mono">
                company-crm.appforge.com
              </div>
              <div className="w-12" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-[220px_1fr] bg-[#FAFAFA] min-h-[500px] border border-gray-100 rounded-2xl overflow-hidden">
              <aside className="border-r border-gray-100 bg-white p-4 flex flex-col justify-between">
                <div className="space-y-6">
                  <div className="flex items-center gap-2 px-2">
                    <span className="h-6 w-6 rounded-lg bg-blue-500 flex items-center justify-center text-white text-xs font-bold">C</span>
                    <span className="text-xs font-bold text-slate-800">CompanyCRM</span>
                  </div>
                  
                  <nav className="space-y-1">
                    <button
                      onClick={() => setActiveTab("leads")}
                      className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-bold transition-all ${
                        activeTab === "leads" 
                          ? "bg-blue-50 text-blue-700" 
                          : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                      }`}
                    >
                      💼 Leads Board
                    </button>
                    <button
                      onClick={() => setActiveTab("tasks")}
                      className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-bold transition-all ${
                        activeTab === "tasks" 
                          ? "bg-blue-50 text-blue-700" 
                          : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                      }`}
                    >
                      🎯 Action Items
                    </button>
                  </nav>
                </div>
                
                <div className="border-t border-gray-100 pt-4 flex items-center gap-3 px-2">
                  <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 text-xs font-bold">AR</div>
                  <div>
                    <p className="text-xs font-bold text-slate-800">Anshika R.</p>
                    <p className="text-[10px] text-slate-400">admin@forge.com</p>
                  </div>
                </div>
              </aside>

              <main className="p-6 sm:p-8 space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Pipeline Value</p>
                    <h3 className="text-2xl font-bold text-slate-900 mt-1">$190,000</h3>
                  </div>
                  <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Sync Status</p>
                    <h3 className="text-2xl font-bold text-emerald-600 mt-1">Active</h3>
                  </div>
                  <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Theme Mode</p>
                    <h3 className="text-2xl font-bold text-blue-600 mt-1">Light Mode</h3>
                  </div>
                </div>

                {activeTab === "leads" ? (
                  <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm space-y-4">
                    <div className="flex flex-wrap gap-3 items-center justify-between border-b border-gray-50 pb-4">
                      <h4 className="text-xs font-bold text-slate-800">Sales Opportunities</h4>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          placeholder="Search..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="rounded-lg border border-gray-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700 placeholder:text-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-white"
                        />
                        <select
                          value={stageFilter}
                          onChange={(e) => setStageFilter(e.target.value)}
                          className="rounded-lg border border-gray-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-white"
                        >
                          <option value="all">All Stages</option>
                          <option value="won">Won</option>
                          <option value="proposal">Proposal</option>
                          <option value="negotiation">Negotiation</option>
                        </select>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs text-slate-600">
                        <thead>
                          <tr className="text-[9px] font-bold text-slate-400 uppercase border-b border-gray-50">
                            <th className="py-2 px-2">Account</th>
                            <th className="py-2 px-2">Owner</th>
                            <th className="py-2 px-2">Contract Value</th>
                            <th className="py-2 px-2">Stage</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                          {filteredLeads.map((lead) => (
                            <tr key={lead.name} className="hover:bg-slate-50/50">
                              <td className="py-3 px-2 font-bold text-slate-800">{lead.name}</td>
                              <td className="py-3 px-2">{lead.contact}</td>
                              <td className="py-3 px-2 font-medium">${lead.value.toLocaleString()}</td>
                              <td className="py-3 px-2">
                                <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[9px] font-bold ${
                                  lead.stage === "Won" 
                                    ? "bg-emerald-50 text-emerald-700" 
                                    : "bg-blue-50 text-blue-700"
                                }`}>
                                  {lead.stage}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm space-y-4">
                    <h4 className="text-xs font-bold text-slate-800">Operational Log</h4>
                    <div className="space-y-2">
                      {tasks.map((task) => (
                        <div key={task.title} className="flex items-center justify-between rounded-xl border border-gray-100 bg-slate-50/50 p-3 hover:bg-slate-50">
                          <div className="flex items-center gap-3">
                            <span className="h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
                            <div>
                              <p className="text-xs font-bold text-slate-800">{task.title}</p>
                              <p className="text-[10px] text-slate-400">Assigned: {task.assignee}</p>
                            </div>
                          </div>
                          <span className="rounded bg-slate-100 text-slate-600 px-1.5 py-0.5 text-[9px] font-bold">
                            {task.priority}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </main>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Features Section */}
      <section id="features" className="mx-auto max-w-7xl px-6 py-20 sm:px-8 border-t border-gray-100 space-y-16">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            SaaS Infrastructure, Out-Of-The-Box
          </h2>
          <p className="text-sm text-slate-500">
            Build custom dynamic pages, forms, and validation rules without boilerplate.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { title: "Dynamic UI Compiler", desc: "Instantly renders forms, data tables, dashboards, and split views from structured JSON schemas.", icon: "🎨" },
            { title: "PostgreSQL Mapping", desc: "Integrates with Neon PostgreSQL using Prisma JSONB schemas to support schema migrations.", icon: "🗄" },
            { title: "Validation Engine", desc: "Protects API data integrity with live Zod schema compliance parsing, warnings, and formatting.", icon: "⚡" },
            { title: "Automation Workflows", desc: "Construct logic pipelines triggered automatically on create, update, or delete events.", icon: "🔄" },
            { title: "i18n Translation Matrix", desc: "Provides built-in multi-language mapping and local switching features out-of-the-box.", icon: "🌍" },
            { title: "CSV Data Importer", desc: "Empowers clients to import CSV tables with custom column-mapping interfaces.", icon: "📁" }
          ].map((feat) => (
            <div key={feat.title} className="group rounded-2xl border border-gray-200/60 bg-white p-6 shadow-sm transition-all duration-300 hover:shadow-md hover:border-gray-300 space-y-3">
              <span className="text-2xl">{feat.icon}</span>
              <h3 className="text-base font-bold text-slate-900">{feat.title}</h3>
              <p className="text-xs leading-relaxed text-slate-500">{feat.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Benefits Section */}
      <section id="benefits" className="bg-slate-50 border-t border-b border-gray-100 py-20 px-6 sm:px-8 space-y-16">
        <div className="mx-auto max-w-7xl">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                Designed to help developer teams ship faster
              </h2>
              <p className="text-sm text-slate-500 leading-relaxed">
                AppForge eliminates boilerplate and manual UI construction. By consolidating app definitions into dynamic metadata configurations, backend updates reflect instantly on client dashboards.
              </p>
              
              <div className="space-y-4">
                {[
                  { t: "Minimize Development Friction", d: "Ship forms, pages, and validation models instantly." },
                  { t: "Never-Crash Core", d: "Mismatched fields and missing configuration values fallback gracefully." },
                  { t: "Secure Authentication", d: "JWT session tokens restrict database records by project owner." }
                ].map((item) => (
                  <div key={item.t} className="flex gap-3">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-100 text-blue-600 text-xs font-bold">✓</span>
                    <div>
                      <h4 className="text-xs font-bold text-slate-800">{item.t}</h4>
                      <p className="text-[11px] text-slate-500">{item.d}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Productivity Impact</h4>
              <div className="space-y-3">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-500">API Setup Time</span>
                  <span className="font-bold text-slate-800">Instant</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div className="bg-blue-600 h-full w-full" />
                </div>
                
                <div className="flex justify-between items-center text-xs pt-2">
                  <span className="text-slate-500">UI Wiring Complexity</span>
                  <span className="font-bold text-slate-800">0 Lines of Code</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div className="bg-blue-600 h-full w-[5%]" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Testimonials Section */}
      <section className="mx-auto max-w-7xl px-6 py-20 sm:px-8 space-y-16">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900">Loved by product teams</h2>
          <p className="mt-2 text-sm text-slate-500">See how AppForge scales operations.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {[
            {
              quote: "AppForge transformed how we prototype. We went from configuration schema to a fully working leads dashboard in under 10 minutes.",
              name: "Sarah Chen",
              role: "CTO",
              company: "LinearFlow"
            },
            {
              quote: "The dynamic rendering engine is robust. Even when we send invalid schemas, it gracefully adapts and provides validation warnings without breaking.",
              name: "Marcus Vance",
              role: "Lead Architect",
              company: "Vercel Labs"
            }
          ].map((testi, i) => (
            <div key={i} className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
              <p className="text-xs italic leading-relaxed text-slate-600">“{testi.quote}”</p>
              <div className="flex items-center gap-3 pt-2 border-t border-gray-50">
                <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center font-bold text-blue-700 text-xs uppercase">
                  {testi.name[0]}
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800">{testi.name}</h4>
                  <p className="text-[10px] text-slate-400">{testi.role} at {testi.company}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 7. Pricing Section */}
      <section id="pricing" className="bg-slate-50 border-t border-b border-gray-100 py-20 px-6 sm:px-8 space-y-16">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <h2 className="text-3xl font-bold text-slate-900">Transparent Pricing</h2>
          <p className="text-sm text-slate-500">Pick the plan that matches your development scale.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {[
            { plan: "Prototype", price: "$0", desc: "Perfect for testing layouts and local DB models.", button: "Start for Free", popular: false },
            { plan: "Pro", price: "$29", desc: "Includes automated workflows, CSV mappings, and alerts.", button: "Go Pro", popular: true },
            { plan: "Enterprise", price: "Custom", desc: "SSO credentials, high performance databases, and dedicated SLAs.", button: "Contact Sales", popular: false }
          ].map((priceCard) => (
            <div key={priceCard.plan} className={`rounded-3xl bg-white border p-6 flex flex-col justify-between shadow-sm space-y-6 ${
              priceCard.popular ? "border-blue-500 ring-2 ring-blue-500/20" : "border-gray-200"
            }`}>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">{priceCard.plan}</h3>
                  {priceCard.popular && (
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[9px] font-bold text-blue-700 border border-blue-200/50">POPULAR</span>
                  )}
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-bold text-slate-900">{priceCard.price}</span>
                  {priceCard.price !== "Custom" && <span className="text-xs text-slate-400">/ month</span>}
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">{priceCard.desc}</p>
              </div>

              {session ? (
                <Link
                  href="/dashboard/projects"
                  className={`w-full py-2.5 text-xs font-bold rounded-xl transition-all text-center ${
                    priceCard.popular 
                      ? "bg-blue-600 text-white hover:bg-blue-700 shadow-md shadow-blue-500/10" 
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  Go to Dashboard
                </Link>
              ) : (
                <button
                  onClick={() => signIn("google")}
                  className={`w-full py-2.5 text-xs font-bold rounded-xl transition-all ${
                    priceCard.popular 
                      ? "bg-blue-600 text-white hover:bg-blue-700 shadow-md shadow-blue-500/10" 
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {priceCard.button}
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* 8. FAQ Section */}
      <section id="faq" className="mx-auto max-w-4xl px-6 py-20 sm:px-8 space-y-12">
        <div className="text-center space-y-3">
          <h2 className="text-3xl font-bold text-slate-900">Frequently Asked Questions</h2>
          <p className="text-sm text-slate-500">Everything you need to know about the metadata engine.</p>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, i) => (
            <div key={i} className="rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden">
              <button
                onClick={() => setActiveFaq(activeFaq === i ? null : i)}
                className="w-full px-6 py-4 flex items-center justify-between text-left text-xs font-bold text-slate-800 hover:bg-slate-50 transition-colors"
              >
                <span>{faq.q}</span>
                <span className="text-slate-400 text-sm font-normal">{activeFaq === i ? "−" : "+"}</span>
              </button>
              {activeFaq === i && (
                <div className="px-6 pb-5 pt-1 border-t border-gray-50 bg-slate-50/50">
                  <p className="text-xs leading-relaxed text-slate-500 font-medium">{faq.a}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* 9. CTA Section */}
      <section className="px-6 py-12 sm:px-8 max-w-5xl mx-auto">
        <div className="rounded-3xl border border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50 p-8 sm:p-12 text-center shadow-sm space-y-6">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Build your SaaS interface today
          </h2>
          <p className="mx-auto max-w-md text-xs sm:text-sm text-slate-500 leading-relaxed">
            Upload your dynamic configuration JSON and compile database instances instantly. Get started for free.
          </p>
          <div className="pt-2 flex justify-center gap-3">
            {session ? (
              <Link
                href="/dashboard/projects"
                className="rounded-xl bg-blue-600 px-6 py-3 text-xs font-bold text-white shadow-md shadow-blue-500/15 hover:bg-blue-700 transition-colors inline-block"
              >
                Go to Dashboard
              </Link>
            ) : (
              <button
                onClick={() => signIn("google")}
                className="rounded-xl bg-blue-600 px-6 py-3 text-xs font-bold text-white shadow-md shadow-blue-500/15 hover:bg-blue-700 transition-colors"
              >
                Start Building Free
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 10. Footer */}
      <footer className="border-t border-gray-200/60 bg-white px-6 py-12 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="h-5 w-5 rounded bg-blue-600 flex items-center justify-center text-white text-[9px] font-bold">AF</span>
            <span className="text-xs font-bold text-slate-800">AppForge</span>
          </div>
          <p className="text-xs text-slate-400">© 2026 AppForge Technologies. All rights reserved.</p>
          <div className="flex gap-4 text-xs font-bold text-slate-400">
            <span>Built with Next.js 15 + Prisma + PostgreSQL</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
