import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';

// Store global de rezervă (dacă e nevoie), dar baza primară este SQLite prin Prisma
declare global {
  var __resetTokens: Map<string, { email: string; expiresAt: number }> | undefined;
}
if (!global.__resetTokens) {
  global.__resetTokens = new Map();
}
const fallbackResetTokens = global.__resetTokens;

// Generează un token criptografic sigur de 64 de caractere (hex)
function generateToken(): string {
  const arr = new Uint8Array(32);
  crypto.getRandomValues(arr);
  return Array.from(arr).map(b => b.toString(16).padStart(2, '0')).join('');
}

export const authController = {
  // Creează un utilizator nou
  register: async (data: any) => {
    if (!data.email) throw new Error("Emailul este obligatoriu.");

    const emailNorm = data.email.trim().toLowerCase();

    // Validare format email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailNorm)) {
      throw new Error("Adresa de email nu are un format valid (ex: nume@domeniu.com).");
    }

    // Verificăm dacă email-ul există deja în baza de date (Prisma)
    const existingUser = await prisma.user.findUnique({ where: { email: emailNorm } });
    if (existingUser) {
      throw new Error("Acest email este deja folosit.");
    }

    const role = emailNorm === 'admin@nextapp.ro' ? 'ADMIN' : 'USER';

    // 🔐 Hashing-ul parolei
    const hashedPassword = await bcrypt.hash(data.password, 10);

    // Salvăm în baza de date reală SQLite
    const newUser = await prisma.user.create({
      data: {
        name: data.name,
        email: emailNorm,
        password: hashedPassword,
        role: role
      }
    });

    return { id: newUser.id, name: newUser.name, email: newUser.email, role: newUser.role };
  },

  // Verifică credențialele
  login: async (data: any) => {
    if (!data.email) throw new Error("Emailul este obligatoriu.");
    const emailNorm = data.email.trim().toLowerCase();

    // Căutăm utilizatorul cu Prisma
    const user = await prisma.user.findUnique({ where: { email: emailNorm } });

    // Verificăm dacă utilizatorul există
    if (!user) {
      throw new Error("Email sau parolă incorectă.");
    }

    // 🔐 Comparam parola introdusă cu hash-ul din baza de date
    const isMatch = await bcrypt.compare(data.password, user.password);

    if (!isMatch) {
      throw new Error("Email sau parolă incorectă.");
    }

    return { id: user.id, name: user.name, email: user.email, role: user.role };
  },

  // Găsește utilizatorul după email (fără parolă)
  getUserByEmail: async (email: string) => {
    const emailNorm = email.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email: emailNorm } });
    if (!user) return null;
    return { id: user.id, name: user.name, email: user.email, role: user.role, avatar: user.avatar };
  },

  // Actualizează avatarul utilizatorului
  updateAvatar: async (email: string, avatarData: string) => {
    const emailNorm = email.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email: emailNorm } });
    if (!user) throw new Error("Utilizatorul nu există.");

    const updatedUser = await prisma.user.update({
      where: { email: emailNorm },
      data: { avatar: avatarData }
    });

    return updatedUser.avatar;
  },

  // Generează și persistă un token de resetare parolă
  createResetToken: async (email: string): Promise<string | null> => {
    const emailNorm = email.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email: emailNorm } });

    // Dacă utilizatorul nu există, returnăm null (gestionat diferențiat în dev vs prod)
    if (!user) return null;

    // Invalidăm orice token anterior pentru același email
    for (const [t, data] of fallbackResetTokens.entries()) {
      if (data.email === emailNorm) fallbackResetTokens.delete(t);
    }

    const token = generateToken();
    const expiresAt = Date.now() + 15 * 60 * 1000; // 15 minute

    // Salvăm în magazinul global singleton
    fallbackResetTokens.set(token, {
      email: emailNorm,
      expiresAt: expiresAt,
    });

    return token;
  },

  // Resetează parola folosind token-ul valid
  resetPassword: async (token: string, newPassword: string): Promise<void> => {
    if (!token) throw new Error("Token invalid sau lipsă.");
    if (!newPassword || newPassword.length < 6) {
      throw new Error("Parola trebuie să aibă cel puțin 6 caractere.");
    }

    const memRecord = fallbackResetTokens.get(token);
    if (!memRecord || Date.now() > memRecord.expiresAt) {
      if (memRecord) fallbackResetTokens.delete(token);
      throw new Error("Token invalid sau expirat. Solicită un link nou.");
    }

    const user = await prisma.user.findUnique({ where: { email: memRecord.email } });
    if (!user) {
      fallbackResetTokens.delete(token);
      throw new Error("Utilizatorul nu mai există.");
    }

    // 🔐 Hashing-ul noii parole
    const hashedNewPassword = await bcrypt.hash(newPassword, 10);

    // Actualizăm parola în baza de date SQLite
    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedNewPassword,
      }
    });

    // Invalidăm token-ul după folosire cu succes
    fallbackResetTokens.delete(token);
  },

  // Verifică dacă un token de reset este valid
  validateResetToken: async (token: string): Promise<boolean> => {
    if (!token) return false;

    const memRecord = fallbackResetTokens.get(token);
    if (!memRecord) return false;

    if (Date.now() > memRecord.expiresAt) {
      fallbackResetTokens.delete(token);
      return false;
    }

    return true;
  },

  // Schimbă parola utilizatorului autentificat după verificarea parolei actuale
  changePassword: async (email: string, currentPassword: string, newPassword: string): Promise<void> => {
    if (!currentPassword || !newPassword) {
      throw new Error("Parola actuală și parola nouă sunt obligatorii.");
    }

    if (newPassword.length < 8) {
      throw new Error("Noua parolă trebuie să aibă cel puțin 8 caractere.");
    }

    const emailNorm = email.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email: emailNorm } });

    if (!user) {
      throw new Error("Utilizatorul nu a fost găsit.");
    }

    // Verificăm dacă parola actuală introdusă este corectă
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      throw new Error("Parola actuală este incorectă.");
    }

    // Nu permitem setarea aceleiași parole
    const isSame = await bcrypt.compare(newPassword, user.password);
    if (isSame) {
      throw new Error("Noua parolă trebuie să fie diferită de cea actuală.");
    }

    // Hashing criptografic al noii parole
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await prisma.user.update({
      where: { id: user.id },
      data: { password: hashedPassword }
    });
  },
};