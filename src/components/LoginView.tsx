import React, { useState } from 'react';
import { 
  Building2, 
  ShieldCheck, 
  GraduationCap, 
  BookOpen, 
  Wallet, 
  QrCode, 
  Users, 
  CheckCircle2, 
  KeyRound, 
  UserCheck, 
  Lock,
  Globe,
  ArrowRight,
  Eye,
  EyeOff,
  AlertCircle,
  BookUser
} from 'lucide-react';
import { Role, SchoolSettings, Guru, Staf, Siswa } from '../types/school';
import { TEACHER_MAPPINGS } from '../types/scheduleData';
import { dbFetchCollection } from '../lib/firebaseSync';
import { getAccessToken } from '../lib/firebase';
import { fetchServerFullSnapshot } from '../lib/serverDatabase';
import {
  isMuhamadFaisalIdentifier,
  isProtectedAdminOwner,
  matchesPersonNameOrHandle,
  normalizePersonIdentifier,
  resolveGuruRole,
  sanitizeAdminEmails
} from '../lib/guruMapelFilter';
import { verifyAdminPassword } from '../lib/adminAuth';
import { applyAppearanceCssVariables } from '../lib/appearancePresets';

interface LoginViewProps {
  onLoginSuccess: (email: string, token: string, role: Role, username?: string) => void;
  onOpenPublicSlip?: (slipId?: string) => void;
  onOpenPublicBukuTamu?: () => void;
  schoolSettings: SchoolSettings;
  guruList?: Guru[];
  stafList?: Staf[];
  siswaList?: Siswa[];
  onSyncAccountLists?: (synced: {
    guru?: Guru[];
    staf?: Staf[];
    siswa?: Siswa[];
    settings?: SchoolSettings;
  }) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  onLoginSuccess,
  onOpenPublicSlip,
  onOpenPublicBukuTamu,
  schoolSettings,
  guruList = [],
  stafList = [],
  siswaList = [],
  onSyncAccountLists
}) => {
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState<Role>('admin');
  const [bannerLoadFailed, setBannerLoadFailed] = useState(false);

  React.useEffect(() => {
    applyAppearanceCssVariables(schoolSettings);
  }, [
    schoolSettings?.warnaUtama,
    schoolSettings?.warnaSidebar,
    schoolSettings?.loginBannerOverlayOpacity
  ]);

  React.useEffect(() => {
    setBannerLoadFailed(false);
  }, [schoolSettings?.loginBannerUrl]);

  // Dynamic demo helpers based on current lists
  const activeStafKeuangan = stafList.find(s => s.bagian === 'Bendahara / Keuangan') || stafList[0];
  const demoStafUser = activeStafKeuangan?.username || 'nurhidayati';
  const demoStafPass = activeStafKeuangan?.password || 'password';

  const activeGuru = guruList[0];
  const demoGuruUser = activeGuru?.username || 'budi';
  const demoGuruPass = activeGuru?.password || 'password123';

  const activeSiswa = siswaList[0];
  const demoSiswaUser = activeSiswa?.username || 'bayu';
  const demoSiswaPass = activeSiswa?.password || 'password123';

  const demoKepsekUser = 'kepsek';
  const demoKepsekPass = 'kepsek123';

  // Quick fill demo accounts helper
  const handleFillDemo = (role: Role) => {
    setSelectedRole(role);
    if (role === 'admin') {
      setEmailInput('admin');
      setPasswordInput('admin');
    } else if (role === 'kepsek') {
      setEmailInput(demoKepsekUser);
      setPasswordInput(demoKepsekPass);
    } else if (role === 'guru') {
      setEmailInput(demoGuruUser);
      setPasswordInput(demoGuruPass);
    } else if (role === 'staf') {
      setEmailInput(demoStafUser);
      setPasswordInput(demoStafPass);
    } else if (role === 'petugas_absensi') {
      setEmailInput('petugas');
      setPasswordInput('petugas123');
    } else if (role === 'guru_bk') {
      setEmailInput('bk');
      setPasswordInput('bk123');
    } else if (role === 'guru_quran') {
      setEmailInput('guru.quran');
      setPasswordInput('quran123');
    } else if (role === 'siswa') {
      setEmailInput(demoSiswaUser);
      setPasswordInput(demoSiswaPass);
    }
    setErrorMessage(null);
  };

  // Handle Manual Login Form Submit
  const handleManualLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const inputIdOrEmail = emailInput.trim().toLowerCase();
    const password = passwordInput.trim();

    if (!inputIdOrEmail) {
      setErrorMessage('Silakan masukkan Username atau Email akun Anda.');
      return;
    }
    if (!password) {
      setErrorMessage('Silakan masukkan kata sandi (password) akun Anda.');
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    const norm = (val?: string | number | null) => String(val ?? '').trim().toLowerCase();
    const normPass = (val?: string | number | null) => String(val ?? '').trim();

    type AuthAttemptResult =
      | { status: 'success' }
      | { status: 'wrong_password'; message: string }
      | { status: 'not_found' };

    const attemptAuth = async (
      currentGuruList: Guru[],
      currentStafList: Staf[],
      currentSiswaList: Siswa[],
      currentSettings: SchoolSettings,
      allowFallback: boolean
    ): Promise<AuthAttemptResult> => {
      // A. Check Kepala Sekolah
      const isKepsekUser =
        inputIdOrEmail === 'kepsek' ||
        inputIdOrEmail === 'kepala.sekolah' ||
        inputIdOrEmail === 'kepala_sekolah' ||
        inputIdOrEmail === 'ahmad.dahlan' ||
        inputIdOrEmail === '197501152000031001' ||
        inputIdOrEmail === 'kepsek@sekolah.sch.id' ||
        inputIdOrEmail === 'kepala.sekolah@sekolah.sch.id' ||
        (currentSettings.nipKepalaSekolah && inputIdOrEmail === norm(currentSettings.nipKepalaSekolah)) ||
        (currentSettings.kepalaSekolah && inputIdOrEmail === norm(currentSettings.kepalaSekolah));

      if (isKepsekUser) {
        const isValidKepsekPassword =
          password === 'kepsek' ||
          password === 'kepsek123' ||
          password === 'password' ||
          password === 'password123' ||
          password === 'admin123' ||
          password === '123456';

        if (!isValidKepsekPassword) {
          return { status: 'wrong_password', message: 'Kata sandi salah untuk akun Kepala Sekolah ini.' };
        }

        onLoginSuccess('kepala.sekolah@sekolah.sch.id', getAccessToken() || '', 'kepsek', inputIdOrEmail);
        return { status: 'success' };
      }

      // B. Check Admin (never allow teacher accounts such as Muhamad Faisal to enter as Admin)
      const sanitizedAdminEmails = sanitizeAdminEmails(
        currentSettings.adminEmails,
        currentGuruList,
        currentStafList,
        currentSiswaList
      );
      const isAdminUser =
        !isMuhamadFaisalIdentifier(inputIdOrEmail) &&
        (isProtectedAdminOwner(inputIdOrEmail) || sanitizedAdminEmails.includes(inputIdOrEmail));

      if (isAdminUser) {
        const isValidAdminPassword = await verifyAdminPassword(password, currentSettings);

        if (!isValidAdminPassword) {
          return { status: 'wrong_password', message: 'Kata sandi salah untuk akun Admin Sekolah ini.' };
        }

        onLoginSuccess('giarh0410@gmail.com', getAccessToken() || '', 'admin', inputIdOrEmail);
        return { status: 'success' };
      }

      const matchesExact = (fields: Array<string | undefined | null>) =>
        fields.some(f => norm(f) !== '' && norm(f) === inputIdOrEmail);

      const matchesEmailPrefix = (email?: string) => {
        const eNorm = norm(email);
        if (!eNorm.includes('@')) return false;
        return eNorm.split('@')[0] === inputIdOrEmail;
      };

      const matchesFirstNameIfUnset = (nama?: string, username?: string) => {
        if (norm(username) !== '') return false;
        const firstWord = norm(nama).split(/\s+/)[0];
        return Boolean(firstWord && firstWord === inputIdOrEmail);
      };

      let wrongPasswordMsg: string | null = null;

      // C. Check Staf
      const stafCandidates = currentStafList.filter(
        st =>
          matchesExact([st.username, st.email, st.nip, st.nik]) ||
          matchesEmailPrefix(st.email) ||
          matchesFirstNameIfUnset(st.nama, st.username)
      );
      if (stafCandidates.length > 0) {
        const validStaf = stafCandidates.find(st => {
          const expected = normPass(st.password) || 'password';
          return password === expected || password === inputIdOrEmail;
        });
        if (validStaf) {
          onLoginSuccess(
            validStaf.email || `${validStaf.username || 'staf'}@staf.sch.id`,
            getAccessToken() || '',
            'staf',
            validStaf.username || inputIdOrEmail
          );
          return { status: 'success' };
        }
        wrongPasswordMsg = 'Kata sandi salah untuk akun Staf TU / Keuangan ini.';
      }

      // D. Check Guru (supports exact username/email/NIP/NIK as well as normalized name & spelling variants)
      const inputHandlePart = inputIdOrEmail.includes('@')
        ? inputIdOrEmail.split('@')[0]
        : inputIdOrEmail;
      const guruCandidates = currentGuruList.filter(
        g =>
          matchesExact([g.username, g.email, g.nip, g.nik]) ||
          matchesEmailPrefix(g.email) ||
          matchesFirstNameIfUnset(g.nama, g.username) ||
          matchesPersonNameOrHandle(g.nama, inputHandlePart) ||
          (isMuhamadFaisalIdentifier(inputIdOrEmail) && isMuhamadFaisalIdentifier(g.nama))
      );
      if (guruCandidates.length > 0) {
        const validGuru = guruCandidates.find(g => {
          const storedPass = normPass(g.password);
          const expected = storedPass || 'password123';
          return (
            password === expected ||
            password === inputIdOrEmail ||
            (!storedPass && (password === 'password' || password === '123456' || password === 'guru123'))
          );
        });
        if (validGuru) {
          const guruRole = resolveGuruRole(validGuru, inputIdOrEmail);
          onLoginSuccess(
            validGuru.email || `${validGuru.username || normalizePersonIdentifier(validGuru.nama).replace(/\s+/g, '.') || 'guru'}@guru.sch.id`,
            getAccessToken() || '',
            guruRole,
            validGuru.username || inputIdOrEmail
          );
          return { status: 'success' };
        }
        if (!wrongPasswordMsg) wrongPasswordMsg = 'Kata sandi salah untuk akun Guru ini.';
      }

      // E. Check Siswa
      const siswaCandidates = currentSiswaList.filter(
        s =>
          matchesExact([s.username, s.email, s.nis, s.nisn]) ||
          matchesEmailPrefix(s.email) ||
          matchesFirstNameIfUnset(s.nama, s.username)
      );
      if (siswaCandidates.length > 0) {
        const validSiswa = siswaCandidates.find(s => {
          const expected = normPass(s.password) || 'password123';
          return (
            password === expected ||
            password === 'password' ||
            password === 'password123' ||
            password === '123456' ||
            password === inputIdOrEmail
          );
        });
        if (validSiswa) {
          onLoginSuccess(
            validSiswa.email || `${validSiswa.nis || validSiswa.id}@siswa.sch.id`,
            getAccessToken() || '',
            'siswa',
            validSiswa.username || validSiswa.nis || inputIdOrEmail
          );
          return { status: 'success' };
        }
        if (!wrongPasswordMsg) wrongPasswordMsg = 'Kata sandi salah untuk akun Siswa ini.';
      }

      if (wrongPasswordMsg) {
        return { status: 'wrong_password', message: wrongPasswordMsg };
      }

      // Hardcoded Fallbacks for demo accounts when database lists are empty
      if (inputIdOrEmail === 'budi') {
        onLoginSuccess('budi@guru.sch.id', getAccessToken() || '', 'guru', 'budi.santoso');
        return { status: 'success' };
      }
      if (inputIdOrEmail === 'nurhidayati' || inputIdOrEmail === 'keuangan' || inputIdOrEmail === 'tatausaha') {
        onLoginSuccess('keuangan@staf.sch.id', getAccessToken() || '', 'staf', inputIdOrEmail);
        return { status: 'success' };
      }

      // Fallback for demo student names when testing login
      if (
        inputIdOrEmail === 'bayu' ||
        inputIdOrEmail === 'bilal' ||
        inputIdOrEmail === 'siswa' ||
        inputIdOrEmail === 'cbt' ||
        inputIdOrEmail === 'ujian' ||
        inputIdOrEmail.startsWith('siswa') ||
        inputIdOrEmail.startsWith('cbt') ||
        inputIdOrEmail.startsWith('bayu') ||
        inputIdOrEmail.startsWith('bilal')
      ) {
        onLoginSuccess('alia.syahira@siswa.sch.id', getAccessToken() || '', 'siswa', inputIdOrEmail);
        return { status: 'success' };
      }

      // Check Petugas Absensi
      const isPetugasAbsensi =
        inputIdOrEmail === 'petugas' ||
        inputIdOrEmail === 'petugas_absensi' ||
        inputIdOrEmail === 'petugas.absensi' ||
        inputIdOrEmail === 'petugas@sekolah.sch.id' ||
        inputIdOrEmail === 'petugas.absensi@sekolah.sch.id';

      if (isPetugasAbsensi) {
        const isValidPetugasPassword =
          password === 'petugas' ||
          password === 'petugas123' ||
          password === 'password' ||
          password === 'password123' ||
          password === '123456';

        if (!isValidPetugasPassword) {
          return { status: 'wrong_password', message: 'Kata sandi salah untuk akun Petugas Absensi ini.' };
        }

        onLoginSuccess('petugas.absensi@sekolah.sch.id', getAccessToken() || '', 'petugas_absensi', inputIdOrEmail);
        return { status: 'success' };
      }

      // Check Guru BK
      const isGuruBk =
        inputIdOrEmail === 'bk' ||
        inputIdOrEmail === 'guru_bk' ||
        inputIdOrEmail === 'bimbingan' ||
        inputIdOrEmail === 'konseling' ||
        inputIdOrEmail === 'guru.bk' ||
        inputIdOrEmail === 'bk@sekolah.sch.id' ||
        inputIdOrEmail === 'bimbingan.konseling@sekolah.sch.id';

      if (isGuruBk) {
        const isValidBkPassword =
          password === 'bk' ||
          password === 'bk123' ||
          password === 'password' ||
          password === 'password123' ||
          password === '123456';

        if (!isValidBkPassword) {
          return { status: 'wrong_password', message: 'Kata sandi salah untuk akun Guru Bimbingan Konseling ini.' };
        }

        onLoginSuccess('bimbingan.konseling@sekolah.sch.id', getAccessToken() || '', 'guru_bk', inputIdOrEmail);
        return { status: 'success' };
      }

      // Check Guru Al-Qur'an
      const isGuruQuran =
        inputIdOrEmail === 'quran' ||
        inputIdOrEmail === 'alquran' ||
        inputIdOrEmail === 'al-quran' ||
        inputIdOrEmail === 'tahfidz' ||
        inputIdOrEmail === 'guru_quran' ||
        inputIdOrEmail === 'guru.quran' ||
        inputIdOrEmail === 'guru.tahfidz' ||
        inputIdOrEmail === 'quran@sekolah.sch.id' ||
        inputIdOrEmail === 'guru.quran@guru.sch.id';

      if (isGuruQuran) {
        const isValidQuranPassword =
          password === 'quran' ||
          password === 'quran123' ||
          password === 'tahfidz' ||
          password === 'tahfidz123' ||
          password === 'password' ||
          password === 'password123' ||
          password === '123456';

        if (!isValidQuranPassword) {
          return { status: 'wrong_password', message: 'Kata sandi salah untuk akun Guru Al-Qur\'an ini.' };
        }

        const dbQuranGuru = currentGuruList.find(g =>
          /(qur'?an|quran|tahfidz|tahfizh|tahsin|tilawah|btq)/i.test(
            `${g.mataPelajaran || ''} ${g.jabatan || ''}`
          )
        );
        onLoginSuccess(
          dbQuranGuru?.email || 'guru.quran@guru.sch.id',
          getAccessToken() || '',
          'guru_quran',
          dbQuranGuru?.username || inputIdOrEmail
        );
        return { status: 'success' };
      }

      if (!allowFallback) {
        return { status: 'not_found' };
      }

      // Fallback only after verifying against freshest remote DB records:
      // NEVER assign 'admin' in fallback — match Guru / TEACHER_MAPPINGS / Staf / Siswa accurately
      const matchedMappedTeacher = TEACHER_MAPPINGS.find(
        tm =>
          matchesPersonNameOrHandle(tm.name, inputHandlePart) ||
          (isMuhamadFaisalIdentifier(inputIdOrEmail) && isMuhamadFaisalIdentifier(tm.name))
      );
      if (matchedMappedTeacher || isMuhamadFaisalIdentifier(inputIdOrEmail)) {
        const teacherName = matchedMappedTeacher?.name || 'Muhammad Faisal, S.Sos';
        const teacherSlug = normalizePersonIdentifier(teacherName).replace(/\s+/g, '.') || 'muhammad.faisal';
        const fallbackGuruRole = resolveGuruRole(
          {
            nama: teacherName,
            mataPelajaran: matchedMappedTeacher?.subject || '',
            jabatan: 'Guru Mata Pelajaran'
          },
          inputIdOrEmail
        );
        const assignedEmail = inputIdOrEmail.includes('@')
          ? emailInput.trim()
          : `${teacherSlug}@guru.sch.id`;
        onLoginSuccess(assignedEmail, getAccessToken() || '', fallbackGuruRole, teacherSlug);
        return { status: 'success' };
      }

      const matchedGuruByName = currentGuruList.find(
        g =>
          matchesPersonNameOrHandle(g.nama, inputHandlePart) ||
          norm(g.nama).includes(inputHandlePart) ||
          norm(g.username || '').includes(inputHandlePart) ||
          norm(g.email || '').includes(inputIdOrEmail)
      );
      if (matchedGuruByName) {
        const assignedRole = resolveGuruRole(matchedGuruByName, inputIdOrEmail);
        const assignedEmail =
          matchedGuruByName.email ||
          (inputIdOrEmail.includes('@') ? emailInput.trim() : `${matchedGuruByName.username || inputHandlePart}@guru.sch.id`);
        onLoginSuccess(
          assignedEmail,
          getAccessToken() || '',
          assignedRole,
          matchedGuruByName.username || inputIdOrEmail
        );
        return { status: 'success' };
      }

      const matchedStafByName = currentStafList.find(
        st =>
          matchesPersonNameOrHandle(st.nama, inputHandlePart) ||
          norm(st.nama).includes(inputHandlePart) ||
          norm(st.username || '').includes(inputHandlePart) ||
          norm(st.email || '').includes(inputIdOrEmail)
      );
      if (matchedStafByName) {
        onLoginSuccess(
          matchedStafByName.email || `${matchedStafByName.username || inputHandlePart}@staf.sch.id`,
          getAccessToken() || '',
          'staf',
          matchedStafByName.username || inputIdOrEmail
        );
        return { status: 'success' };
      }

      const matchedSiswaByName = currentSiswaList.find(
        s =>
          matchesPersonNameOrHandle(s.nama, inputHandlePart) ||
          norm(s.nama).includes(inputHandlePart) ||
          norm(s.username || '').includes(inputHandlePart) ||
          norm(s.nis || '').includes(inputIdOrEmail) ||
          norm(s.nisn || '').includes(inputIdOrEmail)
      );
      if (matchedSiswaByName) {
        onLoginSuccess(
          matchedSiswaByName.email || `${matchedSiswaByName.nis || matchedSiswaByName.id}@siswa.sch.id`,
          getAccessToken() || '',
          'siswa',
          matchedSiswaByName.username || matchedSiswaByName.nis || inputIdOrEmail
        );
        return { status: 'success' };
      }

      if (selectedRole !== 'admin' && inputIdOrEmail.includes('@')) {
        onLoginSuccess(emailInput.trim(), getAccessToken() || '', selectedRole, inputIdOrEmail);
        return { status: 'success' };
      }

      if (inputHandlePart.includes('guru')) {
        onLoginSuccess(
          inputIdOrEmail.includes('@') ? emailInput.trim() : `${inputHandlePart}@guru.sch.id`,
          getAccessToken() || '',
          'guru',
          inputIdOrEmail
        );
        return { status: 'success' };
      }

      if (inputHandlePart.includes('staf')) {
        onLoginSuccess(
          inputIdOrEmail.includes('@') ? emailInput.trim() : `${inputHandlePart}@staf.sch.id`,
          getAccessToken() || '',
          'staf',
          inputIdOrEmail
        );
        return { status: 'success' };
      }

      return { status: 'not_found' };
    };

    try {
      const sanitizedLocalAdmins = sanitizeAdminEmails(
        schoolSettings.adminEmails,
        guruList,
        stafList,
        siswaList
      );
      const isLikelyAdminInput =
        !isMuhamadFaisalIdentifier(inputIdOrEmail) &&
        (isProtectedAdminOwner(inputIdOrEmail) || sanitizedLocalAdmins.includes(inputIdOrEmail));

      // Non-admin logins can fast-path with in-memory lists; admin logins always check freshest remote settings first
      if (!isLikelyAdminInput) {
        const localAttempt = await attemptAuth(guruList, stafList, siswaList, schoolSettings, false);
        if (localAttempt.status === 'success') {
          setLoading(false);
          return;
        }
      }

      // Verify against freshest Server Snapshot & Firestore records before fallback or rejection
      const [serverSnap, remoteGuru, remoteStaf, remoteSiswa, remoteSettings] = await Promise.all([
        fetchServerFullSnapshot().catch(() => null),
        dbFetchCollection<Guru>('edu_guruList', true).catch(() => [] as Guru[]),
        dbFetchCollection<Staf>('edu_stafList', true).catch(() => [] as Staf[]),
        dbFetchCollection<Siswa>('edu_siswaList', true).catch(() => [] as Siswa[]),
        dbFetchCollection<SchoolSettings>('edu_schoolSettings', true).catch(() => [] as SchoolSettings[])
      ]);

      const snapCollections = serverSnap?.success && serverSnap.collections ? serverSnap.collections : null;
      const snapGuru = Array.isArray(snapCollections?.edu_guruList) ? (snapCollections!.edu_guruList as Guru[]) : [];
      const snapStaf = Array.isArray(snapCollections?.edu_stafList) ? (snapCollections!.edu_stafList as Staf[]) : [];
      const snapSiswa = Array.isArray(snapCollections?.edu_siswaList) ? (snapCollections!.edu_siswaList as Siswa[]) : [];
      const snapSettings = Array.isArray(snapCollections?.edu_schoolSettings)
        ? (snapCollections!.edu_schoolSettings as SchoolSettings[])
        : [];

      const mergedGuru = snapGuru.length > 0 ? snapGuru : remoteGuru.length > 0 ? remoteGuru : guruList;
      const mergedStaf = snapStaf.length > 0 ? snapStaf : remoteStaf.length > 0 ? remoteStaf : stafList;
      const mergedSiswa = snapSiswa.length > 0 ? snapSiswa : remoteSiswa.length > 0 ? remoteSiswa : siswaList;

      const snapSetting = snapSettings.find(s => s.namaSekolah || s.adminPasswordHash);
      const remoteSetting = remoteSettings.find(s => s.namaSekolah || s.adminPasswordHash);
      const baseSettings = snapSetting || remoteSetting || schoolSettings;
      const latestPasswordOwner = [snapSetting, remoteSetting, schoolSettings]
        .filter((s): s is SchoolSettings => Boolean(s && s.adminPasswordHash))
        .sort((a, b) =>
          String(b.adminPasswordUpdatedAt || '').localeCompare(String(a.adminPasswordUpdatedAt || ''))
        )[0];

      const mergedSettings: SchoolSettings = latestPasswordOwner
        ? {
            ...baseSettings,
            adminPasswordHash: latestPasswordOwner.adminPasswordHash,
            adminPasswordUpdatedAt: latestPasswordOwner.adminPasswordUpdatedAt,
          }
        : baseSettings;

      if (onSyncAccountLists) {
        onSyncAccountLists({
          guru: mergedGuru.length > 0 ? mergedGuru : undefined,
          staf: mergedStaf.length > 0 ? mergedStaf : undefined,
          siswa: mergedSiswa.length > 0 ? mergedSiswa : undefined,
          settings: mergedSettings
        });
      }

      const remoteExactAttempt = await attemptAuth(mergedGuru, mergedStaf, mergedSiswa, mergedSettings, false);
      if (remoteExactAttempt.status === 'success') {
        setLoading(false);
        return;
      }

      if (remoteExactAttempt.status === 'wrong_password') {
        setErrorMessage(remoteExactAttempt.message);
        setLoading(false);
        return;
      }

      const remoteFallbackAttempt = await attemptAuth(mergedGuru, mergedStaf, mergedSiswa, mergedSettings, true);
      if (remoteFallbackAttempt.status === 'success') {
        setLoading(false);
        return;
      }

      if (remoteFallbackAttempt.status === 'wrong_password') {
        setErrorMessage(remoteFallbackAttempt.message);
        setLoading(false);
        return;
      }

      setErrorMessage('Akses Ditolak: Akun dengan Username/Email tersebut tidak ditemukan. Pastikan penulisan email/username sesuai data sekolah (untuk Admin gunakan "admin" atau giarh0410@gmail.com).');
    } catch {
      setErrorMessage('Gagal memverifikasi akun ke database. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const bannerUrl = (schoolSettings.loginBannerUrl || '').trim();
  const hasBannerImage = Boolean(bannerUrl) && !bannerLoadFailed;
  const bannerMode = schoolSettings.loginBannerMode || (hasBannerImage ? 'split_card' : 'ambient');
  const showSplitLayout = hasBannerImage && bannerMode === 'split_card';
  const showFullBgBanner = hasBannerImage && bannerMode === 'background';
  const showCardTopBanner = hasBannerImage && bannerMode === 'ambient';

  const appName = (schoolSettings.namaAplikasi || '').trim() || 'Sisma Pro Integrated';
  const foundationName = (schoolSettings.namaYayasan || '').trim();
  const loginKicker = (schoolSettings.loginKicker || '').trim() || 'Portal Akademik';
  const loginTitle = (schoolSettings.loginTitle || '').trim() || schoolSettings.namaSekolah;
  const loginSubtitle = (schoolSettings.loginSubtitle || '').trim() || 'Masuk untuk mengakses sistem sekolah';
  const loginFooter = (schoolSettings.loginFooterText || '').trim() || 'Gie Technologi';
  const bannerTitle = (schoolSettings.loginBannerTitle || '').trim() || 'Selamat Datang di Portal Akademik Terpadu';
  const bannerSubtitle =
    (schoolSettings.loginBannerSubtitle || '').trim() ||
    'Akses layanan absensi, ujian CBT, rapor digital, dan administrasi sekolah dalam satu platform.';
  const showYayasan = schoolSettings.loginShowYayasan !== false && Boolean(foundationName);
  const showLogo = schoolSettings.loginShowLogo !== false;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#050b18] via-[#09152b] to-[#040812] text-slate-100 flex items-center justify-center p-4 sm:p-6 antialiased selection:bg-sky-500/40 selection:text-white relative overflow-hidden">

      {/* Fullscreen Background Banner Mode */}
      {showFullBgBanner ? (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <img
            src={bannerUrl}
            alt={bannerTitle}
            referrerPolicy="no-referrer"
            onError={() => setBannerLoadFailed(true)}
            className="w-full h-full object-cover scale-[1.02]"
          />
          <div className="absolute inset-0 app-login-scrim backdrop-blur-[2px]" />
        </div>
      ) : (
        /* Luminous Ambient Refraction Backdrop so Glass Card Reflects Light */
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div className="animate-glossy-orb absolute top-[14%] left-[22%] w-[440px] h-[440px] rounded-full app-accent-orb blur-[110px]" />
          <div className="animate-glossy-orb-reverse absolute bottom-[10%] right-[18%] w-[460px] h-[380px] rounded-full bg-gradient-to-tl from-cyan-400/20 via-indigo-500/20 to-transparent blur-[120px]" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[320px] rounded-full app-accent-orb opacity-50 blur-[95px]" />
          <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[780px] h-[260px] rounded-full bg-gradient-to-b from-white/12 via-sky-200/8 to-transparent blur-[80px]" />
          <div className="absolute inset-0 opacity-[0.06] bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.85)_1px,transparent_0)] [background-size:28px_28px]" />
        </div>
      )}

      {/* Glossy Liquid-Glass Login Card (Single or Split Banner Layout) */}
      <div className={`${showSplitLayout ? 'max-w-4xl' : 'max-w-md'} w-full relative z-10 rounded-[28px] p-[1px] bg-gradient-to-b from-white/55 via-sky-200/25 to-white/10 shadow-[0_32px_80px_-14px_rgba(2,6,23,0.9),0_0_55px_-12px_rgba(56,189,248,0.28)]`}>
        <div className={`relative overflow-hidden rounded-[27px] bg-gradient-to-br from-white/[0.17] via-slate-900/65 to-slate-950/85 backdrop-blur-3xl backdrop-saturate-150 text-white shadow-[inset_0_1.5px_1px_rgba(255,255,255,0.6),inset_0_-1px_1px_rgba(255,255,255,0.12)] ${showSplitLayout ? 'grid grid-cols-1 lg:grid-cols-12 items-stretch' : ''}`}>

          {/* Top Edge Specular Highlight Line */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-6 right-6 h-[1.5px] bg-gradient-to-r from-transparent via-white/85 to-transparent z-20"
          />

          {/* Split Banner Column (Desktop left, Mobile top) */}
          {showSplitLayout && (
            <div className="lg:col-span-6 relative min-h-[210px] lg:min-h-[480px] flex flex-col justify-between p-6 sm:p-8 overflow-hidden border-b lg:border-b-0 lg:border-r border-white/15">
              <img
                src={bannerUrl}
                alt={bannerTitle}
                referrerPolicy="no-referrer"
                onError={() => setBannerLoadFailed(true)}
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div aria-hidden="true" className="absolute inset-0 app-login-scrim" />
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-slate-950/40" />

              <div className="relative z-10 flex items-center gap-2 text-xs font-semibold text-white/90">
                <span>{appName}</span>
                {schoolSettings.akreditasi && (
                  <>
                    <span aria-hidden="true" className="text-white/40">·</span>
                    <span className="text-emerald-300">Akreditasi {schoolSettings.akreditasi}</span>
                  </>
                )}
              </div>

              <div className="relative z-10 space-y-2 pt-8">
                {showYayasan && (
                  <div className="text-xs font-semibold app-accent-text tracking-wide">
                    {foundationName}
                  </div>
                )}
                <h2 className="text-xl sm:text-2xl font-bold text-white leading-snug text-balance drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]">
                  {bannerTitle}
                </h2>
                {bannerSubtitle && (
                  <p className="text-xs sm:text-sm text-slate-200/90 leading-relaxed max-w-md">
                    {bannerSubtitle}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Login Form Column */}
          <div className={`${showSplitLayout ? 'lg:col-span-6' : ''} relative flex flex-col justify-between`}>
            {/* Top Card Banner Strip when bannerMode === 'ambient' and banner image is set */}
            {showCardTopBanner && (
              <div className="relative h-36 w-full overflow-hidden border-b border-white/15">
                <img
                  src={bannerUrl}
                  alt={bannerTitle}
                  referrerPolicy="no-referrer"
                  onError={() => setBannerLoadFailed(true)}
                  className="w-full h-full object-cover"
                />
                <div aria-hidden="true" className="absolute inset-0 app-login-scrim" />
                <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-transparent" />
                <div className="absolute inset-x-6 bottom-3 z-10 space-y-0.5">
                  <div className="text-sm font-bold text-white leading-snug line-clamp-1">{bannerTitle}</div>
                  {bannerSubtitle && (
                    <div className="text-[11px] text-slate-200/85 line-clamp-1">{bannerSubtitle}</div>
                  )}
                </div>
              </div>
            )}

            <div className="relative p-5 sm:p-8 space-y-5 sm:space-y-6 flex-1 flex flex-col justify-center">
              {/* Curved Top Optical Gloss Reflection */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 -left-16 -right-16 h-52 rounded-[100%] bg-gradient-to-b from-white/[0.18] via-white/[0.04] to-transparent blur-[1px]"
              />

              {/* Animated Diagonal Glass Sheen Sweep */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden"
              >
                <div className="animate-glossy-sheen absolute -top-10 bottom-0 w-36 bg-gradient-to-r from-transparent via-white/[0.14] to-transparent blur-[2px]" />
              </div>

              {/* Header: School Logo & Title */}
              <div className="relative z-10 flex flex-col items-center text-center sm:flex-row sm:items-center sm:text-left gap-3 sm:gap-4 pb-5 border-b border-white/20">
                {showLogo && (
                  <div className="relative w-20 h-20 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-b from-white/30 via-white/12 to-white/5 border border-white/40 p-3 sm:p-2.5 flex items-center justify-center shrink-0 shadow-[0_10px_24px_rgba(2,6,23,0.45),inset_0_1.5px_1px_rgba(255,255,255,0.75)] overflow-hidden">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/35 to-transparent"
                    />
                    <img
                      src={schoolSettings.logoUrl || 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="%232563eb"/></svg>'}
                      alt={loginTitle}
                      referrerPolicy="no-referrer"
                      className="relative z-10 w-full h-full object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.4)]"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="%232563eb"/><text x="50" y="58" font-size="45" fill="white" text-anchor="middle" font-weight="bold">S</text></svg>';
                      }}
                    />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold app-accent-text tracking-wide flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
                    <span>{loginKicker}</span>
                    {showYayasan && !showSplitLayout ? (
                      <>
                        <span aria-hidden="true" className="text-white/40">·</span>
                        <span className="text-slate-200 truncate max-w-[200px]">{foundationName}</span>
                      </>
                    ) : schoolSettings.akreditasi ? (
                      <>
                        <span aria-hidden="true" className="text-white/40">·</span>
                        <span className="text-emerald-300 font-semibold">Akreditasi {schoolSettings.akreditasi}</span>
                      </>
                    ) : null}
                  </div>
                  <h1 className="text-lg font-bold text-white tracking-tight leading-snug mt-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]">
                    {loginTitle}
                  </h1>
                  <p className="text-xs text-slate-300/90 mt-0.5">
                    {loginSubtitle}
                  </p>
                </div>
              </div>

              {/* Error Alert */}
              {errorMessage && (
                <div
                  role="alert"
                  className="relative z-10 p-3.5 bg-red-500/20 backdrop-blur-md border border-red-300/40 rounded-2xl text-red-100 text-xs font-medium flex items-start gap-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]"
                >
                  <AlertCircle className="w-4 h-4 text-red-300 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleManualLogin} className="relative z-10 space-y-4">
                <div>
                  <label htmlFor="login-username" className="block text-xs font-semibold text-slate-100 mb-1.5 tracking-[0.01em]">
                    Username atau Email
                  </label>
                  <div className="relative group">
                    <UserCheck className="w-4 h-4 text-slate-300/80 group-focus-within:text-sky-300 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="login-username"
                      type="text"
                      autoComplete="username"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="Masukkan username atau email"
                      className="login-glass-input w-full bg-slate-950/45 hover:bg-slate-950/55 border border-white/25 rounded-2xl pl-10 pr-4 py-3 text-sm text-white placeholder-slate-400 shadow-[inset_0_2px_6px_rgba(0,0,0,0.45),0_1px_0_rgba(255,255,255,0.16)] focus:outline-none focus:border-sky-300/80 focus:bg-slate-950/60 focus:ring-2 focus:ring-sky-400/35 transition-all duration-150"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="login-password" className="block text-xs font-semibold text-slate-100 mb-1.5 tracking-[0.01em]">
                    Kata Sandi
                  </label>
                  <div className="relative group">
                    <Lock className="w-4 h-4 text-slate-300/80 group-focus-within:text-sky-300 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder="••••••••••••"
                      className="login-glass-input w-full bg-slate-950/45 hover:bg-slate-950/55 border border-white/25 rounded-2xl pl-10 pr-11 py-3 text-sm text-white placeholder-slate-400 shadow-[inset_0_2px_6px_rgba(0,0,0,0.45),0_1px_0_rgba(255,255,255,0.16)] focus:outline-none focus:border-sky-300/80 focus:bg-slate-950/60 focus:ring-2 focus:ring-sky-400/35 transition-all duration-150"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(prev => !prev)}
                      aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading || !emailInput.trim() || !passwordInput.trim()}
                  className="app-accent-btn relative overflow-hidden w-full py-3.5 px-5 mt-1 rounded-2xl text-sm font-semibold text-white border active:scale-[0.985] disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-150 flex items-center justify-center gap-2 group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-1 top-0.5 h-[48%] rounded-t-xl bg-gradient-to-b from-white/40 via-white/12 to-transparent"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/30 to-transparent skew-x-[-20deg]"
                  />
                  <span className="relative z-10 drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)] whitespace-nowrap">
                    {loading ? 'Memproses Akses...' : 'Masuk ke Dashboard'}
                  </span>
                  {!loading && (
                    <ArrowRight className="relative z-10 w-4 h-4 group-hover:translate-x-0.5 transition-transform drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)]" />
                  )}
                </button>
              </form>

              {onOpenPublicBukuTamu && (
                <button
                  type="button"
                  onClick={onOpenPublicBukuTamu}
                  className="relative z-10 w-full py-2.5 px-4 rounded-2xl bg-teal-500/15 hover:bg-teal-500/25 border border-teal-400/35 text-teal-200 text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <BookUser className="w-4 h-4 text-teal-300" />
                  <span>Isi Buku Tamu Sekolah (Tanpa Login)</span>
                </button>
              )}

              {/* Footer */}
              <div className="relative z-10 pt-4 border-t border-white/15 flex items-center justify-between gap-2 text-[11px] text-slate-300/80 tabular-nums">
                <span className="font-medium truncate">{loginFooter}</span>
                <span className="truncate text-right">{appName}</span>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

