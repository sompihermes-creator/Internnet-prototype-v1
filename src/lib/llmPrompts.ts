import type { Role, StudentProfile } from '../types';

export type JobAction = 'explain-fit' | 'cv-optimization' | 'cover-letter' | 'interview-training';

const actionInstruction: Record<JobAction, string> = {
  'explain-fit': 'Forklar om denne jobben passer kandidaten, med styrker, mangler og neste steg.',
  'cv-optimization': 'Optimaliser CV-en mot denne jobben. Gi konkrete før/etter-punkter og nøkkelord som bør inn.',
  'cover-letter': 'Lag et søknadsutkast på norsk som er spesifikt for jobben. Ikke finn opp erfaring.',
  'interview-training': 'Lag intervjutrening for denne jobben: sannsynlige spørsmål og sterke STAR-svar kandidaten kan øve på.',
};

export const jobActionLabel: Record<JobAction, string> = {
  'explain-fit': 'Spør coachen om denne jobben',
  'cv-optimization': 'Optimaliser CV mot denne jobben',
  'cover-letter': 'Lag søknadsutkast',
  'interview-training': 'Lag intervjutrening',
};

export function buildJobActionPrompt(options: {
  action: JobAction;
  role: Role;
  profile: StudentProfile;
  cvText: string;
}) {
  const { action, role, profile, cvText } = options;

  return [
    actionInstruction[action],
    '',
    'Bruk kun konteksten under. Ikke lat som du har internett.',
    '',
    `Kandidat: ${profile.name}`,
    `Utdanning: ${profile.education} ved ${profile.school}`,
    `Kandidatens skills: ${profile.skills.join(', ')}`,
    `Kandidatens ønskede roller: ${profile.desiredRoles.join(', ')}`,
    `Kandidatens ønskede lokasjoner: ${profile.desiredLocations.join(', ')}`,
    '',
    `Valgt jobb: ${role.title}`,
    `Selskap: ${role.companyName || role.companyId}`,
    `Lokasjon: ${role.city}, ${role.country}`,
    `Kilde: ${role.source}`,
    `Original annonse: ${role.externalUrl}`,
    `Krav/nøkkelord: ${role.requiredSkills.join(', ')}`,
    '',
    'Full jobbannonse:',
    role.fullDescription ? role.fullDescription.slice(0, 1200) : role.summary,
    '',
    'CV/profiltekst:',
    cvText ? cvText.slice(0, 800) : 'Ingen CV-tekst lastet inn.',
    '',
    'Svar på norsk, konkret og praktisk. Skill tydelig mellom det som finnes i CV-en og det som mangler.',
  ].join('\n');
}
