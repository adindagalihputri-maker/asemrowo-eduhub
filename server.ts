import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getApps, getApp, initializeApp } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import { createServer as createViteServer } from 'vite';
import { BOOTSTRAPPED_ADMIN_EMAIL } from './src/constants/sdmi.ts';
import {
  mediaInputSchema,
  normalizeMediaPayload,
  normalizeSchoolPayload,
  schoolInputSchema,
  subjectInputSchema,
  userRegistrationSchema,
} from './src/lib/validation.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function loadFirebaseProjectId(): string | null {
  try {
    const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (!fs.existsSync(configPath)) return null;
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as {
      projectId?: string;
    };
    if (!raw.projectId || raw.projectId === 'remixed-project-id') return null;
    return raw.projectId;
  } catch {
    return null;
  }
}

const firebaseProjectId = loadFirebaseProjectId();
const adminApp = firebaseProjectId
  ? getApps().length
    ? getApp()
    : initializeApp({ projectId: firebaseProjectId })
  : null;

async function verifyBearerToken(
  req: express.Request
): Promise<DecodedIdToken | null> {
  if (!adminApp) return null;
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  if (!token) return null;
  try {
    return await getAuth(adminApp).verifyIdToken(token);
  } catch {
    return null;
  }
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  app.get('/firebase-applet-config.json', (_req, res) => {
    const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (!fs.existsSync(configPath)) {
      res.status(404).json({ error: 'Firebase config not found' });
      return;
    }
    res.sendFile(configPath);
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'ASEMROWO EDUHUB API',
      scope: 'SD/MI Kecamatan Asemrowo, Kota Surabaya',
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/validate/school', async (req, res) => {
    const decoded = await verifyBearerToken(req);
    if (!decoded || !decoded.email_verified) {
      res.status(401).json({ error: 'Autentikasi terverifikasi diperlukan.' });
      return;
    }
    const parsed = schoolInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Data sekolah SD/MI tidak valid.',
        issues: parsed.error.issues,
      });
      return;
    }
    res.json({ valid: true, data: normalizeSchoolPayload(parsed.data) });
  });

  app.post('/api/validate/subject', async (req, res) => {
    const decoded = await verifyBearerToken(req);
    if (!decoded || !decoded.email_verified) {
      res.status(401).json({ error: 'Autentikasi terverifikasi diperlukan.' });
      return;
    }
    const parsed = subjectInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Data mata pelajaran tidak valid.',
        issues: parsed.error.issues,
      });
      return;
    }
    res.json({ valid: true, data: parsed.data });
  });

  app.post('/api/validate/user', async (req, res) => {
    const decoded = await verifyBearerToken(req);
    if (!decoded || !decoded.email_verified) {
      res.status(401).json({ error: 'Autentikasi Google terverifikasi diperlukan.' });
      return;
    }
    const parsed = userRegistrationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Data registrasi guru SD/MI tidak valid.',
        issues: parsed.error.issues,
      });
      return;
    }
    const isAdminCaller = decoded.email === BOOTSTRAPPED_ADMIN_EMAIL;
    if (!isAdminCaller && parsed.data.uid !== decoded.uid) {
      res.status(403).json({ error: 'UID pengguna tidak sesuai dengan token sesi.' });
      return;
    }
    res.json({ valid: true, data: parsed.data });
  });

  app.post('/api/validate/media', async (req, res) => {
    const decoded = await verifyBearerToken(req);
    if (!decoded || !decoded.email_verified) {
      res.status(401).json({ error: 'Autentikasi guru terverifikasi diperlukan.' });
      return;
    }
    const parsed = mediaInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Data media pembelajaran tidak valid.',
        issues: parsed.error.issues,
      });
      return;
    }
    const isAdminCaller = decoded.email === BOOTSTRAPPED_ADMIN_EMAIL;
    if (!isAdminCaller && parsed.data.creatorUid !== decoded.uid) {
      res.status(403).json({ error: 'Pembuat media harus sesuai dengan akun yang login.' });
      return;
    }
    res.json({ valid: true, data: normalizeMediaPayload(parsed.data) });
  });

  app.post('/api/reports/csv', async (req, res) => {
    const decoded = await verifyBearerToken(req);
    if (!decoded || !decoded.email_verified) {
      res.status(401).json({ error: 'Autentikasi admin diperlukan untuk mengunduh laporan.' });
      return;
    }

    const rows = Array.isArray(req.body?.media) ? req.body.media : [];
    const headers = [
      'ID',
      'Judul Media',
      'Kategori Media',
      'Mata Pelajaran',
      'Kelas',
      'Fase',
      'Tahun',
      'Nama Guru',
      'Sekolah',
      'Jenjang',
      'Kelompok',
      'Status Verifikasi',
      'Tautan Media',
    ];

    const lines: string[] = [headers.map(escapeCsvCell).join(',')];
    for (const item of rows.slice(0, 1000)) {
      if (!item || typeof item !== 'object') continue;
      const r = item as Record<string, unknown>;
      lines.push(
        [
          r.id,
          r.title,
          r.mediaCategory,
          r.subjectName,
          Array.isArray(r.classes) ? r.classes.map((c) => `Kelas ${c}`).join('; ') : '',
          Array.isArray(r.phases) ? r.phases.join('; ') : '',
          r.creationYear,
          r.creatorName,
          r.schoolName,
          r.schoolType,
          r.jenjangGroup,
          r.status,
          r.mediaUrl,
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="laporan-asemrowo-eduhub-sd-mi.csv"'
    );
    res.send(`\uFEFF${lines.join('\r\n')}`);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*path}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`ASEMROWO EDUHUB server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
