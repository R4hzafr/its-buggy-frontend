import { createContext, useContext, useState } from "react";

const STORAGE_KEY = "its_buggy_auth_user";
const DEFAULT_PASSWORD = "12345678";
const NRP_MIN = 5027251001;
const NRP_MAX = 5027251129;

// Daftar 129 NRP Mahasiswa TI ITS yang diizinkan login sebagai Penumpang (5027251001 - 5027251129)
export const DAFTAR_NRP_MAHASISWA = Array.from(
  { length: NRP_MAX - NRP_MIN + 1 },
  (_, i) => String(NRP_MIN + i)
);
const NRP_SET = new Set(DAFTAR_NRP_MAHASISWA);

const AuthContext = createContext(null);

function loadStoredUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(loadStoredUser);

  const login = (identifier, password) => {
    const id = String(identifier || "").trim();
    const pass = String(password || "");

    if (!id) {
      return { ok: false, message: "Username sopir atau NRP wajib diisi." };
    }
    if (pass !== DEFAULT_PASSWORD) {
      return { ok: false, message: "Password salah. Gunakan password: 12345678" };
    }

    let nextUser = null;
    if (id.toLowerCase() === "sopir") {
      nextUser = {
        role: "SOPIR",
        username: "sopir",
        label: "Sopir / Operator",
      };
    } else if (NRP_SET.has(id)) {
      nextUser = {
        role: "PENUMPANG",
        username: id,
        nrp: id,
        label: `Mahasiswa TI (${id})`,
      };
    } else {
      return {
        ok: false,
        message: "NRP tidak terdaftar. Gunakan NRP 5027251001 – 5027251129 atau username 'sopir'.",
      };
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextUser));
    setUser(nextUser);
    return { ok: true, user: nextUser };
  };

  const logout = () => {
    localStorage.removeItem(STORAGE_KEY);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, isSopir: user?.role === "SOPIR" }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth harus dipakai di dalam AuthProvider");
  return ctx;
}
