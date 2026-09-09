import client from "./client";

export const filesApi = {
  uploadFile: async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append("file", file);
    const response = await client.post<{
      success: boolean;
      data: { url: string };
    }>("/files/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data.data.url;
  },
};
