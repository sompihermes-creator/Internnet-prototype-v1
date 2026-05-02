import { motion } from 'framer-motion';
import { ArrowLeft, AudioLines, BarChart3, BriefcaseBusiness, ExternalLink, FileText, Globe2, Mic, Paperclip, Plus, Search, SendHorizontal, ShieldCheck, Sparkles, Users, WandSparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { defaultProfile, mockRoles } from './data/mockData';
import { calculateMatch } from './lib/matching';
import { analyzeCvText, createChatReply, createCoverLetterDraft, createCvReviewDraft, createOptimizationPlan, searchRoleAds, type CvAnalysis, type RoleSearchHit } from './lib/coach';
import { canReadCvInBrowser } from './lib/cvText';
import { detectChatIntent } from './lib/chatOrchestrator';
import { normalizeImportedJobsToRoles } from './lib/jobImport/normalize';
import type { ImportedJobAd } from './lib/jobImport/types';
import { buildJobActionPrompt, jobActionLabel, type JobAction } from './lib/llmPrompts';
import { researchJobsWithCodex } from './lib/jobResearch';
import { createLocalLlmChatReply } from './lib/localLlm';
import { deriveProfileFromText, summarizeProfileDelta } from './lib/profileFromText';
import type { Role, StudentProfile } from './types';

type ChatMessage = { id: string; role: 'assistant' | 'user'; text: string };

type Mode = 'welcome' | 'workspace';

const profileFlowSteps = [
  {
    id: 'education',
    label: 'Profil',
    prompt: 'Hvilken utdanning eller studieprogram går du på, og hvilket år eller nivå er du på?',
    placeholder: 'F.eks. bachelor i HR, 3. år, 24 år',
  },
  {
    id: 'location',
    label: 'Sted',
    prompt: 'Hvor vil du jobbe, og ser du etter internship, trainee, graduate eller fast juniorrolle?',
    placeholder: 'F.eks. Oslo, internship eller graduate',
  },
  {
    id: 'role',
    label: 'Rolle',
    prompt: 'Hvilke roller eller fagområder vil du helst søke innen?',
    placeholder: 'F.eks. rekruttering, People Operations, HR-koordinator',
  },
  {
    id: 'skills',
    label: 'Skills',
    prompt: 'Hvilke skills, verktøy og språk bør matchingen bruke?',
    placeholder: 'F.eks. Excel, onboarding, norsk/engelsk, kommunikasjon',
  },
] as const;

type ProfileFlowStep = (typeof profileFlowSteps)[number];
type ProfileFlowStepId = ProfileFlowStep['id'];
type GuidedProfileAnswers = Partial<Record<ProfileFlowStepId, string>>;

function countGuidedAnswers(answers: GuidedProfileAnswers) {
  return profileFlowSteps.filter((step) => answers[step.id]?.trim()).length;
}

function nextIncompleteStepIndex(answers: GuidedProfileAnswers) {
  const nextIndex = profileFlowSteps.findIndex((step) => !answers[step.id]?.trim());
  return nextIndex === -1 ? profileFlowSteps.length - 1 : nextIndex;
}

function buildGuidedProfileText(answers: GuidedProfileAnswers, extraText = '') {
  return [
    ...profileFlowSteps.map((step) => {
      const answer = answers[step.id]?.trim();
      return answer ? `${step.label}: ${answer}` : '';
    }),
    extraText.trim(),
  ].filter(Boolean).join('\n');
}

function isGuidedProfileComplete(answers: GuidedProfileAnswers) {
  return countGuidedAnswers(answers) === profileFlowSteps.length;
}

function isExplicitSearchRequest(text: string) {
  const lower = text.toLowerCase();
  if (['søk', 'search', 'finn'].includes(lower.trim())) return true;
  return [
    'finn',
    'søk etter',
    'vis meg',
    'let etter',
    'start jobbsøk',
    'start søk',
    'find',
  ].some((term) => lower.includes(term));
}

const starterMessages: ChatMessage[] = [
  {
    id: 'm1',
    role: 'assistant',
    text: `Hei. Vi tar det steg for steg, så slipper du å skrive den perfekte første meldingen. ${profileFlowSteps[0].prompt}`,
  },
];

function LogoMark({ className = '' }: { className?: string }) {
  return <svg className={`logo-mark ${className}`} viewBox="0 0 190 150" aria-hidden="true" focusable="false">
    <path className="logo-mark-screen" d="M7 35 L145 1 L145 76 L7 112 Z" />
    <path className="logo-mark-base" d="M35 124 L146 89 L185 128 L63 149 Z" />
  </svg>;
}

function Logo() {
  return <div className="brand-lockup" aria-label="Intern´net">
    <LogoMark />
    <strong className="brand-wordmark">
      <span className="brand-intern">Intern</span>
      <span className="brand-accent-mark" aria-hidden="true" />
      <span className="brand-net">net</span>
    </strong>
  </div>;
}

function ScoreBadge({ score }: { score: number }) {
  return <div className="score-ring compact" style={{ '--score': score } as React.CSSProperties}><span>{score}</span></div>;
}

const primaryStartPrompt = 'Jeg utdanner meg innen HR og ledelse i Oslo';
const welcomeSuggestions = ['Hvor vil du jobbe?', 'Hva er drømmejobben?', 'Hva er forventet lønn?'];

function Welcome({ onStart }: { onStart: () => void }) {
  return <main className="welcome-screen">
    <section className="welcome-stage">
      <div className="corner-mark" aria-hidden="true"><LogoMark className="small" /></div>
      <div className="welcome-center">
        <p className="welcome-kicker">Velkommen til</p>
        <div className="hero-logo"><Logo /></div>
        <button className="chat-start" onClick={onStart}>
          <Plus size={30} strokeWidth={1.8}/>
          <span className="example-prompt">{primaryStartPrompt}</span>
          <Mic size={27} strokeWidth={1.9}/>
          <span className="voice-dot"><AudioLines size={26} strokeWidth={2.4}/></span>
        </button>
        <div className="suggestion-row">
          {welcomeSuggestions.map((item) => <button key={item} onClick={onStart}>{item}</button>)}
        </div>
        <div className="demo-value-row" aria-label="Demoverdi for campus og arbeidsgivere">
          <span><Users size={16}/> Application Sprint for campus</span>
          <span><ShieldCheck size={16}/> Kandidatstyrt og anonymisert innsikt</span>
          <span><BarChart3 size={16}/> Dokumenterbar apply intent</span>
        </div>
      </div>
    </section>
  </main>;
}

function MessageText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return <p>{parts.map((part, index) => part.startsWith('**') && part.endsWith('**')
    ? <strong key={`${part}-${index}`}>{part.slice(2, -2)}</strong>
    : part)}</p>;
}

