import { prisma } from '@/lib/prisma';
import { AppError } from '@/lib/security';
import bcrypt from 'bcryptjs';

const MAX_RESET_TOKENS_IN_MEMORY = 1000;
const MIN_PASSWORD_LENGTH = 8;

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

function pruneExpiredResetTokens() {
  const now = Date.now();
  for (const [token, record] of fallbackResetTokens.entries()) {
    if (now > record.expiresAt) {
      fallbackResetTokens.delete(token);
    }
  }
  // Previne creșterea nelimitată în memorie la atacuri de tip flooding
  while (fallbackResetTokens.size >= MAX_RESET_TOKENS_IN_MEMORY) {
    const oldestKey = fallbackResetTokens.keys().next().value;
    if (!oldestKey) break;
    fallbackResetTokens.delete(oldestKey);
  }
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export const authController = {
  // Creează un utilizator nou
  register: async (data: RegisterInput) => {
    const nameNorm = typeof data.name === 'string' ? data.name.trim() : '';
    const emailRaw = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
    const password = typeof data.password === 'string' ? data.password : '';

    if (!nameNorm || nameNorm.length < 2) {
      throw new AppError("Numele trebuie să aibă cel puțin 2 caractere.", 400);
    }
    if (!emailRaw) {
      throw new AppError("Emailul este obligatoriu.", 400);
    }

    // Validare format email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailRaw)) {
      throw new AppError("Adresa de email nu are un format valid (ex: nume@domeniu.com).", 400);
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      throw new AppError(`Parola trebuie să aibă cel puțin ${MIN_PASSWORD_LENGTH} caractere.`, 400);
    }

    // Verificăm dacă email-ul există deja în baza de date (Prisma)
    const existingUser = await prisma.user.findUnique({ where: { email: emailRaw } });
    if (existingUser) {
      throw new AppError("Acest email este deja folosit.", 409);
    }

    const role = emailRaw === 'admin@nextapp.ro' ? 'ADMIN' : 'USER';

    // 🔐 Hashing-ul parolei
    const hashedPassword = await bcrypt.hash(password, 10);

    // Salvăm în baza de date reală SQLite
    const newUser = await prisma.user.create({
      data: {
        name: nameNorm,
        email: emailRaw,
        password: hashedPassword,
        role: role
      }
    });

    return { id: newUser.id, name: newUser.name, email: newUser.email, role: newUser.role };
  },

  // Verifică credențialele
  login: async (data: LoginInput) => {
    const emailNorm = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
    const password = typeof data.password === 'string' ? data.password : '';

    if (!emailNorm || !password) {
      throw new AppError("Email și parolă obligatorii.", 400);
    }

    // Căutăm utilizatorul cu Prisma
    const user = await prisma.user.findUnique({ where: { email: emailNorm } });

    // Verificăm dacă utilizatorul există
    if (!user) {
      throw new AppError("Email sau parolă incorectă.", 401);
    }

    // 🔐 Comparăm parola introdusă cu hash-ul din baza de date
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      throw new AppError("Email sau parolă incorectă.", 401);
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
    if (!user) throw new AppError("Utilizatorul nu există.", 404);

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

    pruneExpiredResetTokens();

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
    if (!token) throw new AppError("Token invalid sau lipsă.", 400);
    if (!newPassword || newPassword.length < MIN_PASSWORD_LENGTH) {
      throw new AppError(`Parola trebuie să aibă cel puțin ${MIN_PASSWORD_LENGTH} caractere.`, 400);
    }

    const memRecord = fallbackResetTokens.get(token);
    if (!memRecord || Date.now() > memRecord.expiresAt) {
      if (memRecord) fallbackResetTokens.delete(token);
      throw new AppError("Token invalid sau expirat. Solicită un link nou.", 400);
    }

    const user = await prisma.user.findUnique({ where: { email: memRecord.email } });
    if (!user) {
      fallbackResetTokens.delete(token);
      throw new AppError("Utilizatorul nu mai există.", 404);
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
      throw new AppError("Parola actuală și parola nouă sunt obligatorii.", 400);
    }

    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      throw new AppError(`Noua parolă trebuie să aibă cel puțin ${MIN_PASSWORD_LENGTH} caractere.`, 400);
    }

    const emailNorm = email.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email: emailNorm } });

    if (!user) {
      throw new AppError("Utilizatorul nu a fost găsit.", 404);
    }

    // Verificăm dacă parola actuală introdusă este corectă
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      throw new AppError("Parola actuală este incorectă.", 400);
    }

    // Nu permitem setarea aceleiași parole
    const isSame = await bcrypt.compare(newPassword, user.password);
    if (isSame) {
      throw new AppError("Noua parolă trebuie să fie diferită de cea actuală.", 400);
    }

    // Hashing criptografic al noii parole
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await prisma.user.update({
      where: { id: user.id },
      data: { password: hashedPassword }
    });
  },
};
