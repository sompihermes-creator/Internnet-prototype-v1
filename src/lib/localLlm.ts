import type { Role, StudentProfile } from '../types';

type LocalChatMessage = { role: 'system' | 'user' | 'assistant'; content: string };
type UiChatMessage = { role: 'assistant' | 'user'; text: string };

const CODEX_BRIDGE_ENDPOINT = '/api/codex-chat';

function buildSystemPrompt(profile: StudentProfile, selectedRole?: Role, cvText?: string) {
  const roleContext = selectedRole
    ? [
      `Valgt rolle: ${selectedRole.title} hos ${selectedRole.companyName || selectedRole.companyId}, ${selectedRole.city}.`,
      `Kilde: ${selectedRole.source}. Original annonse: ${selectedRole.externalUrl}.`,
      `Krav: ${selectedRole.requiredSkills.join(', ')}.`,
      `Annonsetekst: ${(selectedRole.fullDescription || selectedRole.summary).slice(0, 1200)}`,
    ].join('\n')
    : 'Ingen rolle er valgt ennå.';

  return [
    'Du er Intern’net Coach, en praktisk karriereassistent for studenter som søker internships, traineeprogrammer og graduate-roller.',
    'Du kjører via Hermes Codex OAuth på brukerens lokale maskin. Ikke nevn API-nøkler eller andre modeller.',
    'Svar på norsk med konkrete, handlingsrettede råd.',
    'Ikke finn opp kontakter, rekrutterere, selskapsdata eller sanntidsdata.',
    'Når prototypen gir deg konkrete web-/NAV-/ATS-funn i prompten, behandle dem som faktiske live-resultater fra Intern’net-researchen.',
    'Hvis jobbfunn ikke ligger i prompten, si kort at brukeren må starte et søk først. Ikke finn opp jobber.',
    'Hvis brukeren ber om jobbsøk, bruk konkrete resultater fra jobb-huben/research-listen i prompten. Ikke svar generisk hvis konkrete jobber er oppgitt.',
    `Studentprofil: ${profile.name}, ${profile.education} ved ${profile.school}. Skills: ${profile.skills.join(', ')}. Ønskede roller: ${profile.desiredRoles.join(', ')}. Ønskede lokasjoner: ${profile.desiredLocations.join(', ')}.`,
    roleContext,
    cvText ? `CV-/profiltekst i prototypen: ${cvText.slice(0, 1200)}` : 'Ingen CV-tekst lastet inn.',
  ].join('\n');
}

export async function createLocalLlmChatReply(options: {
  userText: string;
  history: UiChatMessage[];
  profile: StudentProfile;
  selectedRole?: Role;
  cvText?: string;
  maxTokens?: number;
}): Promise<string> {
  const messageHistory = options.history.slice(-4).map((message) => ({
    role: message.role,
    content: message.text,
  } satisfies LocalChatMessage));
  const lastMessage = messageHistory.at(-1);
  const finalUserMessage = lastMessage?.role === 'user' && lastMessage.content === options.userText
    ? []
    : [{ role: 'user' as const, content: options.userText }];

  const messages: LocalChatMessage[] = [
    { role: 'system', content: buildSystemPrompt(options.profile, options.selectedRole, options.cvText) },
    ...messageHistory,
    ...finalUserMessage,
  ];

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 45_000);

  try {
    const response = await fetch(CODEX_BRIDGE_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        messages,
        maxTokens: options.maxTokens ?? 650,
      }),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data?.error || `Codex bridge svarte med HTTP ${response.status}`);
    }

    const text = data?.text;
    if (typeof text !== 'string' || !text.trim()) {
      throw new Error('Codex bridge returnerte tomt svar');
    }

    return text.trim();
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error('Codex bridge brukte mer enn 45 sekunder', { cause: error });
    }
    throw error;
  } finally {
    window.clearTimeout(timeout);
  }
}