function FlowPanel({ steps, activeStepIndex, answers, canSearchNow, onStepSelect, onSearchNow }: { steps: readonly ProfileFlowStep[]; activeStepIndex: number; answers: GuidedProfileAnswers; canSearchNow: boolean; onStepSelect: (index: number) => void; onSearchNow: () => void }) {
  const activeStep = steps[activeStepIndex] || steps[0];
  const completedCount = countGuidedAnswers(answers);

  return <div className="flow-panel">
    <div className="flow-copy">
      <span>Steg {Math.min(completedCount + 1, steps.length)} av {steps.length}</span>
      <strong>{activeStep.label}</strong>
      <p>{activeStep.prompt}</p>
    </div>
    <div className="flow-steps" aria-label="Profilflyt">
      {steps.map((step, index) => {
        const isDone = Boolean(answers[step.id]?.trim());
        const isActive = index === activeStepIndex;
        return <button type="button" key={step.id} className={`flow-step ${isDone ? 'done' : ''} ${isActive ? 'active' : ''}`} onClick={() => onStepSelect(index)}>
          <span>{index + 1}</span>{step.label}
        </button>;
      })}
    </div>
    {canSearchNow && <button type="button" className="flow-search" onClick={onSearchNow}>Søk med dette</button>}
  </div>;
}

function ChatPane({ messages, input, setInput, onSend, onFile, cvFileName, isThinking, flowSteps, activeStepIndex, guidedAnswers, hasResearchStarted, onFlowStepSelect, onGuidedSearch }: { messages: ChatMessage[]; input: string; setInput: (value: string) => void; onSend: () => void; onFile: (file: File) => void; cvFileName?: string; isThinking: boolean; flowSteps: readonly ProfileFlowStep[]; activeStepIndex: number; guidedAnswers: GuidedProfileAnswers; hasResearchStarted: boolean; onFlowStepSelect: (index: number) => void; onGuidedSearch: () => void }) {
  const placeholder = hasResearchStarted
    ? 'Spør om valgt jobb, søknad, CV eller intervju...'
    : flowSteps[activeStepIndex]?.placeholder || 'Svar kort, så hjelper jeg deg videre...';
  const canSearchNow = !hasResearchStarted && !isThinking && countGuidedAnswers(guidedAnswers) >= 2;

  return <section className="coach-chat">
    <div className="workspace-header"><Logo /><span className="source-pill">din jobbcoach</span></div>
    <div className="message-list">
      {messages.map((message) => <motion.div key={message.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={`message ${message.role}`}>
        {message.role === 'assistant' && <Sparkles size={17}/>}<MessageText text={message.text}/>
      </motion.div>)}
      {isThinking && <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="message assistant"><Sparkles size={17}/><p>Jobber med svaret…</p></motion.div>}
    </div>
    {!hasResearchStarted && <FlowPanel steps={flowSteps} activeStepIndex={activeStepIndex} answers={guidedAnswers} canSearchNow={canSearchNow} onStepSelect={onFlowStepSelect} onSearchNow={onGuidedSearch}/>}
    <div className="composer-panel">
      <label className="upload-chip"><Paperclip size={16}/>{cvFileName || 'Last opp CV'}<input type="file" accept=".txt,.md,.pdf,.doc,.docx" onChange={(event) => { const file = event.target.files?.[0]; if (file) onFile(file); }} /></label>
      <textarea value={input} onChange={(event) => setInput(event.target.value)} placeholder={placeholder} onKeyDown={(event) => {
        if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
          event.preventDefault();
          onSend();
        }
      }} />
      <button className="cta" onClick={onSend} disabled={isThinking}>{isThinking ? 'Tenker…' : 'Send'} <SendHorizontal size={16}/></button>
    </div>
  </section>;
}

