import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  Eye,
  Filter,
  Grid,
  HelpCircle,
  KeyRound,
  LayoutList,
  Lock,
  MapPin,
  MessageSquare,
  MonitorCheck,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  StopCircle,
  Trash2,
  Unlock,
  UserCheck,
  UserX,
  Users,
  Wifi,
  WifiOff,
  X
} from 'lucide-react';
import {
  BankSoal,
  CbtExamSettings,
  CbtSesiAktif,
  CbtSubTab,
  HasilUjian,
  Siswa,
  StatusSesiCbt
} from '../../types/school';
import { isFirestoreQuotaError } from '../../lib/firebase';
import {
  dbFetchCollection,
  dbSubscribeCollection
} from '../../lib/firebaseSync';
import {
  CBT_MONITOR_CHANNEL_NAME,
  CBT_SESI_AKTIF_STORAGE_KEY,
  deleteCbtLiveSessionRecord,
  fetchAllCbtLiveSessions,
  mergeCbtSesiLists,
  publishCbtLiveSessionRecord,
  readLocalCbtSesiList
} from '../../lib/cbtLiveSync';
import { safeSetStorageJson } from '../../utils/safeStorage';
import type { DenahRuangItem } from './DenahRuangUjian';

export { CBT_SESI_AKTIF_STORAGE_KEY, CBT_MONITOR_CHANNEL_NAME };

interface MonitoringUjianCbtProps {
  siswaList: Siswa[];
  bankSoalList: BankSoal[];
  hasilUjianList: HasilUjian[];
  availableKelasList: string[];
  availableMapelList: string[];
  cbtSettings?: CbtExamSettings;
  showToast: (msg: string, type?: 'success' | 'error') => void;
  onNavigateSubTab?: (subTab: CbtSubTab) => void;
  onOpenKoreksiHasil?: (hasilId: string) => void;
}

type ViewMode = 'tabel' | 'grid' | 'belum_mulai';

function getSessionTimestampMs(sesi?: Partial<CbtSesiAktif> | null): number {
  if (!sesi) return 0;
  const ts = new Date(sesi.updatedAt || sesi.lastHeartbeat || 0).getTime();
  return Number.isNaN(ts) ? 0 : ts;
}

function formatRemainingTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatClock(iso?: string): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function hasActiveWarning(sesi: CbtSesiAktif): boolean {
  return (
    sesi.status === 'Peringatan Pelanggaran' ||
    (sesi.pelanggaranCount > 0 && sesi.status !== 'Selesai' && sesi.status !== 'Dikunci Pengawas')
  );
}

