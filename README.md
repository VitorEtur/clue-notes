# Clue Notes

Bloco de anotações para jogar Clue pelo celular, sem lápis nem papel.

- Escolha seu personagem (o site fica na cor dele) e dê nome aos 6 jogadores.
- Toque nos quadradinhos: ✕ não tem, ✓ tem, ? talvez. Segure para escolher direto.
- Registre os palpites: o site cruza tudo com as marcas (`deduce.js`) e mostra em cor clara o que dá para ter certeza.
- Em "Mesa e regra", arrume as colunas na ordem da mesa e diga quem responde aos palpites: todos em sequência (oficial) ou só o vizinho.
- Tudo fica salvo no `localStorage` do próprio aparelho: ninguém vê as anotações dos outros.

## Sala online

Crie uma sala e mande o convite: cada pessoa escolhe um personagem livre e põe o próprio nome.
Só personagem e nome são compartilhados; as marcas nunca saem do aparelho.

A sincronização (`room.js`) usa os servidores MQTT públicos da EMQX e da HiveMQ, sem conta e sem garantia de disponibilidade. As mensagens são cifradas com o código da sala. Quem tem o código pode entrar.
`mqtt.min.js` é o [MQTT.js](https://github.com/mqttjs/MQTT.js) 5.18.1 (licença MIT).

HTML, CSS e JavaScript puros, sem build. Basta abrir o `index.html`.

Projeto de fã, sem vínculo com a Hasbro.