function CvPanel({ cvAnalysis, cvText }: { cvAnalysis: CvAnalysis; cvText: string }) {
  return <div className="hub-card">
    <div className="hub-card-title"><FileText size={18}/><strong>CV-match</strong></div>
    <p className="muted mt-2">{cvAnalysis.summary}</p>
    <div className="chip-row mt-4">{cvAnalysis.detectedSkills.slice(0, 8).map((skill) => <span className="pill" key={skill}>{skill}</span>)}</div>
    <div className="mt-4 grid gap-2 sm:grid-cols-2"><div className="metric-box"><span>Ferdigheter funnet</span><strong>{cvAnalysis.detectedSkills.length}</strong></div><div className="metric-box"><span>Hull å tette</span><strong>{cvAnalysis.gaps.length}</strong></div></div>
    {cvText && <p className="mt-4 text-xs leading-5 text-[var(--muted)]">CV-tekst er lagt til: {Math.min(cvText.length, 900)} tegn. Lim inn tekst fra PDF/DOC hvis filen ikke kan leses direkte.</p>}
  </div>;
}

function fitLabel(category?: Role['fitCategory']) {
  if (!category) return 'Uklassifisert';
  return category === 'Exact internship match' ? 'Ekte internship/trainee-match'
    : category === 'Student/early-career match' ? 'Student-/juniorvennlig'
      : category === 'Relevant but not internship' ? 'Relevant, men ikke internship'
        : category === 'Likely too senior' ? 'Trolig for senior'
          : 'Svak/tilgrensende match';
}

function RoleResultCard({ hit, selected, onSelect }: { hit: RoleSearchHit; selected: boolean; onSelect: () => void }) {
  return <button type="button" className={`role-result ${selected ? 'selected' : ''}`} onClick={onSelect} onPointerDown={(event) => { if (event.pointerType === 'mouse') onSelect(); }}>
    <div className="flex items-start justify-between gap-3"><div><strong>{hit.role.title}</strong><span>{hit.role.companyName || hit.role.companyId} · {hit.role.city} · {hit.role.source} · {hit.role.isImported ? 'Aktuell annonse' : 'Demo'}</span></div><ScoreBadge score={Math.min(99, Math.max(0, hit.score))} /></div>
    <div className={`fit-chip ${hit.role.fitCategory ? hit.role.fitCategory.toLowerCase().replace(/[^a-z0-9]+/g, '-') : 'unknown'}`}>{fitLabel(hit.role.fitCategory)}</div>
    {hit.role.fitReason && <p className="fit-reason">{hit.role.fitReason}</p>}
    <p>{hit.role.fitReason ? hit.searchRationale[1] : hit.searchRationale[0]}</p>
  </button>;
}

function JobDetailPanel({ selectedRole }: { selectedRole: Role }) {
  const description = selectedRole.fullDescription || selectedRole.summary;
  return <div className="hub-card job-detail-panel">
    <div className="flex items-start justify-between gap-4">
      <div><p className="eyebrow dark">Full jobbannonse</p><h3>{selectedRole.title}</h3><span>{selectedRole.companyName || selectedRole.companyId} · {selectedRole.city} · {selectedRole.source}</span></div>
      <span className="pill">{selectedRole.isImported ? 'Aktuell annonse' : 'Demo'}</span>
      {selectedRole.fitCategory && <span className="fit-chip detail-fit">{fitLabel(selectedRole.fitCategory)}</span>}
    </div>
    {selectedRole.fitReason && <p className="fit-reason detail-fit-reason">{selectedRole.fitReason}</p>}
    <a className="source-link" href={selectedRole.externalUrl} target="_blank" rel="noreferrer"><ExternalLink size={15}/> Åpne original annonse</a>
    <div className="mt-4"><strong>Krav og nøkkelord</strong><div className="chip-row mt-2">{selectedRole.requiredSkills.slice(0, 10).map((skill) => <span className="pill" key={skill}>{skill}</span>)}</div></div>
    <div className="mt-4 job-description"><strong>Jobbannonse</strong><p>{description}</p></div>
  </div>;
}

