import client from "./client";

// The backend's limit and its own words for a refused upload (FileService.UPLOAD_RULES)
export const UPLOAD_RULES = "Only JPEG, PNG or WebP images up to 4 MB can be uploaded.";
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export const filesApi = {
  // Refuses what the backend would refuse, before sending it. A file the browser has no type for still
  // goes: the backend reads its first bytes and decides.
  uploadFile: async (file: File): Promise<string> => {
    if (file.size > MAX_UPLOAD_BYTES || (file.type !== "" && !IMAGE_TYPES.includes(file.type))) {
      throw new Error(UPLOAD_RULES);
    }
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
