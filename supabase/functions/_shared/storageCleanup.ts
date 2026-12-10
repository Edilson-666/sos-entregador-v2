// Apaga todos os arquivos de um usuário (pasta "<id>/") num lugar do armazenamento.
export async function removeUserFolder(supabase, bucket: string, uid: string) {
  const storage = supabase.storage.from(bucket);
  for (let i = 0; i < 20; i++) {
    const { data: files, error } = await storage.list(uid, { limit: 1000 });
    if (error || !files?.length) return;
    const { error: rmErr } = await storage.remove(files.map((f) => `${uid}/${f.name}`));
    if (rmErr) throw rmErr;
    if (files.length < 1000) return;
  }
}
