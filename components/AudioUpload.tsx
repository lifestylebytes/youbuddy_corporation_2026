"use client";

import { useState } from "react";
import { supabaseClient } from "@/lib/supabase/client";
import { saveRecording } from "@/lib/tasks";

export default function AudioUpload({
  userId,
  taskId,
  onSaved
}: {
  userId: string;
  taskId: string;
  onSaved?: () => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);

  const onChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!event.target.files?.[0]) return;
    const file = event.target.files[0];
    setFileName(file.name);
    setUploading(true);

    try {
      const path = `${userId}/${taskId}/${Date.now()}-${file.name}`;
      const { error } = await supabaseClient.storage
        .from("challenge-recordings")
        .upload(path, file);
      if (error) throw error;

      await saveRecording({ userId, taskId, storagePath: path });
      onSaved?.();
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="rounded-xl bg-paper p-5 shadow-card">
      <h3 className="text-lg font-semibold">녹음 업로드</h3>
      <p className="mt-1 text-sm text-ash">연습한 발표 음성을 올려주세요.</p>
      <label className="mt-4 flex cursor-pointer items-center justify-between rounded-lg border border-dashed border-slate/30 px-4 py-3 text-sm">
        <span>{fileName ?? "파일 선택"}</span>
        <input type="file" accept="audio/*" className="hidden" onChange={onChange} />
      </label>
      {uploading && <p className="mt-3 text-xs text-ember">업로드 중...</p>}
    </div>
  );
}
