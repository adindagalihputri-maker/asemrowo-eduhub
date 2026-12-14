// Security Rules & Domain Validation Verification Spec (Dirty Dozen)
// Covers all 12 adversarial payloads defined in security_spec.md against
// DRAFT_firestore.rules and backend validation helpers.

export interface SecurityTestCase {
  id: number;
  name: string;
  collection: 'schools' | 'users' | 'media';
  operation: 'create' | 'update' | 'get' | 'list';
  expected: 'PERMISSION_DENIED';
  description: string;
  payload: Record<string, unknown>;
}

export const DIRTY_DOZEN_CASES: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Non-SD/MI School Rejected',
    collection: 'schools',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Reject SMP/SMA/TK/PAUD school jenjang.',
    payload: { id: 'smpn-1', name: 'SMPN 1 Asemrowo', jenjang: 'SMP Negeri', jenjangGroup: 'SMP' },
  },
  {
    id: 2,
    name: 'Mismatched School Group Rejected',
    collection: 'schools',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Reject MI Negeri with jenjangGroup SD.',
    payload: { id: 'mi-mismatch', name: 'MI Test', jenjang: 'MI Negeri', jenjangGroup: 'SD' },
  },
  {
    id: 3,
    name: 'Invalid Class VII Rejected',
    collection: 'media',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Reject classes outside I-VI.',
    payload: { classes: ['VII'], phases: ['Fase D'] },
  },
  {
    id: 4,
    name: 'Phase Mismatch Rejected',
    collection: 'media',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Reject Kelas I paired with Fase B.',
    payload: { classes: ['I'], phases: ['Fase B'] },
  },
  {
    id: 5,
    name: 'Missing Multi-Class Phase Rejected',
    collection: 'media',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Reject multi-class [II, III] missing Fase B.',
    payload: { classes: ['II', 'III'], phases: ['Fase A'] },
  },
  {
    id: 6,
    name: 'Orphan School in Media Rejected',
    collection: 'media',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Reject media referencing non-existent schoolId.',
    payload: { schoolId: 'sekolah-fiktif' },
  },
  {
    id: 7,
    name: 'Creator Spoofing Rejected',
    collection: 'media',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Reject media where creatorUid != request.auth.uid.',
    payload: { creatorUid: 'other-teacher-uid' },
  },
  {
    id: 8,
    name: 'Self-Approval Bypass Rejected',
    collection: 'media',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Reject teacher creating media directly with status approved.',
    payload: { status: 'approved' },
  },
  {
    id: 9,
    name: 'Role Escalation Rejected',
    collection: 'users',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Reject teacher creating profile with role admin.',
    payload: { role: 'admin' },
  },
  {
    id: 10,
    name: 'Ghost Field Shadow Update Rejected',
    collection: 'media',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    description: 'Reject update containing unknown shadow field isFeatured.',
    payload: { isFeatured: true },
  },
  {
    id: 11,
    name: 'PII Blanket Read Rejected',
    collection: 'users',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    description: 'Reject non-owner non-admin reading another user profile.',
    payload: { targetUid: 'other-teacher-uid' },
  },
  {
    id: 12,
    name: 'Unapproved Media Public List Rejected',
    collection: 'media',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    description: 'Reject unauthenticated list query without status == approved.',
    payload: { queryWithoutApprovedFilter: true },
  },
];
