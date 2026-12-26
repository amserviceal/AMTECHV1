AM TECH — PAKETA CLOUDFLARE PAGES
=================================

ÇFARË KA BRENDA
- index.html: faqja ekzistuese AM TECH
- admin.html: panel administrimi (hapet te /admin.html)
- functions/api/[[path]].js: API për faqen dhe panelin
- schema.sql: tabela e databazës D1
- wrangler.toml: lidhjet e Cloudflare Pages, D1 dhe R2

E RËNDËSISHME
Kjo paketë ruan në Cloudflare të gjitha produktet, shërbimet, kategoritë,
cilësimet dhe fotot që shton ose ndryshon nga ky panel pasi të lidhen D1 dhe R2.
Të dhënat e vjetra që ndodhen aktualisht në Netlify nuk importohen automatikisht.
Mos e mbyll dhe mos e fshi projektin e vjetër në Netlify derisa të kontrollosh
faqen e re. Nëse ke fotografi statike si /dvd-1.jpg, kopjoji në rrënjën e projektit.

HAPAT
1. Hyr në Cloudflare dhe krijo një projekt Pages duke ngarkuar këtë folder/ZIP
   (ose lidhe me GitHub). Build command lëre bosh; output directory: .
2. Në Cloudflare D1 krijo një databazë me emrin am-tech-db.
3. Te D1 hap Console dhe ekzekuto përmbajtjen e schema.sql.
4. Te Workers & Pages > projekti Pages > Settings > Bindings shto D1 Database:
   binding name = DB, zgjidh databazën am-tech-db.
5. Në Cloudflare R2 krijo bucket me emrin am-tech-images.
6. Te i njëjti projekt Pages > Settings > Bindings shto R2 Bucket:
   binding name = IMAGES, zgjidh bucket am-tech-images.
7. Te Settings > Variables and Secrets shto SECRET me emrin ADMIN_PASSWORD.
   Vendos një fjalëkalim të fortë që nuk e ndan me askënd. Mos e vendos në HTML.
8. Te wrangler.toml zëvendëso PASTE_YOUR_D1_DATABASE_ID_HERE me ID-në e databazës
   vetëm nëse do ta përdorësh këtë skedar për deploy me Wrangler. Për konfigurimin
   direkt në panelin Pages, mjafton binding-u DB i krijuar në hapin 4.
9. Bëj Redeploy të projektit pasi të shtosh bindings dhe secret.
10. Hape https://ADRESA-E-PROJEKTIT/admin.html dhe hyr me fjalëkalimin e secret-it.

TESTIMI
- Shto një produkt prove dhe një foto.
- Rifresko faqen publike dhe kontrollo produktin.
- Dil nga paneli, hyr përsëri dhe verifiko që produkti/fotoja janë ende aty.

SHËNIM PËR NETLIFY
netlify.toml dhe funksioni i vjetër Netlify nuk përdoren në Cloudflare.
Mbaje kopjen e Netlify si rezervë deri sa migrimi të jetë testuar plotësisht.
