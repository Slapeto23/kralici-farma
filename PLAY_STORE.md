# Králičí farma v Google Play

Webová hra běží jako PWA na adrese `https://slapeto23.github.io/kralici-farma/`. Do obchodu Google Play ji zabalíš jako Trusted Web Activity (Bubblewrap) nebo přes Capacitor. Samotná webová verze Android SDK nepotřebuje.

## Co musíš udělat ty

1. Založit účet vývojáře Google Play. Jednorázový poplatek je **25 USD**.
2. Vygenerovat podpisový klíč aplikace (upload key) a bezpečně ho uložit. Bez něj nepůjde aktualizace vydávat.
3. Připravit ikonu, snímky z telefonu, krátký a dlouhý popis v češtině a zásady ochrany soukromí (hra ukládá postup jen do `localStorage` v zařízení).
4. Po prvním nahrání doplnit otisk SHA-256 klíče do Digital Asset Links.

## Cesta A: Trusted Web Activity (Bubblewrap)

TWA otevře stejnou PWA v Chrome bez adresního řádku.

1. Nainstaluj Node.js a JDK 17.
2. `npm i -g @bubblewrap/cli`
3. `bubblewrap init --manifest https://slapeto23.github.io/kralici-farma/manifest.webmanifest`
4. Jako `packageId` použij třeba `cz.slapeto23.kralicifarma`.
5. `bubblewrap build` vytvoří APK/AAB.
6. Nahraj AAB do Play Console.

### assetlinks.json

TWA ověřuje, že web patří k aplikaci, přes Digital Asset Links.

- Soubor musí být na **kořeni domény**: `https://slapeto23.github.io/.well-known/assetlinks.json`.
- U projektového webu `github.io/kralici-farma/` kořen domény patří uživatelskému webu `Slapeto23.github.io`. Pokud ho nemáš, založ repo `Slapeto23.github.io` a vlož tam `.well-known/assetlinks.json`.
- Kopie pro pozdější vlastní doménu je v tomto repozitáři: `public/.well-known/assetlinks.json`.
- Otisk SHA-256 vezmeš z Play Console (App signing) nebo z `keytool -list -v -keystore upload.keystore`.
- Balíček v assetlinks musí sedět s `applicationId`.

Bez platného assetlinks TWA ukáže adresní řádek a Play může aplikaci odmítnout.

## Cesta B: Capacitor

Capacitor zabalí složku `dist` do nativní WebView. Nepotřebuje assetlinks.

V kořeni je připravený `capacitor.config.ts` (`appId` `cz.slapeto23.kralicifarma`, `webDir` `dist`). Android SDK je potřeba až při sestavení APK, ne při `npm run build`.

```bash
npm run build
npm i @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap sync
npx cap open android
```

V Android Studio vygeneruj podepsaný AAB a nahraj ho do Play Console.

## Kontrola PWA před zabalením

- V Chrome na Androidu otevři hru a zvol Přidat na plochu.
- V DevTools → Application zkontroluj manifest, ikony 192/512 (včetně maskable) a service worker.
- Hra má fungovat na výšku a bez sítě po prvním načtení.
