import { motion } from 'framer-motion';
import { ArrowLeft, BriefcaseBusiness, ChevronRight, ExternalLink, FileText, Globe2, Paperclip, Search, SendHorizontal, Sparkles, Target, WandSparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { defaultProfile, mockRoles } from './data/mockData';
import importedJobAds from './data/importedJobs.json';
import { calculateMatch } from './lib/matching';
import { analyzeCvText, createChatReply, createCoverLetterDraft, createCvReviewDraft, createOptimizationPlan, searchRoleAds, type CvAnalysis, type RoleSearchHit } from './lib/coach';
import { canReadCvInBrowser } from './lib/cvText';
import { buildChatJobSearch, detectChatIntent } from './lib/chatOrchestrator';
import { normalizeImportedJobsToRoles } from './lib/jobImport/normalize';
import type { ImportedJobAd } from './lib/jobImport/types';
import { buildJobActionPrompt, jobActionLabel, type JobAction } from './lib/llmPrompts';
import { researchJobsWithCodex, type JobResearchPlan } from './lib/jobResearch';
import { createLocalLlmChatReply } from './lib/localLlm';
import { deriveProfileFromText, summarizeProfileDelta } from './lib/profileFromText';
import type { Role, StudentProfile } from './types';

type ChatMessage = { id: string; role: 'assistant' | 'user'; text: string };

type Mode = 'welcome' | 'workspace';

const starterMessages: ChatMessage[] = [
  {
    id: 'm1',
    role: 'assistant',
    text: 'Hei — før jeg researcher jobber for deg, svar kort på dette: 1) utdanning/studieprogram, 2) hvilket år du går og ev. alder/karrierenivå, 3) ønsket arbeidssted/by, 4) roller/fagområde du vil søke, 5) viktigste skills/språk, og 6) om du vil ha internship, trainee eller graduate-role.',
  },
];

function Logo() {
  return <div className="brand-lockup" aria-label="Intern net">
    <div className="logo-symbol" aria-hidden="true"><span /><span /></div>
    <div><strong>Intern´net</strong><span>career operating system</span></div>
  </div>;
}

function ScoreBadge({ score }: { score: number }) {
  return <div className="score-ring compact" style={{ '--score': score } as React.CSSProperties}><span>{score}</span></div>;
}

function Welcome({ onStart }: { onStart: () => void }) {
  return <main className="min-h-screen p-4 sm:p-8">
    <section className="mx-auto grid max-w-7xl gap-5 lg:grid-cols-[minmax(0,1fr)_430px]">
      <div className="hero-chat dark-card">
        <div className="flex items-center justify-between gap-4"><Logo /><span className="source-pill">Greenhouse · Lever · Public ATS feeds</span></div>
        <div className="hero-copy">
          <p className="eyebrow">AI-guided research across safe public ATS feeds — no risky scraping.</p>
          <h1 className="editorial text-6xl leading-[.88] text-white sm:text-8xl lg:text-[8.2rem]">Answer a few questions. Let the agent research.</h1>
          <p className="max-w-2xl text-lg leading-8 text-white/68">Start med utdanning, studieår, alder/karrierenivå, ønsket by og type rolle. Intern’net bruker så Hermes Codex til å lage en research-plan, hente trygge ATS-funn og koble dem til CV/søknad/intervju.</p>
          <button className="cta mt-8" onClick={onStart}>Start workspace <ChevronRight className="inline" size={18}/></button>
        </div>
        <div className="mini-chat-preview">
          <div className="preview-bubble assistant"><Sparkles size={16}/> Hvilken utdanning tar du, og hvilket år er du på?</div>
          <div className="preview-bubble user">Bachelor i HR, 3. år, Oslo, internship innen rekruttering/people ops.</div>
          <div className="preview-bubble assistant"><WandSparkles size={16}/> Jeg lager research-plan, søker trygge ATS-kilder og viser funnene til høyre.</div>
        </div>
      </div>
      <aside className="right-hub-preview card">
        <div className="flex items-start justify-between gap-4"><div><p className="eyebrow dark">Right-side job hub</p><h2 className="editorial text-5xl">From ad to action.</h2></div><Target className="text-[var(--green-dark)]" /></div>
        <div className="mt-6 grid gap-3">
          {['Ingen forhåndsfylte irrelevante jobber.', 'Første prompt starter norsk research.', 'Velg én jobb for ren detaljvisning.', 'Gå tilbake til resultatlisten når du vil sammenligne.'].map((item) => <div key={item} className="role-strip"><div><strong>{item}</strong><span>UX-prinsipp for denne prototypen</span></div><Sparkles className="text-[var(--green-dark)]" size={22}/></div>)}
        </div>
        <div className="mt-6 rounded-[24px] bg-[var(--ink)] p-5 text-white"><p className="text-sm font-black text-[var(--green)]">Optimization loop</p><p className="mt-2 text-sm leading-6 text-white/72">Spørsmål → Codex research-plan → norske kilder/NAV + trygge ATS-funn → valgt annonse → CV/søknad/intervju.</p></div>
      </aside>
    </section>
  </main>;
}

function ChatPane({ messages, input, setInput, onSend, onFile, cvFileName, isThinking }: { messages: ChatMessage[]; input: string; setInput: (value: string) => void; onSend: () => void; onFile: (file: File) => void; cvFileName?: string; isThinking: boolean }) {
  return <section className="coach-chat dark-card">
    <div className="workspace-header"><Logo /><span className="source-pill">chat controls job hub</span></div>
    <div className="message-list">
      {messages.map((message) => <motion.div key={message.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={`message ${message.role}`}>
        {message.role === 'assistant' && <Sparkles size={17}/>}<p>{message.text}</p>
      </motion.div>)}
      {isThinking && <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="message assistant"><Sparkles size={17}/><p>Tenker med Hermes Codex på maskinen din…</p></motion.div>}
    </div>
    <div className="quick-actions">
      {['Utdanning/studieprogram:', 'År i utdanning + alder/karrierenivå:', 'Foretrukket arbeidssted/by:', 'Jeg har bachelor i HR, går 3. år, er 24, ønsker internship i Oslo innen rekruttering/People Operations. Jeg kan Excel, onboarding, kommunikasjon og norsk/engelsk.', 'Lag søknadsbrev for den valgte jobben'].map((prompt) => <button key={prompt} onClick={() => setInput(prompt)}>{prompt}</button>)}
    </div>
    <div className="composer-panel">
      <label className="upload-chip"><Paperclip size={16}/>{cvFileName || 'Last opp CV'}<input type="file" accept=".txt,.md,.pdf,.doc,.docx" onChange={(event) => { const file = event.target.files?.[0]; if (file) onFile(file); }} /></label>
      <textarea value={input} onChange={(event) => setInput(event.target.value)} placeholder="Svar på spørsmålene: utdanning, studieår, alder/karrierenivå, by, ønsket rolle, skills/språk…" onKeyDown={(event) => { if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) onSend(); }} />
      <button className="cta" onClick={onSend} disabled={isThinking}>{isThinking ? 'Tenker…' : 'Send'} <SendHorizontal size={16}/></button>
    </div>
  </section>;
}

function CvPanel({ cvAnalysis, cvText }: { cvAnalysis: CvAnalysis; cvText: string }) {
  return <div className="hub-card">
    <div className="hub-card-title"><FileText size={18}/><strong>CV intelligence</strong></div>
    <p className="muted mt-2">{cvAnalysis.summary}</p>
    <div className="chip-row mt-4">{cvAnalysis.detectedSkills.slice(0, 8).map((skill) => <span className="pill" key={skill}>{skill}</span>)}</div>
    <div className="mt-4 grid gap-2 sm:grid-cols-2"><div className="metric-box"><span>Detected skills</span><strong>{cvAnalysis.detectedSkills.length}</strong></div><div className="metric-box"><span>Gaps to close</span><strong>{cvAnalysis.gaps.length}</strong></div></div>
    {cvText && <p className="mt-4 text-xs leading-5 text-[var(--muted)]">CV-tekst tilgjengelig for coachen: {Math.min(cvText.length, 900)} tegn. Denne MVP-en leser .txt/.md direkte; for PDF/DOC lim inn tekst eller bruk senere parser.</p>}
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
    <div className="flex items-start justify-between gap-3"><div><strong>{hit.role.title}</strong><span>{hit.role.companyName || hit.role.companyId} · {hit.role.city} · {hit.role.source} · {hit.role.isImported ? 'Real ATS' : 'Demo'}</span></div><ScoreBadge score={Math.min(99, Math.max(0, hit.score))} /></div>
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
      <span className="pill">{selectedRole.isImported ? 'Real ATS' : 'Demo'}</span>
      {selectedRole.fitCategory && <span className="fit-chip detail-fit">{fitLabel(selectedRole.fitCategory)}</span>}
    </div>
    {selectedRole.fitReason && <p className="fit-reason detail-fit-reason">{selectedRole.fitReason}</p>}
    <a className="source-link" href={selectedRole.externalUrl} target="_blank" rel="noreferrer"><ExternalLink size={15}/> Åpne original annonse</a>
    <div className="mt-4"><strong>Krav og nøkkelord</strong><div className="chip-row mt-2">{selectedRole.requiredSkills.slice(0, 10).map((skill) => <span className="pill" key={skill}>{skill}</span>)}</div></div>
    <div className="mt-4 job-description"><strong>Job description</strong><p>{description}</p></div>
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
    <div className="flex items-start justify-between gap-4"><div><p className="eyebrow dark">Selected ad</p><h3>{selectedRole.title}</h3><span>{selectedRole.companyName || selectedRole.companyId} · {selectedRole.city} · deadline {selectedRole.deadline}</span></div><ScoreBadge score={match.score}/></div>
    <p className="mt-4 muted">{selectedRole.summary}</p>
    <div className="mt-5"><strong>CV changes</strong><ol>{plan.cvBullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ol></div>
    <div className="mt-5 rounded-[22px] bg-[var(--soft)] p-4"><strong>Søknadsvinkel</strong><p>{plan.coverLetterAngle}</p></div>
    <div className="mt-5"><strong>Manglende annonseord</strong><div className="chip-row mt-2">{(plan.missingKeywords.length ? plan.missingKeywords : ['Ingen kritiske']).map((keyword) => <span className="pill" key={keyword}>{keyword}</span>)}</div></div>
  </div>;
}

function EmptyResearchState({ isResearching }: { isResearching: boolean }) {
  return <div className="hub-card empty-research-state">
    <div className="empty-orb"><Globe2 size={28}/></div>
    <p className="eyebrow dark">Klar når du er</p>
    <h2 className="editorial">Ingen irrelevante jobber før første søk.</h2>
    <p className="muted">Svar på spørsmålene i chatten først. Når du sender første prompt, slider denne siden over i research-modus og viser norske/Oslo-relevante funn, NAV Arbeidsplassen-resultater og trygge ATS-treff.</p>
    <div className="empty-steps">
      <span>1. Profil</span><span>2. Codex research-plan</span><span>3. Norske søk/funn</span><span>4. Velg jobb → detaljer</span>
    </div>
    {isResearching && <p className="search-state">Research pågår: Codex lager plan og sjekker norske kilder…</p>}
  </div>;
}

function JobHub({ query, setQuery, searchResults, onSearch, selectedRole, setSelectedRole, profile, cvText, cvAnalysis, importedCount, onJobAction, lastSearchSummary, generatedDocument, researchSummary, researchPlan, isResearching, hasResearchStarted, detailMode, setDetailMode }: { query: string; setQuery: (value: string) => void; searchResults: RoleSearchHit[]; onSearch: () => void; selectedRole: Role; setSelectedRole: (role: Role) => void; profile: StudentProfile; cvText: string; cvAnalysis: CvAnalysis; importedCount: number; onJobAction: (action: JobAction, role: Role) => void; lastSearchSummary: string; generatedDocument?: string; researchSummary: string; researchPlan?: JobResearchPlan; isResearching: boolean; hasResearchStarted: boolean; detailMode: boolean; setDetailMode: (value: boolean) => void }) {
  const openRole = (role: Role) => {
    setSelectedRole(role);
    setDetailMode(true);
  };

  return <aside className={`job-hub ${hasResearchStarted ? 'visible' : 'empty'}`}>
    <div className="hub-card search-panel">
      <div className="hub-card-title"><Globe2 size={18}/><strong>AI-research fra chatten</strong><span>{importedCount} cachede ATS jobs + norsk live research</span></div>
      <p className="muted text-xs">Svar på spørsmålene i chatten. Hermes Codex lager research-plan, søker NAV Arbeidsplassen og trygge Greenhouse/Lever-kilder, og sender konkrete funn hit. Ingen LinkedIn/FINN-scraping.</p>
      {isResearching && <p className="search-state">Research pågår: Codex lager plan og sjekker norske kilder + trygge ATS-feeds…</p>}
      {lastSearchSummary && <p className="search-state">Siste research: {lastSearchSummary}</p>}
      {researchSummary && <p className="muted text-xs">{researchSummary}</p>}
      {researchPlan && <div className="mt-3 chip-row">{researchPlan.targetRoles.slice(0, 4).map((item) => <span className="pill" key={item}>{item}</span>)}{researchPlan.targetLocations.slice(0, 3).map((item) => <span className="pill" key={item}>{item}</span>)}</div>}
      <div className="searchbar"><Search size={18}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Manuelt fallback-søk i lokale funn…" onKeyDown={(event) => { if (event.key === 'Enter') onSearch(); }}/><button onClick={onSearch}>Søk</button></div>
      <p className="muted text-xs">Primærflyten er AI-research fra chatten. Manuelt søk brukes bare som fallback.</p>
    </div>

    {!hasResearchStarted && <EmptyResearchState isResearching={isResearching}/>} 

    {hasResearchStarted && !detailMode && <>
      <div className="hub-card"><div className="hub-card-title"><BriefcaseBusiness size={18}/><strong>Aktuelle roller og søk</strong><span>{searchResults.length} treff</span></div>{searchResults.length ? <div className="role-results">{searchResults.slice(0, 10).map((hit) => <RoleResultCard key={hit.role.id} hit={hit} selected={hit.role.id === selectedRole.id} onSelect={() => openRole(hit.role)} />)}</div> : <p className="muted mt-3">Ingen resultater ennå. Send kandidatprofil og ønsket rolle/by i chatten, så gjør Codex research først.</p>}</div>
      <CvPanel cvAnalysis={cvAnalysis} cvText={cvText}/>
    </>}

    {hasResearchStarted && detailMode && <>
      <button className="back-to-results" onClick={() => setDetailMode(false)}><ArrowLeft size={16}/> Tilbake til resultater</button>
      <JobDetailPanel selectedRole={selectedRole}/>
      {generatedDocument && <div className="hub-card generated-doc"><div className="hub-card-title"><FileText size={18}/><strong>Generert dokument</strong></div><pre>{generatedDocument}</pre></div>}
      <JobActionsPanel selectedRole={selectedRole} onJobAction={onJobAction}/>
      <OptimizationPanel profile={profile} selectedRole={selectedRole} cvText={cvText}/>
    </>}
  </aside>;
}

function Workspace() {
  const [workingProfile, setWorkingProfile] = useState<StudentProfile>(defaultProfile);
  const [messages, setMessages] = useState<ChatMessage[]>(starterMessages);
  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  const [cvText, setCvText] = useState('');
  const [cvFileName, setCvFileName] = useState<string>();
  const availableRoles = useMemo(() => {
    const importedRoles = normalizeImportedJobsToRoles(importedJobAds as ImportedJobAd[]);
    return [...importedRoles, ...mockRoles];
  }, []);
  const importedCount = availableRoles.length - mockRoles.length;
  const [selectedRole, setSelectedRole] = useState<Role>(mockRoles[0]);
  const [searchResults, setSearchResults] = useState<RoleSearchHit[]>([]);
  const [isThinking, setIsThinking] = useState(false);
  const [lastSearchSummary, setLastSearchSummary] = useState('');
  const [generatedDocument, setGeneratedDocument] = useState('');
  const [researchSummary, setResearchSummary] = useState('');
  const [researchPlan, setResearchPlan] = useState<JobResearchPlan>();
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
  ) => {
    const trimmed = text.trim();
    const promptForModel = llmText.trim();
    if (!trimmed || !promptForModel || isThinking) return;
    const userMessage: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text: trimmed };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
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
        text: `${fallback}\n\nPS: Codex-broen svarte ikke (${detail}). Start med “npm run dev:codex”, og sjekk at Hermes gateway kjører, for ekte Codex-svar.`,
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

    if (intent === 'job_search') {
      const derivedProfile = deriveProfileFromText(workingProfile, `${cvText}
${text}`);
      setWorkingProfile(derivedProfile);
      setQuery(text);
      setGeneratedDocument('');
      setHasResearchStarted(true);
      setDetailMode(false);
      setIsResearching(true);

      try {
        const research = await researchJobsWithCodex({ userText: text, profile: derivedProfile, cvText });
        const researchedRoles = normalizeImportedJobsToRoles(research.jobs as ImportedJobAd[]);
        const hits = searchRoleAds(text, researchedRoles.length ? researchedRoles : availableRoles, derivedProfile);
        setSearchResults(hits);
        if (hits[0]) setSelectedRole(hits[0].role);
        setResearchSummary(research.summary);
        setResearchPlan(research.plan);
        setLastSearchSummary(`${summarizeProfileDelta(derivedProfile)} · ${research.jobs.length} live ATS-funn · ${research.searchedSources.length} kilder`);
        const roleForContext = hits[0]?.role || selectedRole;
        const llmPrompt = [
          'Bruk AI-researchen under. Ikke finn opp jobber. Forklar kort hvilke konkrete funn som ligger til høyre og hva brukeren bør gjøre videre.',
          `Brukerens svar/spørsmål: ${text}`,
          `Research-plan: ${JSON.stringify(research.plan)}`,
          `Research-oppsummering: ${research.summary}`,
          'Funn med lenker:',
          hits.slice(0, 5).map((hit, index) => `${index + 1}. ${hit.role.title} — ${hit.role.companyName || hit.role.companyId} (${hit.role.city}, ${hit.role.source}) URL: ${hit.role.externalUrl}`).join('\n') || 'Ingen live-funn.',
        ].join('\n');
        await askCoach(text, roleForContext, llmPrompt, research.summary, 750, derivedProfile, cvText);
      } catch (error) {
        const search = buildChatJobSearch({ userText: text, roles: availableRoles, profile: workingProfile, cvText });
        setSearchResults(search.hits);
        if (search.selectedRole) setSelectedRole(search.selectedRole);
        setLastSearchSummary(`${summarizeProfileDelta(search.derivedProfile)} · fallback til lokale/importerte funn`);
        setResearchSummary(`Live AI-research feilet (${error instanceof Error ? error.message : 'ukjent feil'}). Jeg viser fallback fra lokale/importerte ATS-data.`);
        await askCoach(text, search.selectedRole || selectedRole, search.llmPrompt, search.assistantSummary, undefined, search.derivedProfile, cvText);
      } finally {
        setIsResearching(false);
      }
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
    setResearchSummary('Manuelt fallback-søk i lokale/importerte funn. For fersk research: skriv kandidatprofil og ønsket rolle/by i chatten.');
    setMessages((current) => [...current, { id: `s-${Date.now()}`, role: 'assistant', text: `Jeg fant ${hits.length} relevante annonser for “${query}” i lokale funn. For AI-research: skriv utdanning, studieår, by, rolle og skills i chatten.` }]);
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
        text: `CV valgt: ${file.name}. Denne MVP-en kan lese .txt/.md direkte i nettleseren. For PDF/DOC: lim inn CV-tekst i chatten, så bruker jeg den mot jobbene.`,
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
      setMessages((current) => [...current, { id: `cv-${Date.now()}`, role: 'assistant', text: `CV lastet opp: ${file.name}. Jeg har analysert teksten, oppdatert profilen og bruker den nå mot jobbene til høyre.` }]);
    };
    reader.onerror = () => setMessages((current) => [...current, { id: `cv-error-${Date.now()}`, role: 'assistant', text: `Jeg klarte ikke å lese ${file.name}. Lim inn CV-teksten i chatten, så bruker jeg den videre.` }]);
    reader.readAsText(file);
  };

  return <main className="workspace-shell"><ChatPane messages={messages} input={input} setInput={setInput} onSend={send} onFile={handleFile} cvFileName={cvFileName} isThinking={isThinking}/><JobHub query={query} setQuery={setQuery} searchResults={searchResults} onSearch={runSearch} selectedRole={selectedRole} setSelectedRole={setSelectedRole} profile={workingProfile} cvText={cvText} cvAnalysis={cvAnalysis} importedCount={importedCount} onJobAction={handleJobAction} lastSearchSummary={lastSearchSummary} generatedDocument={generatedDocument} researchSummary={researchSummary} researchPlan={researchPlan} isResearching={isResearching} hasResearchStarted={hasResearchStarted} detailMode={detailMode} setDetailMode={setDetailMode}/></main>;
}

export function App() {
  const [mode, setMode] = useState<Mode>('welcome');
  return mode === 'welcome' ? <Welcome onStart={() => setMode('workspace')} /> : <Workspace />;
}
