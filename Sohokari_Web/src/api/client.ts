import axios from "axios";
import { API_TIMEOUT } from "@/lib/config";
import { attachErrorMessages } from "./errors";

let _onForceLogout: (() => void) | null = null;
export const setForceLogoutHandler = (fn: () => void) => {
  _onForceLogout = fn;
};

const client = axios.create({
  baseURL: "/api/proxy",
  timeout: API_TIMEOUT,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

attachErrorMessages(client, () => _onForceLogout?.());

export default client;
