# Love letter

Lettere d'amore tra Giulia e Leo: arriva la notifica, ma si leggono solo col portachiavi NFC.

## Sul computer

- `npm start`: avvia l'app di prova su http://localhost:4321
- `npm run link`: mostra i link personali

Le lettere di prova restano sul computer e non finiscono online.

## Metterla online (una volta sola)

1. Crea un account gratuito (piano Hobby) su vercel.com.
2. Entra dal terminale con `npx vercel login`.
3. Crea il progetto: `npx vercel link`.
   Il nome scelto diventa l'indirizzo (per esempio `nome.vercel.app`) e finisce nei portachiavi: sceglilo bene.
4. Su vercel.com apri il progetto, poi **Storage → Create Database → Neon** (piano gratuito, regione Francoforte) e collegalo al progetto. Aggiunge da solo `DATABASE_URL`.
5. Carica i segreti: `Get-Content data/segreti.json -Raw | npx vercel env add SEGRETI production`
6. Pubblica: `npx vercel --prod`
7. Mostra i link veri: `npm run link -- https://INDIRIZZO.vercel.app`

## Sui telefoni

1. Ognuno apre il proprio link "per entrare" in Chrome, poi menu ⋮ → **Installa app**.
2. Nell'app tocca **Attiva le notifiche**.
3. Con un'app come NFC Tools scrivi su ogni portachiavi il link "da scrivere nel suo NFC" (tipo URL). Non bloccare il tag in sola lettura.

## Modificarla

Cambia i file, prova con `npm start`, pubblica con `npx vercel --prod`. Le lettere restano nel database.

**Non perdere `data/segreti.json`** e non mostrarlo a nessuno: contiene i link segreti. Se cambia, vanno rifatti accessi, notifiche e portachiavi.
