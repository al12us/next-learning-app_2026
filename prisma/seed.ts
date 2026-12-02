import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const existingPosts = await prisma.post.count();
  if (existingPosts > 0) {
    console.log(`Seed omis: baza de date conține deja ${existingPosts} articole.`);
    return;
  }

  await prisma.post.createMany({
    data: [
      {
        title: 'Primul meu articol Next.js',
        authorName: 'Alexutu',
        content:
          'Next.js este un framework React fantastic care ne permite să creăm aplicații web rapide și sigure.',
        imageUrl: 'https://picsum.photos/seed/picsum1/800/400',
      },
      {
        title: 'De ce iubesc Server Components',
        authorName: 'Alexutu',
        content:
          'Server Components îmbunătățesc performanța și securitatea aplicațiilor web reducând pachetul de JavaScript trimis pe client.',
        imageUrl: 'https://picsum.photos/seed/picsum2/800/400',
      },
    ],
  });

  console.log('Seed completat: 2 articole demo au fost adăugate.');
}

main()
  .catch((error) => {
    console.error('Eroare la executarea seed-ului:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
