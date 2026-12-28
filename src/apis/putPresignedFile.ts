type PutPresignedFileOptions = {
  errorMessage: string;
  headers?: Record<string, string>;
};

// uploadUrl은 S3 presigned PUT이라 Authorization 헤더가 붙으면 서명이 깨진다 — ky 대신 raw fetch로 호출
export const putPresignedFile = async (
  uploadUrl: string,
  file: Blob,
  { errorMessage, headers }: PutPresignedFileOptions,
) => {
  const response = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": file.type, ...headers },
    body: file,
  });
  if (!response.ok) throw new Error(errorMessage);
};