export const MonitoringUjianCbt: React.FC<MonitoringUjianCbtProps> = ({
  siswaList,
  bankSoalList,
  hasilUjianList,
  availableKelasList,
  availableMapelList,
  cbtSettings,
  showToast,
  onNavigateSubTab,
  onOpenKoreksiHasil
}) => {
  const [sesiList, setSesiList] = useState<CbtSesiAktif[]>(() => readLocalCbtSesiList());
  const [denahRuangList, setDenahRuangList] = useState<DenahRuangItem[]>(() => {
    try {
      const raw = localStorage.getItem('edu_denahRuangList');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [viewMode, setViewMode] = useState<ViewMode>('tabel');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMapel, setFilterMapel] = useState('Semua');
  const [filterPaketId, setFilterPaketId] = useState('Semua');
  const [filterKelas, setFilterKelas] = useState('Semua');
  const [filterRuang, setFilterRuang] = useState('Semua');
  const [filterStatus, setFilterStatus] = useState<'Semua' | StatusSesiCbt>('Semua');
  const [selectedSesiId, setSelectedSesiId] = useState<string | null>(null);
  const [pesanInput, setPesanInput] = useState('');
  const [showBroadcastBar, setShowBroadcastBar] = useState(false);
  const [broadcastInput, setBroadcastInput] = useState('');
  const [confirmAction, setConfirmAction] = useState<{
    sesiId: string;
    type: 'kunci' | 'lanjut' | 'reset_pelanggaran' | 'paksa_submit' | 'hapus';
  } | null>(null);
  const [bulkConfirmType, setBulkConfirmType] = useState<
    null | 'kunci_semua' | 'buka_semua' | 'bersihkan_selesai'
  >(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isBulkBusy, setIsBulkBusy] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>(() => new Date().toISOString());
  const [syncWarning, setSyncWarning] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const deletedIdsRef = useRef<Set<string>>(new Set());

  // Live 1-second clock tick for smooth countdown estimation & idle connection detection
  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Load denah ruang for room assignment mapping
  useEffect(() => {
    let active = true;
    dbFetchCollection<DenahRuangItem>('edu_denahRuangList')
      .then(items => {
        if (active && items.length > 0) {
          setDenahRuangList(items);
          safeSetStorageJson('edu_denahRuangList', items);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Subscribe to real-time Firestore collection + BroadcastChannel + StorageEvent + 6s multi-source poll
  useEffect(() => {
    const applyRemoteSessions = (remoteItems: CbtSesiAktif[]) => {
      const cleanRemote = remoteItems.filter(r => r?.id && !deletedIdsRef.current.has(r.id));
      const remoteIds = new Set(cleanRemote.map(r => r.id));
      const cutoff = Date.now() - 20_000;

      setSesiList(prev => {
        const recentInFlight = prev.filter(p => {
          if (!p?.id || deletedIdsRef.current.has(p.id) || remoteIds.has(p.id)) return false;
          const ts = getSessionTimestampMs(p);
          return ts > 0 && ts >= cutoff;
        });
        const merged = mergeCbtSesiLists(cleanRemote, recentInFlight);
        safeSetStorageJson(CBT_SESI_AKTIF_STORAGE_KEY, merged);
        return merged;
      });
      setSyncWarning(null);
      setLastSyncedAt(new Date().toISOString());
    };

    const fetchServerNow = async () => {
      const result = await fetchAllCbtLiveSessions();
      if (result.ok) {
        applyRemoteSessions(result.items);
        return;
      }

      if (isFirestoreQuotaError(result.quotaError)) {
        setSyncWarning('Kuota baca/tulis Firestore tercapai hari ini.');
      } else {
        setSyncWarning('Koneksi real-time ke server terganggu, mencoba ulang...');
      }
    };

    const unsubscribe = dbSubscribeCollection<CbtSesiAktif>(
      'edu_cbtSesiAktifList',
      applyRemoteSessions,
      err => {
        setSyncWarning(
          isFirestoreQuotaError(err)
            ? 'Kuota Firestore tercapai.'
            : 'Listener real-time terputus, beralih ke polling server otomatis.'
        );
      }
    );

    fetchServerNow();
    const pollTimer = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      fetchServerNow();
    }, 6_000);

    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel(CBT_MONITOR_CHANNEL_NAME);
      bc.onmessage = event => {
        const data = event.data;
        if (!data || typeof data !== 'object') return;
        if (data.type === 'SESI_UPSERT' && data.payload) {
          const incoming = data.payload as CbtSesiAktif;
          deletedIdsRef.current.delete(incoming.id);
          setSesiList(prev => {
            const merged = mergeCbtSesiLists([incoming], prev);
            safeSetStorageJson(CBT_SESI_AKTIF_STORAGE_KEY, merged);
            return merged;
          });
          setLastSyncedAt(new Date().toISOString());
        } else if (data.type === 'SESI_DELETE' && data.sesiId) {
          deletedIdsRef.current.add(data.sesiId);
          setSesiList(prev => {
            const next = prev.filter(item => item.id !== data.sesiId);
            safeSetStorageJson(CBT_SESI_AKTIF_STORAGE_KEY, next);
            return next;
          });
        }
      };
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key === CBT_SESI_AKTIF_STORAGE_KEY) {
        setSesiList(readLocalCbtSesiList());
      }
    };
    window.addEventListener('storage', onStorage);

    return () => {
      unsubscribe();
      clearInterval(pollTimer);
      if (bc) bc.close();
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    try {
      const result = await fetchAllCbtLiveSessions();
      const cleanRemote = result.items.filter(r => r?.id && !deletedIdsRef.current.has(r.id));
      const local = readLocalCbtSesiList().filter(l => l?.id && !deletedIdsRef.current.has(l.id));
      const merged = cleanRemote.length > 0 ? mergeCbtSesiLists(cleanRemote, local) : local;
      setSesiList(merged);
      safeSetStorageJson(CBT_SESI_AKTIF_STORAGE_KEY, merged);
      setSyncWarning(null);
      setLastSyncedAt(new Date().toISOString());
      showToast('Data monitoring live berhasil disinkronkan.');
    } catch {
      setSyncWarning('Gagal menyegarkan data dari server.');
      showToast('Gagal menyegarkan data monitoring.', 'error');
    } finally {
      setIsRefreshing(false);
    }
  };

  // Map student ID / NIS / name to room name from DenahRuangUjian
  const studentRoomMap = useMemo(() => {
    const map = new Map<string, string>();
    denahRuangList.forEach(ruang => {
      const namaRuang = ruang.namaRuang || ruang.id;
      (ruang.kursiList || []).forEach(kursi => {
        if (kursi.siswaId) map.set(kursi.siswaId, namaRuang);
        if (kursi.namaSiswa) map.set(kursi.namaSiswa.trim().toLowerCase(), namaRuang);
      });
    });
    return map;
  }, [denahRuangList]);

  const siswaById = useMemo(() => {
    const map = new Map<string, Siswa>();
    siswaList.forEach(s => map.set(s.id, s));
    return map;
  }, [siswaList]);

  const resolveRuang = (sesi: CbtSesiAktif): string => {
    if (sesi.ruang && sesi.ruang.trim() && sesi.ruang !== '-') return sesi.ruang;
    return (
      studentRoomMap.get(sesi.siswaId) ||
      studentRoomMap.get((sesi.siswaNama || '').trim().toLowerCase()) ||
      '-'
    );
  };

  const resolveLiveRemainingSeconds = (sesi: CbtSesiAktif): number => {
    if (sesi.status === 'Selesai' || sesi.status === 'Dikunci Pengawas') {
      return Math.max(0, sesi.sisaDetik);
    }
    const hbTime = new Date(sesi.lastHeartbeat || sesi.updatedAt || 0).getTime();
    if (Number.isNaN(hbTime) || hbTime <= 0) return Math.max(0, sesi.sisaDetik);
    const elapsedSinceHeartbeat = Math.max(0, Math.floor((nowMs - hbTime) / 1000));
    const cappedDrift = Math.min(elapsedSinceHeartbeat, 90);
    return Math.max(0, sesi.sisaDetik - cappedDrift);
  };

  const isConnectionStale = (sesi: CbtSesiAktif): boolean => {
    if (sesi.status === 'Selesai') return false;
    const hbTime = new Date(sesi.lastHeartbeat || sesi.updatedAt || 0).getTime();
    if (Number.isNaN(hbTime) || hbTime <= 0) return true;
    return nowMs - hbTime > 65000;
  };

  // Deduplicate standby login rows when the same student already has an active exam session (or a newer Selesai session)
  const visibleSesiList = useMemo(() => {
    const activeExamStudents = new Set<string>();
    const latestFinishedByStudent = new Map<string, number>();

    sesiList.forEach(s => {
      if (!s?.siswaId) return;
      if (s.status === 'Mengerjakan' || s.status === 'Peringatan Pelanggaran' || s.status === 'Dikunci Pengawas') {
        activeExamStudents.add(s.siswaId);
      } else if (s.status === 'Selesai') {
        const ts = getSessionTimestampMs(s);
        const prevTs = latestFinishedByStudent.get(s.siswaId) || 0;
        if (ts > prevTs) latestFinishedByStudent.set(s.siswaId, ts);
      }
    });

    return sesiList.filter(s => {
      if (s.status !== 'Login / Siap Ujian') return true;
      if (activeExamStudents.has(s.siswaId)) return false;
      const finishedTs = latestFinishedByStudent.get(s.siswaId) || 0;
      const loginTs = getSessionTimestampMs(s);
      if (finishedTs > loginTs) return false;
      return true;
    });
  }, [sesiList]);

  const ruangOptions = useMemo(() => {
    const set = new Set<string>();
    denahRuangList.forEach(r => {
      if (r.namaRuang) set.add(r.namaRuang);
    });
    visibleSesiList.forEach(s => {
      const r = resolveRuang(s);
      if (r && r !== '-') set.add(r);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'id', { numeric: true }));
  }, [denahRuangList, visibleSesiList, studentRoomMap]);

  const mapelOptions = useMemo(() => {
    const set = new Set<string>(availableMapelList);
    visibleSesiList.forEach(s => {
      if (s.mataPelajaran && s.mataPelajaran !== 'Siap Ujian') set.add(s.mataPelajaran);
    });
    return Array.from(set).filter(Boolean).sort();
  }, [availableMapelList, visibleSesiList]);

  const kelasOptions = useMemo(() => {
    const set = new Set<string>(availableKelasList);
    visibleSesiList.forEach(s => {
      if (s.kelas && s.kelas !== '-') set.add(s.kelas);
    });
    return Array.from(set).filter(Boolean).sort((a, b) => a.localeCompare(b, 'id', { numeric: true }));
  }, [availableKelasList, visibleSesiList]);

  const paketOptions = useMemo(() => {
    const byId = new Map<string, { id: string; judul: string; mataPelajaran: string }>();
    bankSoalList.forEach(b => {
      byId.set(b.id, { id: b.id, judul: b.judul, mataPelajaran: b.mataPelajaran });
    });
    visibleSesiList.forEach(s => {
      if (s.ujianId && s.ujianId !== 'lobby_login' && !byId.has(s.ujianId)) {
        byId.set(s.ujianId, {
          id: s.ujianId,
          judul: s.judulUjian || s.ujianId,
          mataPelajaran: s.mataPelajaran || '-'
        });
      }
    });
    return Array.from(byId.values()).filter(
      b => filterMapel === 'Semua' || b.mataPelajaran === filterMapel
    );
  }, [bankSoalList, visibleSesiList, filterMapel]);

  // Scoped sesiList (search + mapel + paket + kelas + ruang), shared by BOTH KPI cards and table/grid
  const scopedSesiList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visibleSesiList.filter(s => {
      const ruang = resolveRuang(s);
      if (filterMapel !== 'Semua' && s.mataPelajaran !== filterMapel) return false;
      if (filterPaketId !== 'Semua' && s.ujianId !== filterPaketId) return false;
      if (filterKelas !== 'Semua' && s.kelas !== filterKelas) return false;
      if (filterRuang !== 'Semua' && ruang !== filterRuang) return false;
      if (q) {
        const hay = `${s.siswaNama} ${s.nis} ${s.kelas} ${s.mataPelajaran} ${s.judulUjian} ${ruang}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [visibleSesiList, searchQuery, filterMapel, filterPaketId, filterKelas, filterRuang, studentRoomMap]);

  // Enrich with status filter (keeping Peringatan Pelanggaran synchronized with KPI card logic)
  const filteredSesiList = useMemo(() => {
    if (filterStatus === 'Semua') return scopedSesiList;
    if (filterStatus === 'Peringatan Pelanggaran') {
      return scopedSesiList.filter(hasActiveWarning);
    }
    return scopedSesiList.filter(s => s.status === filterStatus);
  }, [scopedSesiList, filterStatus]);

  // Lookup matching HasilUjian by ujianId + siswaId or NIS for Koreksi shortcut
  const matchingHasilBySesiId = useMemo(() => {
    const map = new Map<string, HasilUjian>();
    visibleSesiList.forEach(sesi => {
      if (sesi.status === 'Login / Siap Ujian') return;
      const match = hasilUjianList.find(
        h =>
          h.ujianId === sesi.ujianId &&
          (h.siswaId === sesi.siswaId ||
            (sesi.nis && sesi.nis !== '-' && h.nis === sesi.nis))
      );
      if (match) map.set(sesi.id, match);
    });
    return map;
  }, [visibleSesiList, hasilUjianList]);

  // Students who have NOT logged in / started (checked against active sessions & submitted HasilUjian)
  const belumMulaiSiswaList = useMemo(() => {
    const activeIds = new Set<string>();
    const activeNis = new Set<string>();
    visibleSesiList.forEach(s => {
      if (filterPaketId !== 'Semua' && s.ujianId !== filterPaketId) return;
      if (filterMapel !== 'Semua' && s.mataPelajaran !== filterMapel) return;
      if (s.siswaId) activeIds.add(s.siswaId);
      if (s.nis && s.nis !== '-') activeNis.add(s.nis.trim());
    });
    hasilUjianList.forEach(h => {
      if (filterPaketId !== 'Semua' && h.ujianId !== filterPaketId) return;
      if (filterMapel !== 'Semua' && h.mataPelajaran && h.mataPelajaran !== filterMapel) return;
      if (h.siswaId) activeIds.add(h.siswaId);
      if (h.nis && h.nis !== '-') activeNis.add(h.nis.trim());
    });

    const q = searchQuery.trim().toLowerCase();
    return siswaList.filter(siswa => {
      if (siswa.status === 'Alumni' || siswa.status === 'Pindah') return false;
      if (activeIds.has(siswa.id)) return false;
      if (siswa.nis && activeNis.has(siswa.nis.trim())) return false;
      if (siswa.nisn && activeNis.has(siswa.nisn.trim())) return false;
      const kelas = siswa.kelas || siswa.rombel || '-';
      const ruang = studentRoomMap.get(siswa.id) || studentRoomMap.get(siswa.nama.trim().toLowerCase()) || '-';
      if (filterKelas !== 'Semua' && kelas !== filterKelas) return false;
      if (filterRuang !== 'Semua' && ruang !== filterRuang) return false;
      if (q) {
        const hay = `${siswa.nama} ${siswa.nis} ${siswa.nisn} ${kelas} ${ruang}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [siswaList, visibleSesiList, hasilUjianList, filterPaketId, filterMapel, filterKelas, filterRuang, searchQuery, studentRoomMap]);

  // KPI summary (now respects ALL active filters including Ruang & Search!)
  const kpiStats = useMemo(() => {
    const loginSiap = scopedSesiList.filter(s => s.status === 'Login / Siap Ujian').length;
    const sedangMengerjakan = scopedSesiList.filter(
      s => s.status === 'Mengerjakan' || s.status === 'Peringatan Pelanggaran'
    ).length;
    const peringatan = scopedSesiList.filter(hasActiveWarning).length;
    const dikunci = scopedSesiList.filter(s => s.status === 'Dikunci Pengawas').length;
    const selesai = scopedSesiList.filter(s => s.status === 'Selesai').length;
    return {
      loginSiap,
      sedangMengerjakan,
      peringatan,
      dikunci,
      selesai,
      belumMulai: belumMulaiSiswaList.length
    };
  }, [scopedSesiList, belumMulaiSiswaList]);

  const selectedSesi = useMemo(
    () => visibleSesiList.find(s => s.id === selectedSesiId) || null,
    [visibleSesiList, selectedSesiId]
  );

  // Publish proctor command to Firestore + Direct Firestore + Server Relay + BroadcastChannel + localStorage
  const sendProctorCommand = async (
    sesi: CbtSesiAktif,
    patch: Partial<CbtSesiAktif>,
    toastMsg: string
  ) => {
    const nowIso = new Date().toISOString();
    const updated: CbtSesiAktif = {
      ...sesi,
      ...patch,
      updatedAt: nowIso
    };

    deletedIdsRef.current.delete(updated.id);
    setSesiList(prev => {
      const next = mergeCbtSesiLists([updated], prev);
      safeSetStorageJson(CBT_SESI_AKTIF_STORAGE_KEY, next);
      return next;
    });

    const pubRes = await publishCbtLiveSessionRecord(updated, {
      forceCloudSync: true,
      writePrimaryDb: true
    });

    setConfirmAction(null);
    if (!pubRes.ok && pubRes.quotaHit) {
      setSyncWarning('Kuota tulis harian Firebase habis; instruksi hanya tersimpan lokal.');
      showToast('Kuota tulis harian Firebase tercapai; gagal mengirim kontrol lintas perangkat.', 'error');
      return;
    }
    if (toastMsg) showToast(toastMsg);
  };

  const handleForceSubmitSession = async (sesi: CbtSesiAktif, forceOfflineFinalize = false) => {
    const stale = isConnectionStale(sesi);
    const nowIso = new Date().toISOString();
    if (stale || forceOfflineFinalize) {
      await sendProctorCommand(
        sesi,
        {
          status: 'Selesai',
          sisaDetik: 0,
          waktuSelesai: nowIso,
          instruksiPengawas: 'paksa_submit',
          pesanPengawas: 'Sesi ujian diselesaikan paksa oleh pengawas.'
        },
        `Sesi ujian ${sesi.siswaNama} diselesaikan oleh pengawas.`
      );
      return;
    }

    await sendProctorCommand(
      sesi,
      {
        instruksiPengawas: 'paksa_submit',
        pesanPengawas: 'Ujian dihentikan dan dikumpulkan otomatis oleh pengawas.'
      },
      `Perintah paksa submit dikirim ke ${sesi.siswaNama}.`
    );
  };

  const handleDeleteSession = async (sesiId: string) => {
    deletedIdsRef.current.add(sesiId);
    setSesiList(prev => {
      const next = prev.filter(s => s.id !== sesiId);
      safeSetStorageJson(CBT_SESI_AKTIF_STORAGE_KEY, next);
      return next;
    });
    if (selectedSesiId === sesiId) setSelectedSesiId(null);

    await deleteCbtLiveSessionRecord(sesiId);
    setConfirmAction(null);
    showToast('Log sesi peserta dihapus dari monitoring (siswa dapat memulai ulang).');
  };

  const handleBulkCommand = async (
    actionType: 'kunci_semua' | 'buka_semua' | 'bersihkan_selesai'
  ) => {
    setIsBulkBusy(true);
    try {
      if (actionType === 'kunci_semua') {
        const targets = scopedSesiList.filter(
          s => s.status === 'Mengerjakan' || s.status === 'Peringatan Pelanggaran'
        );
        for (const s of targets) {
          await sendProctorCommand(
            s,
            {
              status: 'Dikunci Pengawas',
              instruksiPengawas: 'kunci',
              pesanPengawas: 'Seluruh peserta ruang dikunci sementara oleh pengawas.'
            },
            ''
          );
        }
        showToast(`${targets.length} sesi aktif berhasil dikunci serentak.`);
      } else if (actionType === 'buka_semua') {
        const targets = scopedSesiList.filter(s => s.status === 'Dikunci Pengawas');
        for (const s of targets) {
          await sendProctorCommand(
            s,
            {
              status: s.pelanggaranCount > 0 ? 'Peringatan Pelanggaran' : 'Mengerjakan',
              instruksiPengawas: 'lanjut',
              pesanPengawas: 'Kunci layar dibuka kembali oleh pengawas. Silakan lanjutkan.'
            },
            ''
          );
        }
        showToast(`${targets.length} sesi terkunci berhasil dibuka kembali.`);
      } else if (actionType === 'bersihkan_selesai') {
        const targets = scopedSesiList.filter(s => s.status === 'Selesai');
        for (const s of targets) {
          deletedIdsRef.current.add(s.id);
          await deleteCbtLiveSessionRecord(s.id);
        }
        const removeIds = new Set(targets.map(t => t.id));
        setSesiList(prev => {
          const next = prev.filter(item => !removeIds.has(item.id));
          safeSetStorageJson(CBT_SESI_AKTIF_STORAGE_KEY, next);
          return next;
        });
        showToast(`${targets.length} log sesi selesai dibersihkan dari papan live.`);
      }
    } finally {
      setBulkConfirmType(null);
      setIsBulkBusy(false);
    }
  };

  const handleBroadcastMessage = async () => {
    const trimmed = broadcastInput.trim();
    if (!trimmed) {
      showToast('Ketik pesan pengumuman terlebih dahulu.', 'error');
      return;
    }
    const targets = scopedSesiList.filter(s => s.status !== 'Selesai');
    if (targets.length === 0) {
      showToast('Tidak ada peserta aktif untuk dikirimi pesan.', 'error');
      return;
    }
    setIsBulkBusy(true);
    try {
      for (const s of targets) {
        await sendProctorCommand(s, { pesanPengawas: trimmed }, '');
      }
      setBroadcastInput('');
      setShowBroadcastBar(false);
      showToast(`Pengumuman pengawas dikirim ke ${targets.length} peserta aktif.`);
    } finally {
      setIsBulkBusy(false);
    }
  };

  const handleExportMonitoringCsv = () => {
    if (filteredSesiList.length === 0) {
      showToast('Tidak ada data sesi monitoring untuk diekspor.', 'error');
      return;
    }
    const headers = [
      'No',
      'Nama Siswa',
      'NIS',
      'Kelas',
      'Ruang',
      'Mata Pelajaran',
      'Paket Ujian',
      'Soal Aktif',
      'Terjawab',
      'Total Soal',
      'Ragu-Ragu',
      'Sisa Waktu',
      'Status',
      'Pelanggaran',
      'Skor Sementara',
      'Update Terakhir'
    ];
    const esc = (v: unknown) => {
      const s = String(v ?? '').trim();
      return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const rows = [headers.join(',')];
    filteredSesiList.forEach((sesi, idx) => {
      const ruang = resolveRuang(sesi);
      const liveSeconds = resolveLiveRemainingSeconds(sesi);
      rows.push(
        [
          idx + 1,
          sesi.siswaNama,
          sesi.nis || '-',
          sesi.kelas || '-',
          ruang,
          sesi.mataPelajaran,
          sesi.judulUjian,
          `No.${sesi.soalAktifNo}`,
          sesi.terjawabCount,
          sesi.totalSoal,
          sesi.raguCount,
          sesi.status === 'Selesai' ? 'Selesai' : formatRemainingTime(liveSeconds),
          sesi.status,
          sesi.pelanggaranCount,
          typeof sesi.nilaiSementara === 'number' ? sesi.nilaiSementara : '-',
          formatClock(sesi.lastHeartbeat)
        ]
          .map(esc)
          .join(',')
      );
    });
    const blob = new Blob(['\uFEFF' + rows.join('\r\n')], {
      type: 'text/csv;charset=utf-8;'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Monitoring_Ujian_CBT_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Berhasil mengunduh log monitoring (${filteredSesiList.length} peserta).`);
  };

  const handleSendMessageToStudent = async (sesi: CbtSesiAktif) => {
    const trimmed = pesanInput.trim();
    if (!trimmed) {
      showToast('Ketik pesan pengawas terlebih dahulu.', 'error');
      return;
    }
    await sendProctorCommand(
      sesi,
      { pesanPengawas: trimmed },
      `Pesan pengawas dikirim ke ${sesi.siswaNama}.`
    );
    setPesanInput('');
  };

  const getStatusBadge = (sesi: CbtSesiAktif, compact = false) => {
    if (sesi.status === 'Login / Siap Ujian') {
      return (
        <span
          className={`inline-flex items-center gap-1 rounded-md font-bold bg-indigo-500/15 text-indigo-300 border border-indigo-500/35 whitespace-nowrap ${
            compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px] gap-1.5'
          }`}
          title="Siswa sudah login ke portal CBT dan siap memulai ujian"
        >
          <UserCheck className="w-3 h-3 shrink-0" /> {compact ? 'Login CBT' : 'Login / Siap Ujian'}
        </span>
      );
    }
    if (sesi.status === 'Dikunci Pengawas') {
      return (
        <span
          className={`inline-flex items-center gap-1 rounded-md font-bold bg-rose-500/15 text-rose-300 border border-rose-500/35 whitespace-nowrap ${
            compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px] gap-1.5'
          }`}
          title="Dikunci Pengawas"
        >
          <Lock className="w-3 h-3 shrink-0" /> {compact ? 'Dikunci' : 'Dikunci Pengawas'}
        </span>
      );
    }
    if (sesi.status === 'Selesai') {
      return (
        <span
          className={`inline-flex items-center gap-1 rounded-md font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 whitespace-nowrap ${
            compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px] gap-1.5'
          }`}
          title="Selesai Submit"
        >
          <CheckCircle2 className="w-3 h-3 shrink-0" /> {compact ? 'Selesai' : 'Selesai Submit'}
        </span>
      );
    }
    if (hasActiveWarning(sesi)) {
      return (
        <span
          className={`inline-flex items-center gap-1 rounded-md font-bold bg-amber-500/15 text-amber-300 border border-amber-500/35 whitespace-nowrap ${
            compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px] gap-1.5'
          }`}
          title={`Terindikasi ${sesi.pelanggaranCount}x pelanggaran`}
        >
          <AlertTriangle className="w-3 h-3 animate-pulse shrink-0" /> Peringatan ({sesi.pelanggaranCount}x)
        </span>
      );
    }
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-md font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 whitespace-nowrap ${
          compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px] gap-1.5'
        }`}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping inline-block shrink-0" />
        Mengerjakan
      </span>
    );
  };

  const hasActiveFilter =
    searchQuery.trim() !== '' ||
    filterMapel !== 'Semua' ||
    filterPaketId !== 'Semua' ||
    filterKelas !== 'Semua' ||
    filterRuang !== 'Semua' ||
    filterStatus !== 'Semua';

  const handleResetFilters = () => {
    setSearchQuery('');
    setFilterMapel('Semua');
    setFilterPaketId('Semua');
    setFilterKelas('Semua');
    setFilterRuang('Semua');
    setFilterStatus('Semua');
  };

  const activeUnlockedCount = scopedSesiList.filter(
    s => s.status === 'Mengerjakan' || s.status === 'Peringatan Pelanggaran'
  ).length;
  const activeLockedCount = scopedSesiList.filter(s => s.status === 'Dikunci Pengawas').length;
  const finishedCount = scopedSesiList.filter(s => s.status === 'Selesai').length;

  return (
    <div className="space-y-5">
      {/* Header Control Bar */}
      <div className="bg-[#121212] border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-lg flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0 mt-0.5">
            <Activity className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base sm:text-lg font-extrabold text-white tracking-tight">
                Monitoring Ujian CBT Live
              </h3>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold uppercase tracking-wider shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Realtime
              </span>
              <span className="text-[10px] text-slate-500 font-mono shrink-0">
                Sync {formatClock(lastSyncedAt)}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
              {cbtSettings?.namaUjian || 'Pelaksanaan Ujian CBT'} • Pantau progres soal, sisa waktu, log anti-cheat, dan kendalikan sesi peserta secara langsung.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
          {scopedSesiList.length > 0 && (
            <button
              type="button"
              onClick={handleExportMonitoringCsv}
              className="px-3 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-200 border border-slate-700 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
              title="Ekspor daftar monitoring ujian ke CSV"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              Ekspor Log
            </button>
          )}
          {onNavigateSubTab && (
            <button
              type="button"
              onClick={() => onNavigateSubTab('koreksi_soal')}
              className="px-3 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-200 border border-slate-700 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              Koreksi Soal
            </button>
          )}
          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={isRefreshing}
            className="px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-md shadow-cyan-950/50 cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${isRefreshing ? 'animate-spin' : ''}`} />
            Sinkronkan
          </button>
        </div>
      </div>

      {syncWarning && (
        <div className="bg-amber-950/60 border border-amber-500/40 rounded-xl px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-amber-200">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{syncWarning}</span>
          </div>
          <button
            type="button"
            onClick={handleManualRefresh}
            className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 font-bold text-[11px] shrink-0 cursor-pointer"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <button
          type="button"
          onClick={() => {
            setViewMode('tabel');
            setFilterStatus(prev => (prev === 'Login / Siap Ujian' ? 'Semua' : 'Login / Siap Ujian'));
          }}
          className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
            viewMode !== 'belum_mulai' && filterStatus === 'Login / Siap Ujian'
              ? 'bg-indigo-950/50 border-indigo-500/60 shadow-md shadow-indigo-950/30'
              : 'bg-[#121212] border-slate-800 hover:border-indigo-500/40'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Siswa Login</span>
            <UserCheck className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-black text-indigo-300 mt-2">{kpiStats.loginSiap}</div>
          <div className="text-[11px] text-indigo-300/80 font-semibold mt-0.5">Siap mulai ujian</div>
        </button>

        <button
          type="button"
          onClick={() => {
            setViewMode('tabel');
            setFilterStatus(prev => (prev === 'Mengerjakan' ? 'Semua' : 'Mengerjakan'));
          }}
          className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
            viewMode !== 'belum_mulai' && filterStatus === 'Mengerjakan'
              ? 'bg-cyan-950/50 border-cyan-500/60 shadow-md shadow-cyan-950/30'
              : 'bg-[#121212] border-slate-800 hover:border-cyan-500/40'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Sedang Mengerjakan</span>
            <MonitorCheck className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-black text-white mt-2">{kpiStats.sedangMengerjakan}</div>
          <div className="text-[11px] text-cyan-400 font-semibold mt-0.5">Peserta aktif live</div>
        </button>

        <button
          type="button"
          onClick={() => {
            setViewMode('tabel');
            setFilterStatus(prev => (prev === 'Peringatan Pelanggaran' ? 'Semua' : 'Peringatan Pelanggaran'));
          }}
          className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
            viewMode !== 'belum_mulai' && filterStatus === 'Peringatan Pelanggaran'
              ? 'bg-amber-950/50 border-amber-500/60 shadow-md shadow-amber-950/30'
              : 'bg-[#121212] border-slate-800 hover:border-amber-500/40'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Pelanggaran</span>
            <ShieldAlert className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-black text-amber-400 mt-2">{kpiStats.peringatan}</div>
          <div className="text-[11px] text-amber-300/80 font-semibold mt-0.5">Terindikasi pindah tab</div>
        </button>

        <button
          type="button"
          onClick={() => {
            setViewMode('tabel');
            setFilterStatus(prev => (prev === 'Dikunci Pengawas' ? 'Semua' : 'Dikunci Pengawas'));
          }}
          className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
            viewMode !== 'belum_mulai' && filterStatus === 'Dikunci Pengawas'
              ? 'bg-rose-950/50 border-rose-500/60 shadow-md shadow-rose-950/30'
              : 'bg-[#121212] border-slate-800 hover:border-rose-500/40'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Dikunci Pengawas</span>
            <Lock className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-black text-rose-400 mt-2">{kpiStats.dikunci}</div>
          <div className="text-[11px] text-rose-300/80 font-semibold mt-0.5">Menunggu buka kunci</div>
        </button>

        <button
          type="button"
          onClick={() => {
            setViewMode('tabel');
            setFilterStatus(prev => (prev === 'Selesai' ? 'Semua' : 'Selesai'));
          }}
          className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
            viewMode !== 'belum_mulai' && filterStatus === 'Selesai'
              ? 'bg-emerald-950/50 border-emerald-500/60 shadow-md shadow-emerald-950/30'
              : 'bg-[#121212] border-slate-800 hover:border-emerald-500/40'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Sudah Selesai</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-emerald-400 mt-2">{kpiStats.selesai}</div>
          <div className="text-[11px] text-emerald-300/80 font-semibold mt-0.5">Jawaban terkirim</div>
        </button>

        <button
          type="button"
          onClick={() => setViewMode(prev => (prev === 'belum_mulai' ? 'tabel' : 'belum_mulai'))}
          className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
            viewMode === 'belum_mulai'
              ? 'bg-indigo-950/50 border-indigo-500/60 shadow-md shadow-indigo-950/30'
              : 'bg-[#121212] border-slate-800 hover:border-indigo-500/40'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Belum Mulai</span>
            <UserX className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-black text-slate-200 mt-2">{kpiStats.belumMulai}</div>
          <div className="text-[11px] text-slate-400 font-semibold mt-0.5">Belum login / masuk ujian</div>
        </button>
      </div>

      {/* Filter, Bulk Proctor Actions & View Switcher */}
      <div className="bg-[#121212] border border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Cari nama siswa, NIS, kelas, ruang, mapel..."
              className="w-full pl-9 pr-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <select
            value={filterMapel}
            onChange={e => {
              setFilterMapel(e.target.value);
              setFilterPaketId('Semua');
            }}
            className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-slate-200 font-semibold focus:outline-none focus:border-cyan-500"
          >
            <option value="Semua">Semua Mata Pelajaran</option>
            {mapelOptions.map(m => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>

          <select
            value={filterPaketId}
            onChange={e => setFilterPaketId(e.target.value)}
            className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-slate-200 font-semibold focus:outline-none focus:border-cyan-500"
          >
            <option value="Semua">Semua Paket Soal</option>
            {paketOptions.map(b => (
              <option key={b.id} value={b.id}>
                {b.judul} ({b.mataPelajaran})
              </option>
            ))}
          </select>

          <select
            value={filterKelas}
            onChange={e => setFilterKelas(e.target.value)}
            className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-slate-200 font-semibold focus:outline-none focus:border-cyan-500"
          >
            <option value="Semua">Semua Kelas</option>
            {kelasOptions.map(k => (
              <option key={k} value={k}>{k}</option>
            ))}
          </select>

          <select
            value={filterRuang}
            onChange={e => setFilterRuang(e.target.value)}
            className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-slate-200 font-semibold focus:outline-none focus:border-cyan-500"
          >
            <option value="Semua">Semua Ruang</option>
            {ruangOptions.map(r => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1 mr-0.5">
              <Filter className="w-3.5 h-3.5" /> Status:
            </span>
            {(['Semua', 'Login / Siap Ujian', 'Mengerjakan', 'Peringatan Pelanggaran', 'Dikunci Pengawas', 'Selesai'] as const).map(st => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setFilterStatus(st);
                  if (viewMode === 'belum_mulai') setViewMode('tabel');
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  filterStatus === st && viewMode !== 'belum_mulai'
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                    : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
                }`}
              >
                {st}
              </button>
            ))}
            {hasActiveFilter && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-800 hover:bg-slate-700 text-rose-300 border border-slate-700 flex items-center gap-1 cursor-pointer transition-colors"
                title="Reset semua filter pencarian"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setViewMode('tabel')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all ${
                viewMode === 'tabel' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <LayoutList className="w-3.5 h-3.5" /> Tabel Live
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all ${
                viewMode === 'grid' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Grid className="w-3.5 h-3.5" /> Kartu
            </button>
            <button
              type="button"
              onClick={() => setViewMode('belum_mulai')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all ${
                viewMode === 'belum_mulai' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" /> Belum Mulai ({belumMulaiSiswaList.length})
            </button>
          </div>
        </div>

        {/* Bulk Proctor Actions Bar */}
        {scopedSesiList.length > 0 && viewMode !== 'belum_mulai' && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-800/80">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Aksi Pengawas Massal:
              </span>

              {(activeUnlockedCount > 0 || activeLockedCount > 0) && (
                <button
                  type="button"
                  onClick={() => setShowBroadcastBar(v => !v)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 border transition-colors cursor-pointer ${
                    showBroadcastBar
                      ? 'bg-cyan-600/25 text-cyan-200 border-cyan-500/50'
                      : 'bg-slate-900 hover:bg-slate-800 text-cyan-300 border-slate-700'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" /> Broadcast Pesan
                </button>
              )}

              {activeUnlockedCount > 0 && (
                bulkConfirmType === 'kunci_semua' ? (
                  <div className="inline-flex items-center gap-1.5 bg-rose-950/60 border border-rose-500/40 px-2.5 py-1 rounded-lg">
                    <span className="text-[11px] text-rose-200 font-semibold">
                      Kunci {activeUnlockedCount} peserta?
                    </span>
                    <button
                      type="button"
                      disabled={isBulkBusy}
                      onClick={() => handleBulkCommand('kunci_semua')}
                      className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold cursor-pointer"
                    >
                      Ya
                    </button>
                    <button
                      type="button"
                      onClick={() => setBulkConfirmType(null)}
                      className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] font-bold cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setBulkConfirmType('kunci_semua')}
                    className="px-2.5 py-1.5 rounded-lg bg-rose-950/50 hover:bg-rose-900/60 text-rose-300 border border-rose-500/35 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5" /> Kunci Semua ({activeUnlockedCount})
                  </button>
                )
              )}

              {activeLockedCount > 0 && (
                bulkConfirmType === 'buka_semua' ? (
                  <div className="inline-flex items-center gap-1.5 bg-emerald-950/60 border border-emerald-500/40 px-2.5 py-1 rounded-lg">
                    <span className="text-[11px] text-emerald-200 font-semibold">
                      Buka {activeLockedCount} kunci?
                    </span>
                    <button
                      type="button"
                      disabled={isBulkBusy}
                      onClick={() => handleBulkCommand('buka_semua')}
                      className="px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold cursor-pointer"
                    >
                      Ya
                    </button>
                    <button
                      type="button"
                      onClick={() => setBulkConfirmType(null)}
                      className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] font-bold cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setBulkConfirmType('buka_semua')}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-950/50 hover:bg-emerald-900/60 text-emerald-300 border border-emerald-500/35 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Unlock className="w-3.5 h-3.5" /> Buka Semua ({activeLockedCount})
                  </button>
                )
              )}

              {finishedCount > 0 && (
                bulkConfirmType === 'bersihkan_selesai' ? (
                  <div className="inline-flex items-center gap-1.5 bg-slate-900 border border-amber-500/40 px-2.5 py-1 rounded-lg">
                    <span className="text-[11px] text-amber-200 font-semibold">
                      Bersihkan {finishedCount} log selesai? (Nilai tetap aman)
                    </span>
                    <button
                      type="button"
                      disabled={isBulkBusy}
                      onClick={() => handleBulkCommand('bersihkan_selesai')}
                      className="px-2 py-0.5 rounded bg-amber-600 hover:bg-amber-500 text-white text-[10px] font-bold cursor-pointer"
                    >
                      Ya, Bersihkan
                    </button>
                    <button
                      type="button"
                      onClick={() => setBulkConfirmType(null)}
                      className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] font-bold cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setBulkConfirmType('bersihkan_selesai')}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                    title="Hapus daftar log sesi selesai dari papan live (hasil ujian di Koreksi/Rekap tetap tersimpan)"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-slate-400" /> Bersihkan Selesai ({finishedCount})
                  </button>
                )
              )}
            </div>
          </div>
        )}

        {/* Inline Broadcast Announcement Bar */}
        {showBroadcastBar && (
          <div className="p-3 bg-cyan-950/35 border border-cyan-500/35 rounded-xl flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={broadcastInput}
              onChange={e => setBroadcastInput(e.target.value)}
              placeholder="Ketik pesan pengumuman pengawas untuk seluruh peserta aktif (cth: Waktu ujian tersisa 15 menit lagi)..."
              className="flex-1 px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
            />
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={isBulkBusy}
                onClick={handleBroadcastMessage}
                className="px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <Send className="w-3.5 h-3.5" /> Kirim ke {activeUnlockedCount + activeLockedCount} Siswa
              </button>
              <button
                type="button"
                onClick={() => setShowBroadcastBar(false)}
                className="px-2.5 py-2 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold cursor-pointer"
              >
                Batal
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Main Content */}
      {viewMode === 'belum_mulai' ? (
        <div className="bg-[#121212] border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
          <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between gap-3">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <UserX className="w-4 h-4 text-slate-400" /> Daftar Peserta Belum Memulai Ujian ({belumMulaiSiswaList.length})
            </h4>
            {(filterKelas !== 'Semua' || filterRuang !== 'Semua') && (
              <span className="text-[11px] font-semibold text-cyan-300">
                Filter: {[filterKelas !== 'Semua' ? filterKelas : '', filterRuang !== 'Semua' ? filterRuang : ''].filter(Boolean).join(' • ')}
              </span>
            )}
          </div>
          {belumMulaiSiswaList.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <UserCheck className="w-10 h-10 text-emerald-400 mx-auto" />
              <p className="text-sm font-bold text-white">Semua peserta pada filter ini sudah masuk atau menyelesaikan ujian.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/90 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3">No</th>
                    <th className="px-4 py-3">Nama Siswa</th>
                    <th className="px-4 py-3">NIS / NISN</th>
                    <th className="px-4 py-3">Kelas</th>
                    <th className="px-4 py-3">Ruang Ujian</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {belumMulaiSiswaList.map((s, idx) => {
                    const ruang = studentRoomMap.get(s.id) || studentRoomMap.get(s.nama.trim().toLowerCase()) || '-';
                    return (
                      <tr key={s.id} className="hover:bg-slate-900/40">
                        <td className="px-4 py-3 text-slate-400 font-mono">{idx + 1}</td>
                        <td className="px-4 py-3 font-bold text-white whitespace-nowrap">{s.nama}</td>
                        <td className="px-4 py-3 text-slate-300 font-mono whitespace-nowrap">{s.nis || s.nisn || '-'}</td>
                        <td className="px-4 py-3 text-slate-300 whitespace-nowrap">{s.kelas || s.rombel || '-'}</td>
                        <td className="px-4 py-3 text-cyan-300 font-semibold whitespace-nowrap">{ruang}</td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 text-[10px] font-bold border border-slate-700">
                            Belum Login / Belum Mulai
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : filteredSesiList.length === 0 ? (
        <div className="bg-[#121212] border border-slate-800 rounded-2xl p-12 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center mx-auto text-cyan-400">
            <Activity className="w-7 h-7" />
          </div>
          <h4 className="text-base font-extrabold text-white">
            {visibleSesiList.length === 0
              ? 'Belum Ada Siswa yang Login atau Mengerjakan CBT'
              : 'Tidak Ada Sesi Ujian yang Cocok dengan Filter'}
          </h4>
          <p className="text-xs text-slate-400 max-w-lg mx-auto leading-relaxed">
            {visibleSesiList.length === 0
              ? <>Saat siswa login ke portal CBT atau menekan tombol <span className="text-white font-semibold">&quot;Mulai Kerjakan Soal Sekarang&quot;</span> pada menu Simulasi CBT Anti-Cheat, status login, progres soal, sisa waktu, dan peringatan anti-cheat akan langsung tampil secara real-time di layar ini.</>
              : 'Coba ubah filter status, mata pelajaran, kelas, atau kata kunci pencarian untuk menampilkan sesi peserta.'}
          </p>
          {visibleSesiList.length > 0 && hasActiveFilter && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Semua Filter
            </button>
          )}
        </div>
      ) : viewMode === 'tabel' ? (
        <div className="bg-[#121212] border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900/90 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                <tr>
                  <th className="pl-3.5 pr-2 py-3">Peserta</th>
                  <th className="px-2 py-3">Kelas / Ruang</th>
                  <th className="px-2 py-3">Mapel &amp; Paket</th>
                  <th className="px-2 py-3">Progres Soal</th>
                  <th className="px-2 py-3">Sisa Waktu</th>
                  <th className="px-2 py-3">Status &amp; Anti-Cheat</th>
                  <th className="pl-2 pr-3.5 py-3 text-right">Kontrol Pengawas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredSesiList.map(sesi => {
                  const ruang = resolveRuang(sesi);
                  const liveSeconds = resolveLiveRemainingSeconds(sesi);
                  const stale = isConnectionStale(sesi);
                  const total = Math.max(1, sesi.totalSoal || 1);
                  const pct = Math.min(100, Math.round((sesi.terjawabCount / total) * 100));
                  const matchedSiswa = siswaById.get(sesi.siswaId);
                  const matchedHasil = matchingHasilBySesiId.get(sesi.id);

                  return (
                    <tr key={sesi.id} className="hover:bg-slate-900/50 transition-colors">
                      <td className="pl-3.5 pr-2 py-2.5 max-w-[175px]">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="relative w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 overflow-hidden flex items-center justify-center shrink-0">
                            {matchedSiswa?.fotoUrl ? (
                              <img src={matchedSiswa.fotoUrl} alt={sesi.siswaNama} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            ) : (
                              <span className="text-[11px] font-black text-cyan-400">
                                {(sesi.siswaNama || 'S').slice(0, 2).toUpperCase()}
                              </span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="font-bold text-white text-xs truncate" title={sesi.siswaNama}>
                              {sesi.siswaNama}
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono flex items-center gap-1.5 truncate">
                              <span className="truncate">NIS: {sesi.nis || '-'}</span>
                              {sesi.status !== 'Selesai' && (
                                stale ? (
                                  <span
                                    className="inline-flex items-center gap-0.5 text-amber-400 font-sans font-semibold shrink-0"
                                    title="Tidak ada detak koneksi >65 detik"
                                  >
                                    <WifiOff className="w-3 h-3" /> Offline
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-0.5 text-emerald-400 font-sans font-semibold shrink-0">
                                    <Wifi className="w-3 h-3" /> Online
                                  </span>
                                )
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-2 py-2.5 max-w-[115px]">
                        <div className="font-semibold text-slate-200 text-[11px] truncate" title={sesi.kelas || '-'}>
                          {sesi.kelas || '-'}
                        </div>
                        <div className="text-[10px] text-cyan-300 flex items-center gap-1 mt-0.5 truncate" title={ruang}>
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span className="truncate">{ruang}</span>
                        </div>
                      </td>

                      <td className="px-2 py-2.5 max-w-[140px]">
                        <div className="font-bold text-white text-[11px] truncate" title={sesi.mataPelajaran}>
                          {sesi.mataPelajaran}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate" title={sesi.judulUjian}>
                          {sesi.judulUjian}
                        </div>
                      </td>

                      <td className="px-2 py-2.5 w-[122px]">
                        {sesi.status === 'Login / Siap Ujian' ? (
                          <div className="space-y-0.5">
                            <div className="text-[10px] font-bold text-indigo-300 whitespace-nowrap">
                              Siap Ujian
                            </div>
                            <div className="text-[10px] text-slate-400 whitespace-nowrap">
                              Menunggu mulai soal
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center justify-between text-[10px] mb-1 gap-1">
                              <span className="font-bold text-slate-200 whitespace-nowrap">
                                No.{sesi.soalAktifNo} • {sesi.terjawabCount}/{sesi.totalSoal}
                              </span>
                              <span className="font-mono font-bold text-cyan-400">{pct}%</span>
                            </div>
                            <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                              <div
                                className={`h-full transition-all duration-500 ${
                                  sesi.status === 'Selesai'
                                    ? 'bg-emerald-500'
                                    : sesi.status === 'Dikunci Pengawas'
                                    ? 'bg-rose-500'
                                    : 'bg-cyan-500'
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            {sesi.raguCount > 0 && (
                              <div className="text-[10px] text-amber-400 font-semibold mt-1 flex items-center gap-1 whitespace-nowrap">
                                <HelpCircle className="w-3 h-3 shrink-0" /> {sesi.raguCount} ragu
                              </div>
                            )}
                          </>
                        )}
                      </td>

                      <td className="px-2 py-2.5 whitespace-nowrap">
                        <div className={`font-mono font-bold text-[11px] flex items-center gap-1 ${
                          sesi.status === 'Login / Siap Ujian'
                            ? 'text-indigo-300'
                            : liveSeconds <= 300 && sesi.status !== 'Selesai'
                            ? 'text-rose-400'
                            : 'text-amber-300'
                        }`}>
                          <Clock className="w-3 h-3 shrink-0" />
                          {sesi.status === 'Selesai'
                            ? 'Selesai'
                            : sesi.status === 'Login / Siap Ujian'
                            ? 'Siap Mulai'
                            : formatRemainingTime(liveSeconds)}
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5 font-mono">
                          {formatClock(sesi.lastHeartbeat)}
                        </div>
                      </td>

                      <td className="px-2 py-2.5 space-y-1 whitespace-nowrap">
                        <div>{getStatusBadge(sesi, true)}</div>
                        {sesi.status === 'Selesai' && typeof sesi.nilaiSementara === 'number' && (
                          <div className="text-[10px] font-bold text-emerald-400">
                            Skor: {sesi.nilaiSementara}/100
                          </div>
                        )}
                      </td>

                      <td className="pl-2 pr-3.5 py-2.5 text-right">
                        <div className="flex items-center justify-end gap-1 flex-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelectedSesiId(sesi.id)}
                            className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[10px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                            title="Detail Progres & Log Anti-Cheat"
                          >
                            <Eye className="w-3 h-3 text-cyan-400 shrink-0" /> Detail
                          </button>

                          {sesi.status === 'Login / Siap Ujian' ? (
                            confirmAction?.sesiId === sesi.id && confirmAction.type === 'hapus' ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteSession(sesi.id)}
                                  className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold cursor-pointer whitespace-nowrap"
                                >
                                  Ya
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmAction(null)}
                                  className="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 text-[10px] font-bold cursor-pointer whitespace-nowrap"
                                >
                                  Batal
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmAction({ sesiId: sesi.id, type: 'hapus' })}
                                className="px-2 py-1 rounded-lg bg-rose-950/50 hover:bg-rose-900/60 text-rose-300 border border-rose-500/35 text-[10px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                                title="Hapus status login siswa dari monitoring"
                              >
                                <Trash2 className="w-3 h-3 shrink-0" /> Hapus
                              </button>
                            )
                          ) : sesi.status === 'Selesai' ? (
                            <>
                              {matchedHasil && onOpenKoreksiHasil && (
                                <button
                                  type="button"
                                  onClick={() => onOpenKoreksiHasil(matchedHasil.id)}
                                  className="px-2 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                                  title="Buka jawaban siswa di halaman Koreksi Soal"
                                >
                                  <ClipboardCheck className="w-3 h-3 shrink-0" /> Koreksi
                                </button>
                              )}

                              {confirmAction?.sesiId === sesi.id && confirmAction.type === 'hapus' ? (
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteSession(sesi.id)}
                                    className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold cursor-pointer whitespace-nowrap"
                                  >
                                    Ya
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmAction(null)}
                                    className="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 text-[10px] font-bold cursor-pointer whitespace-nowrap"
                                  >
                                    Batal
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmAction({ sesiId: sesi.id, type: 'hapus' })}
                                  className="px-2 py-1 rounded-lg bg-rose-950/50 hover:bg-rose-900/60 text-rose-300 border border-rose-500/35 text-[10px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                                  title="Hapus log sesi agar bersih dari papan monitoring"
                                >
                                  <Trash2 className="w-3 h-3 shrink-0" /> Hapus
                                </button>
                              )}
                            </>
                          ) : (
                            <>
                              {sesi.status === 'Dikunci Pengawas' ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    sendProctorCommand(
                                      sesi,
                                      {
                                        status: sesi.pelanggaranCount > 0 ? 'Peringatan Pelanggaran' : 'Mengerjakan',
                                        instruksiPengawas: 'lanjut',
                                        pesanPengawas: 'Sesi ujian Anda telah dibuka kembali oleh pengawas.'
                                      },
                                      `Kunci sesi ${sesi.siswaNama} dibuka kembali.`
                                    )
                                  }
                                  className="px-2 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                                  title="Buka kunci layar siswa"
                                >
                                  <Unlock className="w-3 h-3 shrink-0" /> Buka
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    sendProctorCommand(
                                      sesi,
                                      {
                                        status: 'Dikunci Pengawas',
                                        instruksiPengawas: 'kunci',
                                        pesanPengawas: 'Layar ujian dikunci sementara oleh pengawas. Silakan tunggu arahan pengawas.'
                                      },
                                      `Sesi ujian ${sesi.siswaNama} dikunci sementara.`
                                    )
                                  }
                                  className="px-2 py-1 rounded-lg bg-rose-600/20 hover:bg-rose-600/35 text-rose-300 border border-rose-500/40 text-[10px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                                  title="Kunci layar ujian siswa sementara"
                                >
                                  <Lock className="w-3 h-3 shrink-0" /> Kunci
                                </button>
                              )}

                              {confirmAction?.sesiId === sesi.id && confirmAction.type === 'paksa_submit' ? (
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleForceSubmitSession(sesi)}
                                    className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold cursor-pointer whitespace-nowrap"
                                  >
                                    Ya
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmAction(null)}
                                    className="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 text-[10px] font-bold cursor-pointer whitespace-nowrap"
                                  >
                                    Batal
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmAction({ sesiId: sesi.id, type: 'paksa_submit' })}
                                  className="px-2 py-1 rounded-lg bg-amber-600/20 hover:bg-amber-600/35 text-amber-300 border border-amber-500/40 text-[10px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                                  title="Paksa Kumpulkan Ujian"
                                >
                                  <StopCircle className="w-3 h-3 shrink-0" /> Submit
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Grid Card View */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredSesiList.map(sesi => {
            const ruang = resolveRuang(sesi);
            const liveSeconds = resolveLiveRemainingSeconds(sesi);
            const stale = isConnectionStale(sesi);
            const total = Math.max(1, sesi.totalSoal || 1);
            const pct = Math.min(100, Math.round((sesi.terjawabCount / total) * 100));

            return (
              <div
                key={sesi.id}
                className={`bg-[#121212] rounded-2xl p-4 border space-y-3 shadow-md transition-all ${
                  sesi.status === 'Login / Siap Ujian'
                    ? 'border-indigo-500/40'
                    : sesi.status === 'Dikunci Pengawas'
                    ? 'border-rose-500/50'
                    : hasActiveWarning(sesi)
                    ? 'border-amber-500/50'
                    : sesi.status === 'Selesai'
                    ? 'border-emerald-500/40'
                    : 'border-slate-800 hover:border-cyan-500/40'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="font-extrabold text-white text-sm truncate">{sesi.siswaNama}</h4>
                    <p className="text-[11px] text-slate-400">
                      {sesi.kelas} • <span className="text-cyan-300 font-semibold">{ruang}</span> • NIS {sesi.nis || '-'}
                    </p>
                  </div>
                  {getStatusBadge(sesi)}
                </div>

                {sesi.status === 'Login / Siap Ujian' ? (
                  <div className="bg-slate-900/70 rounded-xl p-3 border border-indigo-500/20 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] gap-2">
                      <span className="text-indigo-200 font-bold truncate">{sesi.mataPelajaran}</span>
                      <span className="font-mono font-bold text-indigo-300 shrink-0">Siap Mulai</span>
                    </div>
                    <p className="text-[11px] text-slate-400 truncate">{sesi.judulUjian}</p>
                  </div>
                ) : (
                  <div className="bg-slate-900/70 rounded-xl p-3 border border-slate-800/80 space-y-2">
                    <div className="flex items-center justify-between text-[11px] gap-2">
                      <span className="text-slate-300 font-bold truncate">{sesi.mataPelajaran}</span>
                      <span className="font-mono font-bold text-amber-300 shrink-0">
                        {sesi.status === 'Selesai' ? 'Selesai' : formatRemainingTime(liveSeconds)}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center justify-between">
                      <span>Aktif: Soal No.{sesi.soalAktifNo}</span>
                      <span className="text-cyan-400 font-bold">{sesi.terjawabCount}/{sesi.totalSoal} ({pct}%)</span>
                    </div>
                    <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          sesi.status === 'Selesai' ? 'bg-emerald-500' : 'bg-cyan-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[10px] text-slate-500 flex items-center gap-1">
                    {sesi.status !== 'Selesai' && stale && (
                      <span className="text-amber-400 font-semibold">Offline &gt;65d •</span>
                    )}
                    Update: {formatClock(sesi.lastHeartbeat)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {sesi.status === 'Dikunci Pengawas' ? (
                      <button
                        type="button"
                        onClick={() =>
                          sendProctorCommand(
                            sesi,
                            {
                              status: sesi.pelanggaranCount > 0 ? 'Peringatan Pelanggaran' : 'Mengerjakan',
                              instruksiPengawas: 'lanjut',
                              pesanPengawas: 'Kunci sesi dibuka oleh pengawas.'
                            },
                            `Kunci sesi ${sesi.siswaNama} dibuka kembali.`
                          )
                        }
                        className="px-2 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Unlock className="w-3.5 h-3.5" /> Buka
                      </button>
                    ) : sesi.status !== 'Selesai' && sesi.status !== 'Login / Siap Ujian' ? (
                      <button
                        type="button"
                        onClick={() =>
                          sendProctorCommand(
                            sesi,
                            {
                              status: 'Dikunci Pengawas',
                              instruksiPengawas: 'kunci',
                              pesanPengawas: 'Layar ujian dikunci sementara oleh pengawas.'
                            },
                            `Sesi ujian ${sesi.siswaNama} dikunci sementara.`
                          )
                        }
                        className="px-2 py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/35 text-rose-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Lock className="w-3.5 h-3.5" /> Kunci
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setSelectedSesiId(sesi.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-cyan-400" /> Kontrol
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detail & Proctor Control Modal */}
      {selectedSesi && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#121212] border border-slate-700 rounded-2xl max-w-xl w-full p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-base font-extrabold text-white">{selectedSesi.siswaNama}</h4>
                  {getStatusBadge(selectedSesi)}
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  NIS: {selectedSesi.nis || '-'} • Kelas: {selectedSesi.kelas} • Ruang: {resolveRuang(selectedSesi)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedSesiId(null);
                  setConfirmAction(null);
                }}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-3">
                <div className="text-[10px] text-slate-400 uppercase font-bold">Soal Aktif</div>
                <div className="text-lg font-black text-white mt-0.5">No.{selectedSesi.soalAktifNo}</div>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-3">
                <div className="text-[10px] text-slate-400 uppercase font-bold">Terjawab</div>
                <div className="text-lg font-black text-cyan-400 mt-0.5">
                  {selectedSesi.terjawabCount}/{selectedSesi.totalSoal}
                </div>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-3">
                <div className="text-[10px] text-slate-400 uppercase font-bold">Ragu-Ragu</div>
                <div className="text-lg font-black text-amber-400 mt-0.5">{selectedSesi.raguCount}</div>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-3">
                <div className="text-[10px] text-slate-400 uppercase font-bold">
                  {selectedSesi.status === 'Selesai' && typeof selectedSesi.nilaiSementara === 'number'
                    ? 'Skor Akhir'
                    : 'Sisa Waktu'}
                </div>
                <div className="text-lg font-black text-emerald-400 font-mono mt-0.5">
                  {selectedSesi.status === 'Selesai'
                    ? typeof selectedSesi.nilaiSementara === 'number'
                      ? `${selectedSesi.nilaiSementara}`
                      : 'Selesai'
                    : formatRemainingTime(resolveLiveRemainingSeconds(selectedSesi))}
                </div>
              </div>
            </div>

            <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-3.5 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-400">Mata Pelajaran:</span>
                <span className="font-bold text-white">{selectedSesi.mataPelajaran}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-400 shrink-0">Paket Ujian:</span>
                <span className="font-semibold text-slate-200 text-right">{selectedSesi.judulUjian}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Waktu Mulai:</span>
                <span className="font-mono text-slate-300">{formatClock(selectedSesi.waktuMulai)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Heartbeat Terakhir:</span>
                <span className="font-mono text-slate-300">{formatClock(selectedSesi.lastHeartbeat)}</span>
              </div>
            </div>

            {/* Anti-Cheat Log */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h5 className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-amber-400" /> Log Deteksi Anti-Cheat ({selectedSesi.pelanggaranCount}x)
                </h5>
                {selectedSesi.pelanggaranCount > 0 && selectedSesi.status !== 'Selesai' && (
                  <button
                    type="button"
                    onClick={() =>
                      sendProctorCommand(
                        selectedSesi,
                        {
                          pelanggaranCount: 0,
                          logKecurangan: [],
                          status: selectedSesi.status === 'Dikunci Pengawas' ? 'Dikunci Pengawas' : 'Mengerjakan',
                          instruksiPengawas: 'reset_pelanggaran',
                          pesanPengawas: 'Hitungan pelanggaran Anda telah direset oleh pengawas.'
                        },
                        `Hitungan pelanggaran ${selectedSesi.siswaNama} berhasil direset.`
                      )
                    }
                    className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" /> Reset Pelanggaran
                  </button>
                )}
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 max-h-36 overflow-y-auto space-y-1.5">
                {!selectedSesi.logKecurangan || selectedSesi.logKecurangan.length === 0 ? (
                  <p className="text-[11px] text-emerald-400 font-medium flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" /> Tidak ada aktivitas mencurigakan terdeteksi.
                  </p>
                ) : (
                  selectedSesi.logKecurangan.map((log, i) => (
                    <div key={i} className="text-[11px] text-rose-300 font-mono border-b border-slate-900 pb-1 last:border-0 last:pb-0">
                      {log}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Send message to student screen */}
            {selectedSesi.status !== 'Selesai' && (
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-cyan-400" /> Kirim Pesan ke Layar Siswa
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={pesanInput}
                    onChange={e => setPesanInput(e.target.value)}
                    placeholder="Contoh: Harap fokus ke soal, sisa waktu 10 menit lagi."
                    className="flex-1 px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                  <button
                    type="button"
                    onClick={() => handleSendMessageToStudent(selectedSesi)}
                    className="px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" /> Kirim
                  </button>
                </div>
              </div>
            )}

            {/* Action buttons */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-800">
              {confirmAction?.sesiId === selectedSesi.id && confirmAction.type === 'hapus' ? (
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-rose-300 font-semibold">Hapus catatan sesi ini?</span>
                  <button
                    type="button"
                    onClick={() => handleDeleteSession(selectedSesi.id)}
                    className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                  >
                    Ya, Hapus
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmAction(null)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-[11px] font-bold cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmAction({ sesiId: selectedSesi.id, type: 'hapus' })}
                  className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-rose-400 border border-slate-800 text-xs font-bold cursor-pointer"
                >
                  Hapus Log Sesi
                </button>
              )}

              {selectedSesi.status === 'Login / Siap Ujian' ? (
                <span className="text-[11px] text-indigo-300 font-semibold">
                  Siswa berada di portal CBT dan siap memulai ujian.
                </span>
              ) : selectedSesi.status === 'Selesai' ? (
                matchingHasilBySesiId.get(selectedSesi.id) && onOpenKoreksiHasil ? (
                  <button
                    type="button"
                    onClick={() => {
                      const matched = matchingHasilBySesiId.get(selectedSesi.id);
                      if (matched) {
                        setSelectedSesiId(null);
                        onOpenKoreksiHasil(matched.id);
                      }
                    }}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" /> Buka di Koreksi Soal
                  </button>
                ) : null
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  {selectedSesi.status === 'Dikunci Pengawas' ? (
                    <button
                      type="button"
                      onClick={() =>
                        sendProctorCommand(
                          selectedSesi,
                          {
                            status: selectedSesi.pelanggaranCount > 0 ? 'Peringatan Pelanggaran' : 'Mengerjakan',
                            instruksiPengawas: 'lanjut',
                            pesanPengawas: 'Kunci layar dibuka oleh pengawas. Silakan lanjutkan ujian.'
                          },
                          `Layar ujian ${selectedSesi.siswaNama} dibuka kembali.`
                        )
                      }
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5" /> Buka Kunci &amp; Lanjutkan
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        sendProctorCommand(
                          selectedSesi,
                          {
                            status: 'Dikunci Pengawas',
                            instruksiPengawas: 'kunci',
                            pesanPengawas: 'Ujian Anda dikunci sementara oleh pengawas.'
                          },
                          `Layar ujian ${selectedSesi.siswaNama} berhasil dikunci.`
                        )
                      }
                      className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Lock className="w-3.5 h-3.5" /> Kunci Layar Siswa
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleForceSubmitSession(selectedSesi, isConnectionStale(selectedSesi))}
                    className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <StopCircle className="w-3.5 h-3.5" />
                    {isConnectionStale(selectedSesi) ? 'Tutup Paksa (Offline)' : 'Paksa Selesaikan'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
