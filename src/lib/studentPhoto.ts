export function getStudentPhoto(siswa: { fotoUrl?: string; jenisKelamin?: string; nama?: string }): string {
  const url = (siswa.fotoUrl || '').trim();
  if (url && !url.includes('placeholder')) {
    // If a male student has the default female fallback photo URL, override it with a male portrait
    const isMale = siswa.jenisKelamin === 'L' || siswa.jenisKelamin?.toLowerCase() === 'laki-laki' || siswa.jenisKelamin?.toLowerCase() === 'pria';
    if (isMale && url.includes('photo-1534528741775')) {
      return 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80';
    }
    return url;
  }
  const isMale = siswa.jenisKelamin === 'L' || siswa.jenisKelamin?.toLowerCase() === 'laki-laki' || siswa.jenisKelamin?.toLowerCase() === 'pria';
  if (isMale) {
    return 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80';
  }
  return 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80';
}
