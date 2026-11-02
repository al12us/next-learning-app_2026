import { NextResponse } from 'next/server';
import { authController } from '@/controllers/authController';

export async function POST(request: Request) {
  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json({ error: 'Emailul este obligatoriu.' }, { status: 400 });
    }

    // Generăm și persistăm token-ul în baza de date
    const token = await authController.createResetToken(email);

    if (!token) {
      // În Development: afișăm direct că utilizatorul nu există ca să ajutăm depanarea
      if (process.env.NODE_ENV !== 'production') {
        return NextResponse.json({
          error: `Adresa "${email}" nu există în baza de date! Te rugăm să te înregistrezi mai întâi din pagina de Înregistrare (/register) sau folosește unul dintre conturile existente: admin@nextapp.ro / user@nextapp.ro.`,
        }, { status: 404 });
      }

      // În Producție: răspuns generic pentru protecție anti-enumerare
      return NextResponse.json({
        message: 'Dacă adresa există în sistem, vei primi instrucțiunile de resetare.',
      }, { status: 200 });
    }

    // În producție: trimitem email cu link-ul.
    // În dev: returnăm direct token-ul pentru a-l afișa în UI.
    const resetLink = `/reset-password?token=${token}`;

    return NextResponse.json({
      message: 'Link-ul de resetare a fost generat și salvat cu succes!',
      // Expus DOAR în development pentru testare
      devResetLink: process.env.NODE_ENV !== 'production' ? resetLink : undefined,
    }, { status: 200 });

  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Eroare internă.' }, { status: 500 });
  }
}

