# Security Specification — ASEMROWO EDUHUB (SD/MI)

## 1. Data Invariants
1. **Jenjang Eksklusif SD/MI**: Setiap dokumen pada `schools`, `users`, `teacher_directory`, dan `media` hanya boleh menggunakan jenjang `SD Negeri`, `SD Swasta`, `MI Negeri`, atau `MI Swasta`, dengan `jenjangGroup` yang konsisten (`SD` atau `MI`). Jenjang PAUD/TK/SMP/SMA/SMK ditolak mutlak.
2. **Kelas Eksklusif I–VI**: Field `classes` pada `media` wajib berupa array tidak kosong (`1 <= size <= 6`) dan seluruh elemennya hanya boleh berasal dari `['I', 'II', 'III', 'IV', 'V', 'VI']`.
3. **Sinkronisasi Otomatis Kelas & Fase**: Field `phases` pada `media` wajib diturunkan secara deterministik dari `classes`:
   - `'Fase A'` ada di `phases` jika dan hanya jika `'I'` atau `'II'` ada di `classes`.
   - `'Fase B'` ada di `phases` jika dan hanya jika `'III'` atau `'IV'` ada di `classes`.
   - `'Fase C'` ada di `phases` jika dan hanya jika `'V'` atau `'VI'` ada di `classes`.
4. **Integritas Sekolah & Pembuat**:
   - Setiap guru pada `users/{uid}` wajib merujuk `schoolId` yang benar-benar ada di `/schools/{schoolId}` serta memiliki `schoolType` & `jenjangGroup` yang sama persis dengan dokumen sekolah tersebut.
   - Setiap dokumen `media` wajib memiliki `creatorUid == request.auth.uid`, dokumen `users/{creatorUid}` yang ada, dan `schoolId` yang ada di `/schools/{schoolId}` serta sesuai dengan sekolah pembuat (kecuali admin).
5. **Isolasi PII & Anti-Eskalasi Role**:
   - `users/{uid}` berisi PII (`email`, `nip`) sehingga hanya dapat dibaca oleh pemilik (`uid`) atau admin.
   - Guru tidak dapat membuat atau mengubah `role` menjadi `admin` maupun mengubah status `media` menjadi `approved` secara sepihak.
6. **Temporal Integrity**: `createdAt` dan `updatedAt` pada write harus sama dengan `request.time`, dan `createdAt`, `creatorUid`, `id`, `uid` bersifat immutable setelah dibuat.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Non-SD/MI School**: Create `/schools/smpn-1` with `jenjang: "SMP Negeri"`.
2. **Mismatched School Group**: Create `/schools/sd-test` with `jenjang: "MI Negeri"`, `jenjangGroup: "SD"`.
3. **Invalid Class (Kelas VII)**: Create `/media/m1` with `classes: ["VII"]`, `phases: ["Fase D"]`.
4. **Phase Mismatch (Kelas I + Fase B)**: Create `/media/m2` with `classes: ["I"]`, `phases: ["Fase B"]`.
5. **Missing Phase for Multi-Class**: Create `/media/m3` with `classes: ["II", "III"]`, `phases: ["Fase A"]` (missing `Fase B`).
6. **Orphan School in Media**: Create `/media/m4` with non-existent `schoolId: "sekolah-fiktif"`.
7. **Creator Spoofing**: Create `/media/m5` with `creatorUid: "other-teacher-uid"`.
8. **Self-Approval Bypass**: Teacher creates `/media/m6` with `status: "approved"`.
9. **Role Escalation**: Teacher creates `/users/{uid}` with `role: "admin"` or updates `role` to `"admin"`.
10. **Ghost Field Shadow Update**: Teacher updates `/media/m7` including extra unknown field `isFeatured: true`.
11. **PII Blanket Read**: Signed-in teacher reads `/users/{otherTeacherUid}` (non-owner, non-admin).
12. **Unverified Admin Spoof / List Leak**: Unauthenticated user queries `/media` without `status == 'approved'` filter.