function JobActionsPanel({ selectedRole, onJobAction }: { selectedRole: Role; onJobAction: (action: JobAction, role: Role) => void }) {
  const actions: JobAction[] = ['explain-fit', 'cv-optimization', 'cover-letter', 'interview-training'];
  return <div className="hub-card">
    <div className="hub-card-title"><WandSparkles size={18}/><strong>Send til coach</strong></div>
    <div className="quick-actions stacked">{actions.map((action) => <button key={action} onClick={() => onJobAction(action, selectedRole)}>{jobActionLabel[action]}</button>)}</div>
  </div>;
}

function OptimizationPanel({ profile, selectedRole, cvText }: { profile: StudentProfile; selectedRole: Role; cvText: string }) {
  const plan = createOptimizationPlan(profile, selectedRole, cvText);
  const match = calculateMatch(profile, selectedRole);
  return <div className="hub-card optimization-panel">
    <div className="flex items-start justify-between gap-4"><div><p className="eyebrow dark">Valgt rolle</p><h3>{selectedRole.title}</h3><span>{selectedRole.companyName || selectedRole.companyId} · {selectedRole.city} · frist {selectedRole.deadline}</span></div><ScoreBadge score={match.score}/></div>
    <p className="mt-4 muted">{selectedRole.summary}</p>
    <div className="mt-5"><strong>CV-forbedringer</strong><ol>{plan.cvBullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ol></div>
    <div className="mt-5 rounded-[22px] bg-[var(--soft)] p-4"><strong>Søknadsvinkel</strong><p>{plan.coverLetterAngle}</p></div>
    <div className="mt-5"><strong>Manglende annonseord</strong><div className="chip-row mt-2">{(plan.missingKeywords.length ? plan.missingKeywords : ['Ingen kritiske']).map((keyword) => <span className="pill" key={keyword}>{keyword}</span>)}</div></div>
  </div>;
}

function PilotProofPanel({ searchResults, cvAnalysis, generatedDocument, selectedRole, cvText }: { searchResults: RoleSearchHit[]; cvAnalysis: CvAnalysis; generatedDocument?: string; selectedRole: Role; cvText: string }) {
  const relevantRoles = searchResults.filter((hit) => hit.role.fitCategory !== 'Adjacent/weak match' && hit.role.fitCategory !== 'Likely too senior').length;
  const activeStudents = Math.max(24, Math.min(180, searchResults.length * 14 + cvAnalysis.detectedSkills.length * 3 + 18));
  const applicationFlows = Math.max(8, Math.min(420, activeStudents * 2 + (generatedDocument ? 12 : 0)));
  const preparedIntent = Math.max(12, Math.min(74, Math.round(applicationFlows * 0.22 + relevantRoles * 3)));
  const skillGaps = cvText.trim() && cvAnalysis.gaps.length ? cvAnalysis.gaps.slice(0, 4) : ['CV-tydelighet', 'Rolleforståelse', 'Søknadsstruktur'];
  const roleLabel = selectedRole.title.length > 54 ? 'relevante early-career roller' : selectedRole.title;

  return <div className="hub-card pilot-proof-panel">
    <div className="hub-card-title"><BarChart3 size={18}/><strong>Pilot proof for campus/arbeidsgiver</strong><span>anonymisert</span></div>
    <p className="muted text-xs">Video-demoen viser hvordan studentaktivitet blir til privacy-safe innsikt — uten kandidat-screening eller deling av individuelle CV-er.</p>
    <div className="pilot-metrics">
      <div><span>Aktive studenter</span><strong>{activeStudents}</strong></div>
      <div><span>Søknadsflows</span><strong>{applicationFlows}</strong></div>
      <div><span>Prepared apply intent</span><strong>{preparedIntent}</strong></div>
    </div>
    <div className="pilot-insight-grid">
      <section>
        <p className="eyebrow dark">Campus får</p>
        <ul>
          <li>Hvilke roller studentene faktisk søker</li>
          <li>Vanlige kompetansegap før søknadsfrist</li>
          <li>Dokumentert bruk av karrieretiltaket</li>
        </ul>
      </section>
      <section>
        <p className="eyebrow dark">Arbeidsgiver får</p>
        <ul>
          <li>Mer forberedte kandidater til {roleLabel}</li>
          <li>Employer branding uten AI-screening</li>
          <li>Opt-in interesse, ikke skjult CV-database</li>
        </ul>
      </section>
    </div>
    <div className="chip-row mt-3">{(skillGaps.length ? skillGaps : ['CV-tydelighet', 'Rolleforståelse', 'Søknadsstruktur']).map((gap) => <span className="pill" key={gap}>{gap}</span>)}</div>
  </div>;
}

function EmptyResearchState({ isResearching }: { isResearching: boolean }) {
  return <div className="hub-card empty-research-state">
    <div className="empty-orb"><Globe2 size={28}/></div>
    <p className="eyebrow dark">Klar når du er</p>
    <h2 className="editorial">Ingen irrelevante jobber før første søk.</h2>
    <p className="muted">Svar på spørsmålene i chatten først. Når du sender første melding, viser denne siden relevante roller, matchscore og neste steg for CV, søknad og intervju.</p>
    <div className="empty-steps">
      <span>1. Profil</span><span>2. Relevante roller</span><span>3. Sammenlign match</span><span>4. Velg jobb → detaljer</span>
    </div>
    {isResearching && <p className="search-state">Søker etter relevante roller…</p>}
  </div>;
}

function JobHub({ query, setQuery, searchResults, onSearch, selectedRole, setSelectedRole, profile, cvText, cvAnalysis, onJobAction, lastSearchSummary, generatedDocument, isResearching, hasResearchStarted, detailMode, setDetailMode }: { query: string; setQuery: (value: string) => void; searchResults: RoleSearchHit[]; onSearch: () => void; selectedRole: Role; setSelectedRole: (role: Role) => void; profile: StudentProfile; cvText: string; cvAnalysis: CvAnalysis; onJobAction: (action: JobAction, role: Role) => void; lastSearchSummary: string; generatedDocument?: string; isResearching: boolean; hasResearchStarted: boolean; detailMode: boolean; setDetailMode: (value: boolean) => void }) {
  const openRole = (role: Role) => {
    setSelectedRole(role);
    setDetailMode(true);
  };

  return <aside className={`job-hub ${hasResearchStarted ? 'visible' : 'empty'}`}>
    <div className="hub-card search-panel">
      <div className="hub-card-title"><Globe2 size={18}/><strong>Jobbfunn fra chatten</strong>{hasResearchStarted && !isResearching && <span>{searchResults.length} treff</span>}</div>
      <p className="muted text-xs">Resultater, match og neste steg oppdateres fra svarene i chatten.</p>
      {isResearching && <p className="search-state">Søker etter relevante roller…</p>}
      {lastSearchSummary && <p className="search-state">Status: {lastSearchSummary}</p>}
      <details className="manual-search">
        <summary>Manuelt søk</summary>
        <div className="searchbar"><Search size={18}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Søk i tilgjengelige roller…" onKeyDown={(event) => { if (event.key === 'Enter') onSearch(); }}/><button onClick={onSearch}>Søk</button></div>
      </details>
    </div>

    {!hasResearchStarted && <EmptyResearchState isResearching={isResearching}/>} 

    {hasResearchStarted && !isResearching && !detailMode && <>
      {searchResults.length > 0 && <PilotProofPanel searchResults={searchResults} cvAnalysis={cvAnalysis} generatedDocument={generatedDocument} selectedRole={selectedRole} cvText={cvText}/>}
      <div className="hub-card"><div className="hub-card-title"><BriefcaseBusiness size={18}/><strong>Aktuelle roller</strong><span>{searchResults.length} treff</span></div>{searchResults.length ? <div className="role-results">{searchResults.slice(0, 10).map((hit) => <RoleResultCard key={hit.role.id} hit={hit} selected={hit.role.id === selectedRole.id} onSelect={() => openRole(hit.role)} />)}</div> : <p className="muted mt-3">Ingen live-resultater ennå. Prøv søket igjen, eller sjekk at Codex-broen og OAuth/Hermes-prosessen kjører.</p>}</div>
      <CvPanel cvAnalysis={cvAnalysis} cvText={cvText}/>
    </>}

    {hasResearchStarted && detailMode && <>
      <button className="back-to-results" onClick={() => setDetailMode(false)}><ArrowLeft size={16}/> Tilbake til resultater</button>
      <JobDetailPanel selectedRole={selectedRole}/>
      {generatedDocument && <div className="hub-card generated-doc"><div className="hub-card-title"><FileText size={18}/><strong>Generert dokument</strong></div><pre>{generatedDocument}</pre></div>}
      <JobActionsPanel selectedRole={selectedRole} onJobAction={onJobAction}/>
      <PilotProofPanel searchResults={searchResults} cvAnalysis={cvAnalysis} generatedDocument={generatedDocument} selectedRole={selectedRole} cvText={cvText}/>
      <OptimizationPanel profile={profile} selectedRole={selectedRole} cvText={cvText}/>
    </>}
  </aside>;
}

function Workspace({ entering = false }: { entering?: boolean }) {
  const [workingProfile, setWorkingProfile] = useState<StudentProfile>(defaultProfile);
  const [messages, setMessages] = useState<ChatMessage[]>(starterMessages);
  const [guidedAnswers, setGuidedAnswers] = useState<GuidedProfileAnswers>({});
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  const [cvText, setCvText] = useState('');
  const [cvFileName, setCvFileName] = useState<string>();
  const availableRoles = mockRoles;
  const [selectedRole, setSelectedRole] = useState<Role>(mockRoles[0]);
  const [searchResults, setSearchResults] = useState<RoleSearchHit[]>([]);
  const [isThinking, setIsThinking] = useState(false);
  const [lastSearchSummary, setLastSearchSummary] = useState('');
  const [generatedDocument, setGeneratedDocument] = useState('');
  const [isResearching, setIsResearching] = useState(false);
  const [hasResearchStarted, setHasResearchStarted] = useState(false);
  const [detailMode, setDetailMode] = useState(false);
  const cvAnalysis = useMemo(() => analyzeCvText(cvText), [cvText]);

  const refreshResultsForProfile = (profile: StudentProfile, searchText = query) => {
    const hits = searchRoleAds(searchText, availableRoles, profile);
    setSearchResults(hits);
    if (hits[0]) setSelectedRole(hits[0].role);
    return hits;
  };

  const askCoach = async (
    text: string,
    roleForContext = selectedRole,
    llmText = text,
    fallbackPrefix?: string,
    maxTokens?: number,
    contextProfile = workingProfile,
    contextCvText = cvText,
    appendUserMessage = true,
  ) => {
    const trimmed = text.trim();
    const promptForModel = llmText.trim();
    if (!trimmed || !promptForModel || isThinking) return;
    const userMessage: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text: trimmed };
    const nextMessages = appendUserMessage ? [...messages, userMessage] : messages;
    if (appendUserMessage) setMessages(nextMessages);
    setInput('');
    setIsThinking(true);

    try {
      const reply = await createLocalLlmChatReply({
        userText: promptForModel,
        history: nextMessages,
        profile: contextProfile,
        selectedRole: roleForContext,
        cvText: contextCvText,
        maxTokens,
      });
      setMessages((current) => [...current, { id: `a-${Date.now()}`, role: 'assistant', text: reply }]);
    } catch (error) {
      const fallback = fallbackPrefix || createChatReply(trimmed, contextProfile, roleForContext);
      const detail = error instanceof Error ? error.message : 'ukjent feil';
      setMessages((current) => [...current, {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: `${fallback}\n\nPS: Den lokale AI-hjelperen svarte ikke akkurat nå (${detail}). Du kan fortsatt bruke resultatene og handlingene til høyre.`,
      }]);
    } finally {
      setIsThinking(false);
    }
  };

  const createDocumentForAction = (action: JobAction, role: Role) => action === 'cover-letter'
    ? createCoverLetterDraft(workingProfile, role, cvText)
    : action === 'cv-optimization'
      ? createCvReviewDraft(workingProfile, role, cvText)
      : '';

  const runJobResearch = async (searchText: string, visibleUserText = searchText, appendUserMessage = true) => {
    const derivedProfile = deriveProfileFromText(workingProfile, `${cvText}\n${searchText}`);
    setWorkingProfile(derivedProfile);
    setQuery(searchText);
    setGeneratedDocument('');
    setHasResearchStarted(true);
    setDetailMode(false);
    setIsResearching(true);
    setIsThinking(true);
    setInput('');

    try {
      const research = await researchJobsWithCodex({ userText: searchText, profile: derivedProfile, cvText });
      const researchedRoles = normalizeImportedJobsToRoles(research.jobs as ImportedJobAd[]);
      const hits = searchRoleAds(searchText, researchedRoles, derivedProfile);
      setSearchResults(hits);
      if (hits[0]) setSelectedRole(hits[0].role);
      setLastSearchSummary(`${research.jobs.length} relevante funn`);
      const topLines = hits.slice(0, 4).map((hit, index) => `${index + 1}. ${hit.role.title} hos ${hit.role.companyName || hit.role.companyId} (${hit.role.city}, ${hit.role.source})`).join('\n');
      setMessages((current) => [
        ...current,
        ...(appendUserMessage ? [{ id: `u-${Date.now()}`, role: 'user' as const, text: visibleUserText.trim() }] : []),
        {
          id: `research-${Date.now()}`,
          role: 'assistant' as const,
          text: hits.length
            ? `${research.summary}\n\nBeste treff ligger til høyre nå:\n${topLines}\n\nVelg en rolle for full annonse, CV-match, søknad eller intervjutrening.`
            : `${research.summary}\n\nJeg viser ingen gamle/importerte demoannonser som fallback. Prøv å spisse rolle, sted eller søketype, så kjører jeg et nytt AI-websøk.`,
        },
      ]);
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'ukjent feil';
      setSearchResults([]);
      setLastSearchSummary(`AI-websøket stoppet: ${detail}`);
      setMessages((current) => [
        ...current,
        ...(appendUserMessage ? [{ id: `u-${Date.now()}`, role: 'user' as const, text: visibleUserText.trim() }] : []),
        {
          id: `research-error-${Date.now()}`,
          role: 'assistant' as const,
          text: `Jeg fikk ikke fullført AI-websøket akkurat nå (${detail}). Jeg viser ikke gamle/importerte demoannonser som fallback. Sjekk at Codex-broen kjører på port 8787 og OAuth/Hermes på 8642, og prøv søket igjen.`,
        },
      ]);
    } finally {
      setIsResearching(false);
      setIsThinking(false);
    }
  };

  const send = async () => {
    const text = input.trim();
    if (!text || isThinking) return;

    const intent = detectChatIntent(text);
    const lower = text.toLowerCase();
    if (intent === 'cv_update') {
      const cleanedCv = text.replace(/^cv:\s*/i, '').replace(/^lim inn cv-tekst her:?\s*/i, '').trim();
      if (cleanedCv) {
        setCvText(cleanedCv);
        setCvFileName('Inlimt CV-tekst');
        const derived = deriveProfileFromText(workingProfile, cleanedCv);
        setWorkingProfile(derived);
        const hits = refreshResultsForProfile(derived);
        setLastSearchSummary(`CV/profil oppdatert · ${summarizeProfileDelta(derived)} · ${hits.length} jobber re-rangert`);
        await askCoach(`CV-tekst er oppdatert. Bruk denne CV-en videre mot valgt jobb: ${cleanedCv}`, selectedRole, `CV-tekst er oppdatert. Analyser profilen og forklar kort hvordan jobbene til høyre nå bør prioriteres.\n\nCV/profiltekst:\n${cleanedCv}`, undefined, 650, derived, cleanedCv);
        return;
      }
      await askCoach(`CV-tekst er oppdatert. Bruk denne CV-en videre mot valgt jobb: ${text}`, selectedRole);
      return;
    }

    const shouldCollectGuidedAnswer =
      !hasResearchStarted &&
      intent !== 'job_action' &&
      !isGuidedProfileComplete(guidedAnswers) &&
      !isExplicitSearchRequest(text);

    if (shouldCollectGuidedAnswer) {
      const activeStep = profileFlowSteps[activeStepIndex] || profileFlowSteps[nextIncompleteStepIndex(guidedAnswers)];
      const nextAnswers = { ...guidedAnswers, [activeStep.id]: text };
      const guidedProfileText = buildGuidedProfileText(nextAnswers);
      const derivedProfile = deriveProfileFromText(workingProfile, `${cvText}\n${guidedProfileText}`);
      const userMessage: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text };
      const nextIndex = nextIncompleteStepIndex(nextAnswers);
      setGuidedAnswers(nextAnswers);
      setWorkingProfile(derivedProfile);
      setInput('');

      if (isGuidedProfileComplete(nextAnswers)) {
        setMessages((current) => [...current, userMessage, { id: `flow-${Date.now()}`, role: 'assistant', text: 'Supert. Jeg har nok til å starte et første jobbsøk nå.' }]);
        await runJobResearch(guidedProfileText, text, false);
      } else {
        const nextStep = profileFlowSteps[nextIndex];
        setActiveStepIndex(nextIndex);
        setMessages((current) => [...current, userMessage, { id: `flow-${Date.now()}`, role: 'assistant', text: nextStep.prompt }]);
      }
      return;
    }

    if (intent === 'job_search') {
      const guidedContext = buildGuidedProfileText(guidedAnswers);
      await runJobResearch(guidedContext ? `${guidedContext}\n${text}` : text, text);
      return;
    }

    if (intent === 'job_action') {
      const action: JobAction = lower.includes('intervju')
        ? 'interview-training'
        : lower.includes('søknad') || lower.includes('cover') || lower.includes('application')
          ? 'cover-letter'
          : lower.includes('passer') || lower.includes('forklar')
            ? 'explain-fit'
            : 'cv-optimization';
      const prompt = buildJobActionPrompt({ action, role: selectedRole, profile: workingProfile, cvText });
      const deterministicDocument = createDocumentForAction(action, selectedRole);
      setGeneratedDocument(deterministicDocument);
      await askCoach(text, selectedRole, prompt, deterministicDocument || undefined, action === 'cover-letter' ? 1100 : 800);
      return;
    }

    await askCoach(text, selectedRole);
  };

  const runSearch = () => {
    const hits = searchRoleAds(query, availableRoles, workingProfile);
    setHasResearchStarted(true);
    setDetailMode(false);
    setSearchResults(hits);
    if (hits[0]) setSelectedRole(hits[0].role);
    setLastSearchSummary(`${hits.length} treff i tilgjengelige roller`);
    setMessages((current) => [...current, { id: `s-${Date.now()}`, role: 'assistant', text: `Jeg fant ${hits.length} relevante annonser i tilgjengelige roller. Skriv utdanning, studieår, by, rolle og skills i chatten for en mer målrettet vurdering.` }]);
  };

  const handleJobAction = async (action: JobAction, role: Role) => {
    setSelectedRole(role);
    setDetailMode(true);
    const prompt = buildJobActionPrompt({ action, role, profile: workingProfile, cvText });
    const deterministicDocument = createDocumentForAction(action, role);
    setGeneratedDocument(deterministicDocument);
    await askCoach(jobActionLabel[action], role, prompt, deterministicDocument || undefined, action === 'cover-letter' ? 1100 : 800);
  };

  const handleFile = (file: File) => {
    setCvFileName(file.name);
    if (!canReadCvInBrowser(file.name)) {
      setMessages((current) => [...current, {
        id: `cv-${Date.now()}`,
        role: 'assistant',
        text: `CV valgt: ${file.name}. Denne versjonen kan lese .txt/.md direkte i nettleseren. For PDF/DOC: lim inn CV-tekst i chatten, så bruker jeg den mot jobbene.`,
      }]);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' && reader.result.trim() ? reader.result : file.name;
      setCvText(text);
      const derived = deriveProfileFromText(workingProfile, text);
      setWorkingProfile(derived);
      const hits = refreshResultsForProfile(derived);
      setLastSearchSummary(`CV/profil oppdatert · ${summarizeProfileDelta(derived)} · ${hits.length} jobber re-rangert`);
      setMessages((current) => [...current, { id: `cv-${Date.now()}`, role: 'assistant', text: `CV lastet opp: ${file.name}. Jeg har analysert teksten og bruker den når du søker etter relevante jobber.` }]);
    };
    reader.onerror = () => setMessages((current) => [...current, { id: `cv-error-${Date.now()}`, role: 'assistant', text: `Jeg klarte ikke å lese ${file.name}. Lim inn CV-teksten i chatten, så bruker jeg den videre.` }]);
    reader.readAsText(file);
  };

  const handleFlowStepSelect = (index: number) => {
    const step = profileFlowSteps[index];
    if (!step) return;
    setActiveStepIndex(index);
    setInput(guidedAnswers[step.id] || '');
  };

  const runGuidedSearch = async () => {
    const guidedProfileText = buildGuidedProfileText(guidedAnswers);
    if (!guidedProfileText.trim() || isThinking) return;
    await runJobResearch(guidedProfileText, 'Søk med profilen min');
  };

  const isHubOpen = hasResearchStarted || isResearching;

  return <main className={`workspace-shell ${entering ? 'entering' : ''} ${isHubOpen ? 'research-active' : 'chat-only'}`}><ChatPane messages={messages} input={input} setInput={setInput} onSend={send} onFile={handleFile} cvFileName={cvFileName} isThinking={isThinking} flowSteps={profileFlowSteps} activeStepIndex={activeStepIndex} guidedAnswers={guidedAnswers} hasResearchStarted={hasResearchStarted} onFlowStepSelect={handleFlowStepSelect} onGuidedSearch={runGuidedSearch}/>{isHubOpen && <JobHub query={query} setQuery={setQuery} searchResults={searchResults} onSearch={runSearch} selectedRole={selectedRole} setSelectedRole={setSelectedRole} profile={workingProfile} cvText={cvText} cvAnalysis={cvAnalysis} onJobAction={handleJobAction} lastSearchSummary={lastSearchSummary} generatedDocument={generatedDocument} isResearching={isResearching} hasResearchStarted={hasResearchStarted} detailMode={detailMode} setDetailMode={setDetailMode}/>}</main>;
}

export function App() {
  const [mode, setMode] = useState<Mode>('welcome');
  const [isEnteringWorkspace, setIsEnteringWorkspace] = useState(false);

  const startWorkspace = () => {
    setIsEnteringWorkspace(true);
    setMode('workspace');
    window.setTimeout(() => setIsEnteringWorkspace(false), 900);
  };

  return mode === 'welcome' ? <Welcome onStart={startWorkspace} /> : <Workspace entering={isEnteringWorkspace} />;
}
