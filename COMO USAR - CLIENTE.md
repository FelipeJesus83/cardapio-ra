# Como ver o prato na sua mesa

Guia curto para o cliente e para o garçom explicar na mesa.

## Para o cliente

1. **Aponte a câmera do celular para o QR code** da mesa e toque no link que aparecer.
2. **Escolha o prato** no cardápio e toque em **Ver na minha mesa**.
3. Vai aparecer um aviso rápido. Toque em **Abrir câmera**.
4. **No iPhone:** sobe um cartão na parte de baixo da tela. Toque em **Abrir**.
   **No Android:** se o celular pedir, toque em **Permitir** para usar a câmera.
5. **Aponte o celular para a mesa** com a luz acesa, a uns 40 cm de distância, e mexa devagar de um lado para o outro.
6. **Toque na tela** onde quer colocar o prato. Ele aparece no tamanho de verdade e fica parado na mesa.
7. Para ver outro prato, volte ao cardápio e escolha outro. Aparece um prato por vez.

Não precisa baixar nenhum aplicativo.

## Para o garçom explicar (fala de 15 segundos)

> "Aponta a câmera pro QR code, escolhe o prato e toca em *Ver na minha mesa*. No iPhone, toca em *Abrir* no cartão que sobe. Aí aponta pra mesa e toca na tela. O prato aparece do tamanho real."

## Se algo não der certo

| O que acontece | O que fazer |
|---|---|
| Abriu dentro do Instagram ou do WhatsApp e a câmera não abre | Tocar em **⋯** (ou **⋮**) e escolher **Abrir no navegador** (Safari ou Chrome). |
| O prato não aparece ou fica "pulando" | Acender a luz, afastar o celular uns 40 cm e mexer mais devagar. Mesa lisa e muito escura ou brilhante atrapalha. |
| No iPhone, o cartão "Abrir" não subiu | Tocar de novo em **Abrir câmera**. Precisa de internet. |
| No Android, a câmera não abre | Abrir a página no **Chrome**. |
| Está no computador | Abrir no celular. A câmera só funciona no celular. |

## Para quem cuida do site (técnico)

- O botão **Ver na minha mesa** usa uma função só, `abrirRA(id)`, no arquivo `app.js`. Para trocar o jeito de abrir a câmera (outro serviço ou um app próprio), mude só essa função e o bloco `RA` no começo do arquivo.
- **iPhone:** abre o App Clip grátis da Needle com a página `ar.html?id=<prato>`. Esse endereço precisa estar publicado em https (campo `RA.urlPublica`).
- **Android:** abre `ar.html?id=<prato>` direto no Chrome.
- **QR code de um prato só:** use `produto.html?id=<prato>&ar=1`. O aviso já abre por cima e basta 1 toque.
